import {OAuth2Client} from 'google-auth-library';
import {randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
import {createServer} from 'node:http';
import {readFileSync,lstatSync,realpathSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync,spawn} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const scopes={
  calendar:['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.freebusy'],
  gmail:['https://www.googleapis.com/auth/gmail.send'],
};
const safeValue=value=>typeof value==='string' && value.length>0 && value.length<=4096 && !/[\s\u0000-\u001f\u007f$'"\\]/.test(value);
const validEmail=value=>typeof value==='string' && value.length<=254 && /^[^\s@<>,;:"\\\u0000-\u001f\u007f]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
const fixedBody='Google returned an authorization response. Return to the NasyrTech setup terminal to see the result.';

function respond(response,status,body){
  response.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"});
  response.end(body);
}
function sameState(received,expected){
  if(typeof received!=='string')return false;
  const left=Buffer.from(received),right=Buffer.from(expected);
  return left.length===right.length && timingSafeEqual(left,right);
}

/** Run only after the owner chooses the Google account and grants consent. */
export async function authorizeOwner({mode,clientId,clientSecret,account,openBrowser,clientFactory,timeoutMs=300_000}){
  if(!Object.hasOwn(scopes,mode) || !safeValue(clientId) || !clientId.endsWith('.apps.googleusercontent.com') || !safeValue(clientSecret)
    || !validEmail(account) || typeof openBrowser!=='function' || !Number.isInteger(timeoutMs) || timeoutMs<1000 || timeoutMs>300_000)throw new Error('Invalid authorization settings.');
  const state=randomBytes(32).toString('base64url');
  let finish;const callback=new Promise(resolvePromise=>{finish=resolvePromise;});
  let settled=false;
  const server=createServer((request,response)=>{
    const port=server.address()?.port;
    if(request.method!=='GET' || request.headers.host!==`127.0.0.1:${port}` || !request.url || request.url.length>8192){respond(response,400,'Invalid request.');return;}
    let url;try{url=new URL(request.url,`http://127.0.0.1:${port}`);}catch{respond(response,400,'Invalid request.');return;}
    if(url.pathname!=='/'){respond(response,404,'Not found.');return;}
    if(settled || url.searchParams.getAll('state').length!==1 || !sameState(url.searchParams.get('state'),state)){respond(response,400,'Invalid authorization response.');return;}
    if(url.searchParams.has('error')){settled=true;respond(response,200,'Authorization was not completed. Return to the setup terminal.');finish({error:'declined'});return;}
    const codes=url.searchParams.getAll('code');
    if(codes.length!==1 || !safeValue(codes[0])){respond(response,400,'Invalid authorization response.');return;}
    settled=true;respond(response,200,fixedBody);finish({code:codes[0]});
  });
  let timer;
  try{
    await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',()=>{server.off('error',fail);ok();});});
    const redirectUri=`http://127.0.0.1:${server.address().port}`;
    const options={clientId,clientSecret,redirectUri,transporterOptions:{timeout:15_000,retry:false,maxRedirects:0}};
    const client=clientFactory?clientFactory(options):new OAuth2Client(options);
    // Authorization codes are single-use. Do not let a transport retry a
    // possibly completed exchange, and never forward tokens across redirects.
    if(client.transporter && typeof client.transporter.request==='function'){
      const send=client.transporter.request.bind(client.transporter);
      client.transporter.request=options=>send({...options,retry:false,maxRedirects:0,timeout:15_000});
    }
    const {codeVerifier,codeChallenge}=await client.generateCodeVerifierAsync();
    if(!safeValue(codeVerifier)||!safeValue(codeChallenge))throw new Error('Authorization setup failed.');
    const url=client.generateAuthUrl({access_type:'offline',prompt:'consent',scope:['openid','email',...scopes[mode]],state,login_hint:account,
      redirect_uri:redirectUri,code_challenge_method:'S256',code_challenge:codeChallenge});
    const parsed=new URL(url);
    if(parsed.origin!=='https://accounts.google.com' || parsed.pathname!=='/o/oauth2/v2/auth')throw new Error('Authorization setup failed.');
    timer=setTimeout(()=>{if(!settled){settled=true;finish({error:'timeout'});}},timeoutMs);
    await openBrowser(url);
    const result=await callback;
    if(!result.code)throw new Error('Authorization not completed.');
    const code=result.code;
    const {tokens}=await client.getToken({code,codeVerifier,redirect_uri:redirectUri});
    if(!safeValue(tokens?.access_token)||!safeValue(tokens?.refresh_token)||!safeValue(tokens?.id_token))throw new Error('Incomplete authorization.');
    const [ticket,info]=await Promise.all([client.verifyIdToken({idToken:tokens.id_token,audience:clientId}),client.getTokenInfo(tokens.access_token)]);
    const profile=ticket?.getPayload();
    const allowedScopes=new Set(['openid','email','https://www.googleapis.com/auth/userinfo.email',...scopes[mode]]);
    if(profile?.email_verified!==true || typeof profile.email!=='string' || profile.email.toLowerCase()!==account.toLowerCase()
      || info?.aud!==clientId || !Array.isArray(info.scopes) || scopes[mode].some(scope=>!info.scopes.includes(scope))
      || info.scopes.some(scope=>!allowedScopes.has(scope)))throw new Error('Account or permission mismatch.');
    const seconds=tokens.refresh_token_expires_in;
    return {clientId,clientSecret,refreshToken:tokens.refresh_token,
      refreshExpiresInSeconds:Number.isSafeInteger(seconds)&&seconds>0?seconds:null};
  }finally{
    if(timer)clearTimeout(timer);
    if(server.listening)server.close();
  }
}

export function environmentContents(mode,credentials){
  const prefix=mode==='calendar'?'ASSISTANT_GOOGLE':mode==='gmail'?'ASSISTANT_GMAIL':'';
  if(!prefix || !safeValue(credentials?.clientId) || !safeValue(credentials?.clientSecret) || !safeValue(credentials?.refreshToken))throw new Error('Invalid credentials.');
  return `${prefix}_CLIENT_ID=${JSON.stringify(credentials.clientId)}\n${prefix}_CLIENT_SECRET=${JSON.stringify(credentials.clientSecret)}\n${prefix}_REFRESH_TOKEN=${JSON.stringify(credentials.refreshToken)}\n`;
}

function checkedRuntimeDirectory(root){
  const runtime=join(root,'.sites-runtime');
  try{mkdirSync(runtime,{mode:0o700});}catch(error){if(error?.code!=='EEXIST')throw error;}
  const entry=lstatSync(runtime);
  if(!entry.isDirectory() || entry.isSymbolicLink() || realpathSync(runtime)!==runtime)throw new Error('The local runtime directory is unavailable.');
  return runtime;
}
function requireIgnored(root,path){
  try{execFileSync('git',['check-ignore','--quiet','--',path],{cwd:root});}catch{throw new Error('The local credential destination is not ignored by Git.');}
}
export function localCredentialPath(root,mode){
  if(!Object.hasOwn(scopes,mode))throw new Error('Invalid authorization settings.');
  root=realpathSync(root);
  if(realpathSync(execFileSync('git',['rev-parse','--show-toplevel'],{cwd:root,encoding:'utf8'}).trim())!==root)throw new Error('Run setup from the project root.');
  const output=join(checkedRuntimeDirectory(root),`google-${mode}-${randomUUID()}.env`);
  requireIgnored(root,output);
  return output;
}

async function launchBrowser(url){
  const command=process.platform==='win32'?'rundll32.exe':process.platform==='darwin'?'open':'xdg-open';
  const args=process.platform==='win32'?['url.dll,FileProtocolHandler',url]:[url];
  await new Promise((ok,fail)=>{const child=spawn(command,args,{detached:true,stdio:'ignore',windowsHide:true});child.once('error',fail);child.once('spawn',()=>{child.unref();ok();});});
}

async function main(){
  const [mode,clientFile,account,...extra]=process.argv.slice(2);
  if(!Object.hasOwn(scopes,mode) || !clientFile || !validEmail(account) || extra.length || !process.stdin.isTTY || !process.stdout.isTTY){
    console.error('Usage in an interactive terminal: node scripts/authorize-google-owner.mjs calendar|gmail <desktop-client-json-path> <owner-email>');process.exitCode=1;return;
  }
  const root=realpathSync(process.cwd());
  const output=localCredentialPath(root,mode);
  const source=readFileSync(resolve(clientFile));if(source.length>32_000)throw new Error('Invalid desktop client file.');
  const data=JSON.parse(source.toString('utf8'));const installed=data?.installed;
  if(!installed || !safeValue(installed.client_id) || !safeValue(installed.client_secret))throw new Error('Choose a Google Desktop app client JSON file.');
  const prompt=createInterface({input:process.stdin,output:process.stdout});
  let approved;try{approved=await prompt.question(`Authorize ${mode} access for ${account} and save a local credential file under .sites-runtime? Type AUTHORIZE to continue: `);}finally{prompt.close();}
  if(approved!=='AUTHORIZE'){console.log('Authorization cancelled.');return;}
  console.log('Opening Google authorization in your browser. No calendar event or email will be created.');
  const credentials=await authorizeOwner({mode,clientId:installed.client_id,clientSecret:installed.client_secret,account,openBrowser:launchBrowser});
  checkedRuntimeDirectory(root);requireIgnored(root,output);
  writeFileSync(output,environmentContents(mode,credentials),{encoding:'utf8',flag:'wx',mode:0o600});
  console.log(`Authorization completed. Local credential file: ${output}`);
  if(credentials.refreshExpiresInSeconds)console.log(`Google reports this authorization expires in ${credentials.refreshExpiresInSeconds} seconds.`);
  console.log('Booking and email remain disabled until the business settings are configured and verified.');
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main().catch(error=>{
    const explanations={
      'Authorization not completed.':'The Google authorization was declined or timed out.',
      'Incomplete authorization.':'Google did not return all required credentials, including a refresh token.',
      'Account or permission mismatch.':'The verified Google account or its granted permissions did not match the requested setup.',
      'Authorization setup failed.':'The Google authorization flow could not be started safely.',
      'Choose a Google Desktop app client JSON file.':'Choose a Google Desktop app client JSON file.',
      'Run setup from the project root.':'Run setup from the NasyrTech project root.',
      'The local runtime directory is unavailable.':'The local runtime directory is unavailable.',
      'The local credential destination is not ignored by Git.':'The local credential destination is not ignored by Git.',
    };
    console.error(Object.hasOwn(explanations,error?.message)?explanations[error.message]:'Google authorization did not finish.');
    console.error('Check the local runtime directory before retrying; an approved Google grant may still exist.');process.exitCode=1;
  });
}
