import type {NotificationMessage,NotificationResult,NotificationSettings} from './notifications';

/** Zoho Mail is optional and remains disabled until the owner authorizes it. */
export type ZohoMailEnv = {
  ASSISTANT_ZOHO_ENABLED?:string;
  ASSISTANT_ZOHO_REGION?:string;
  ASSISTANT_ZOHO_CLIENT_ID?:string;
  ASSISTANT_ZOHO_CLIENT_SECRET?:string;
  ASSISTANT_ZOHO_REFRESH_TOKEN?:string;
  ASSISTANT_ZOHO_ACCOUNT_ID?:string;
  ASSISTANT_ZOHO_SENDER_ADDRESS?:string;
  ASSISTANT_ZOHO_OWNER_ADDRESS?:string;
  ASSISTANT_ZOHO_RELAY_ENABLED?:string;
  ASSISTANT_ZOHO_RELAY_KEY?:string;
};

// These are fixed provider origins, not URLs supplied by a request or secret.
const regions:Record<string,{accounts:string;mail:string}> = {
  US:{accounts:'https://accounts.zoho.com',mail:'https://mail.zoho.com'},
  EU:{accounts:'https://accounts.zoho.eu',mail:'https://mail.zoho.eu'},
  IN:{accounts:'https://accounts.zoho.in',mail:'https://mail.zoho.in'},
  AU:{accounts:'https://accounts.zoho.com.au',mail:'https://mail.zoho.com.au'},
  JP:{accounts:'https://accounts.zoho.jp',mail:'https://mail.zoho.jp'},
  CA:{accounts:'https://accounts.zohocloud.ca',mail:'https://mail.zohocloud.ca'},
  SA:{accounts:'https://accounts.zoho.sa',mail:'https://mail.zoho.sa'},
};
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const credential=(value:unknown,max=4096):value is string=>typeof value==='string'&&value.length>0&&value.length<=max&&!/[\s\u0000-\u001f\u007f]/.test(value);
const email=(value:unknown):value is string=>typeof value==='string'&&value.length<=254&&/^[^\s@<>,;:"\\]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
type TokenCache = {fingerprint:string;token:string;expiresAt:number};
// Cache only completed refreshes. In-flight fetch promises cannot be shared
// across Cloudflare Worker request contexts.
const tokens=new WeakMap<typeof fetch,TokenCache>();
const providerErrors=new Set(['invalid_client','invalid_client_secret','invalid_code','invalid_scope','unauthorized_client','access_denied','server_error']);
// Only fixed diagnostic codes and HTTP status are logged, never credentials,
// provider bodies, recipient addresses, or enquiry contents.
function failure(stage:string,status?:number,reason?:unknown,cloudflareCode?:string) {
  const safeReason=typeof reason==='string'&&providerErrors.has(reason)?reason:undefined;
  console.warn('zoho_mail_failure',{stage,...(status?{status}:{}),...(safeReason?{reason:safeReason}:{}),...(cloudflareCode?{cloudflareCode}:{})});
}

function validMessage(message:NotificationMessage,sender:string):boolean {
  return Boolean(message&&idPattern.test(message.idempotencyKey)&&message.from===sender&&email(message.from)&&email(message.to)
    &&typeof message.subject==='string'&&message.subject.trim()&&message.subject.length<=200&&!/[\u0000-\u001f\u007f]/.test(message.subject)
    &&typeof message.text==='string'&&message.text.trim()&&message.text.length<=12_000
    &&typeof message.html==='string'&&message.html.trim()&&message.html.length<=80_000);
}

type ZohoNotificationSettings = NotificationSettings & {gateway:NotificationSettings['gateway'] & {check:()=>Promise<boolean>}};

export function zohoMailNotifications(env:ZohoMailEnv,transport:typeof fetch=fetch):ZohoNotificationSettings|undefined {
  const region=typeof env.ASSISTANT_ZOHO_REGION==='string'&&Object.hasOwn(regions,env.ASSISTANT_ZOHO_REGION)?regions[env.ASSISTANT_ZOHO_REGION]:undefined;
  if(env.ASSISTANT_ZOHO_ENABLED!=='true'||!region||!credential(env.ASSISTANT_ZOHO_CLIENT_ID,512)
    ||!credential(env.ASSISTANT_ZOHO_CLIENT_SECRET)||!credential(env.ASSISTANT_ZOHO_REFRESH_TOKEN)
    ||typeof env.ASSISTANT_ZOHO_ACCOUNT_ID!=='string'||!/^\d{1,30}$/.test(env.ASSISTANT_ZOHO_ACCOUNT_ID)
    ||!email(env.ASSISTANT_ZOHO_SENDER_ADDRESS)||!email(env.ASSISTANT_ZOHO_OWNER_ADDRESS))return undefined;
  const grant={clientId:env.ASSISTANT_ZOHO_CLIENT_ID,clientSecret:env.ASSISTANT_ZOHO_CLIENT_SECRET,refreshToken:env.ASSISTANT_ZOHO_REFRESH_TOKEN};
  const sender=env.ASSISTANT_ZOHO_SENDER_ADDRESS,account=env.ASSISTANT_ZOHO_ACCOUNT_ID;
  let tokenPromise:Promise<string>|undefined;
  async function accessToken():Promise<string> {
    if(tokenPromise)return tokenPromise;
    tokenPromise=(async()=>{
      const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode([region!.accounts,grant.clientId,grant.clientSecret,grant.refreshToken].join('\0')));
      const fingerprint=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
      const saved=tokens.get(transport);
      if(saved&&saved.fingerprint===fingerprint&&saved.expiresAt>Date.now())return saved.token;
      const body=new URLSearchParams({client_id:grant.clientId,client_secret:grant.clientSecret,refresh_token:grant.refreshToken,grant_type:'refresh_token'});
      let response:Response;
      try{response=await transport(`${region!.accounts}/oauth/v2/token`,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString(),signal:AbortSignal.timeout(10_000),redirect:'manual'});}
      catch{failure('token_transport');throw new Error('Authorization unavailable');}
      if(!response.ok){
        let cloudflareCode:string|undefined;
        if(response.status===530){try{const body=(await response.text()).slice(0,16000);cloudflareCode=body.match(/error(?:\s+code)?\s*[:#]?\s*(10\d{2})\b/i)?.[1]||body.match(/cf-error-code[^>]*>\s*(10\d{2})\b/i)?.[1];}catch{}}
        failure('token_http',response.status,undefined,cloudflareCode);throw new Error('Authorization unavailable');
      }
      let result:{access_token?:unknown;token_type?:unknown;expires_in?:unknown;error?:unknown}|null;
      try{result=await response.json() as typeof result;}catch{failure('token_json',response.status);throw new Error('Authorization unavailable');}
      if(!result||!credential(result.access_token)||typeof result.token_type!=='string'||result.token_type.toLowerCase()!=='bearer'
        ||typeof result.expires_in!=='number'||!Number.isFinite(result.expires_in)||result.expires_in<=120){failure('token_response',response.status,result?.error);throw new Error('Authorization unavailable');}
      const expiresAt=Date.now()+Math.min(result.expires_in,3600)*1000-60_000;
      tokens.set(transport,{fingerprint,token:result.access_token,expiresAt});
      return result.access_token;
    })();
    return tokenPromise;
  }
  return {senderAddress:sender,ownerAddress:env.ASSISTANT_ZOHO_OWNER_ADDRESS,gateway:{
    async check():Promise<boolean>{try{await accessToken();return true;}catch{failure('token_unavailable');return false;}},
    async send(message):Promise<NotificationResult>{
      if(!validMessage(message,sender))return {kind:'rejected'};
      let access:string;try{access=await accessToken();}catch{failure('token_unavailable');return {kind:'rejected'};}
      try{
        const response=await transport(`${region!.mail}/api/accounts/${account}/messages`,{
          method:'POST',headers:{Authorization:`Zoho-oauthtoken ${access}`,'Content-Type':'application/json',Accept:'application/json'},
          body:JSON.stringify({fromAddress:sender,toAddress:message.to,subject:message.subject,content:message.html,mailFormat:'html',encoding:'UTF-8'}),
          signal:AbortSignal.timeout(15_000),redirect:'manual',
        });
        if(!response.ok){
          // Do not replay the current notice, but do not reuse a rejected
          // access token for the next independently consented notice either.
          if(response.status===401)tokens.delete(transport);
          failure('send_http',response.status);
          return {kind:[400,401,403,404,422].includes(response.status)?'rejected':'unknown'};
        }
        const result=await response.json() as {status?:{code?:unknown};data?:{messageId?:unknown}}|null;
        const reference=result?.data?.messageId;
        if(result?.status?.code!==200||typeof reference!=='string'||!/^[A-Za-z0-9._-]{1,200}$/.test(reference)){failure('send_response',response.status);return {kind:'unknown'};}
        // Provider acceptance is not proof of inbox delivery.
        return {kind:'accepted',reference};
      }catch{failure('send_transport');return {kind:'unknown'};}
    },
  }};
}
