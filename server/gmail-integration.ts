import {googleAccessToken,validGoogleCredential} from './google-oauth';
import type {NotificationMessage,NotificationResult,NotificationSettings} from './notifications';

/** Optional, independently authorized studio mailbox; all values are server-only. */
export type GmailEnv = {
  ASSISTANT_GMAIL_ENABLED?:string;
  ASSISTANT_GMAIL_CLIENT_ID?:string;
  ASSISTANT_GMAIL_CLIENT_SECRET?:string;
  ASSISTANT_GMAIL_REFRESH_TOKEN?:string;
  ASSISTANT_GMAIL_SENDER_ADDRESS?:string;
  ASSISTANT_GMAIL_OWNER_ADDRESS?:string;
};

const encoder=new TextEncoder();
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
function email(value:unknown):value is string {
  return typeof value==='string' && value.length<=254 && /^[^\s@<>,;:"\\]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
}
function base64(value:string):string {
  let bytes='';for(const byte of encoder.encode(value))bytes+=String.fromCharCode(byte);
  return btoa(bytes);
}
function bodyLines(value:string):string {return base64(value).match(/.{1,76}/g)?.join('\r\n')||'';}
function encodedSubject(value:string):string {
  const chunks:string[]=[];let current='',size=0;
  for(const character of value){
    const length=encoder.encode(character).length;
    if(size+length>42){chunks.push(current);current='';size=0;}
    current+=character;size+=length;
  }
  if(current)chunks.push(current);
  return chunks.map(chunk=>`=?UTF-8?B?${base64(chunk)}?=`).join('\r\n ');
}
function mime(message:NotificationMessage,sender:string):string|null {
  if (!message || !uuid.test(message.idempotencyKey) || message.from!==sender || !email(message.from) || !email(message.to)
    || typeof message.subject!=='string' || !message.subject.trim() || message.subject.length>200 || /[\u0000-\u001f\u007f]/.test(message.subject)
    || typeof message.text!=='string' || !message.text.trim() || message.text.length>12_000
    || typeof message.html!=='string' || !message.html.trim() || message.html.length>80_000) return null;
  const id=message.idempotencyKey.toLowerCase();
  const boundary=`nasyrtech-${id}`;
  const domain=message.from.slice(message.from.lastIndexOf('@')+1);
  return [
    `From: NasyrTech <${message.from}>`,`To: <${message.to}>`,`Subject: ${encodedSubject(message.subject)}`,
    `Message-ID: <nt.${id}@${domain}>`,`X-NasyrTech-Notice-ID: ${id}`,'Auto-Submitted: auto-generated',
    'MIME-Version: 1.0',`Content-Type: multipart/alternative; boundary="${boundary}"`,'',
    `--${boundary}`,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',bodyLines(message.text),
    `--${boundary}`,'Content-Type: text/html; charset=UTF-8','Content-Transfer-Encoding: base64','',bodyLines(message.html),
    `--${boundary}--`,'',
  ].join('\r\n');
}

/** No email is enabled until the owner explicitly configures an authorized mailbox. */
export function gmailNotifications(env:GmailEnv,transport:typeof fetch=fetch):NotificationSettings|undefined {
  if(env.ASSISTANT_GMAIL_ENABLED!=='true'||!validGoogleCredential(env.ASSISTANT_GMAIL_CLIENT_ID,512)
    ||!validGoogleCredential(env.ASSISTANT_GMAIL_CLIENT_SECRET)||!validGoogleCredential(env.ASSISTANT_GMAIL_REFRESH_TOKEN)
    ||!email(env.ASSISTANT_GMAIL_SENDER_ADDRESS)||!email(env.ASSISTANT_GMAIL_OWNER_ADDRESS))return undefined;
  const sender=env.ASSISTANT_GMAIL_SENDER_ADDRESS;
  const token=googleAccessToken({clientId:env.ASSISTANT_GMAIL_CLIENT_ID,clientSecret:env.ASSISTANT_GMAIL_CLIENT_SECRET,refreshToken:env.ASSISTANT_GMAIL_REFRESH_TOKEN},transport);
  return {senderAddress:sender,ownerAddress:env.ASSISTANT_GMAIL_OWNER_ADDRESS,gateway:{
    async send(message):Promise<NotificationResult>{
      const raw=mime(message,sender);
      if(!raw)return {kind:'rejected'};
      let access:string;try{access=await token();}catch{return {kind:'rejected'};}
      try{
        const encoded=base64(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
        const response=await transport('https://gmail.googleapis.com/gmail/v1/users/me/messages/send',{
          method:'POST',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json'},
          body:JSON.stringify({raw:encoded}),signal:AbortSignal.timeout(15_000),redirect:'manual',
        });
        if(!response.ok)return {kind:[400,401,403,404,422].includes(response.status)?'rejected':'unknown'};
        const result=await response.json() as {id?:unknown}|null;
        if(!result || typeof result.id!=='string' || !/^[A-Za-z0-9_-]{1,200}$/.test(result.id))return {kind:'unknown'};
        // A Gmail message ID proves acceptance, not inbox delivery.
        return {kind:'accepted',reference:result.id};
      }catch{return {kind:'unknown'};}
    },
  }};
}
