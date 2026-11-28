import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,existsSync,realpathSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {OAuth2Client} from 'google-auth-library';
import {authorizeOwner,environmentContents,localCredentialPath} from '../../scripts/authorize-google-owner.mjs';

const clientId='synthetic-client.apps.googleusercontent.com',clientSecret='synthetic-client-secret';
const account='studio@example.test';
const calendarScopes=['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.freebusy'];
const gmailScopes=['https://www.googleapis.com/auth/gmail.send'];

function fixture({mode='calendar',email=account,verified=true,scopes,refresh='synthetic-refresh',declined=false,expires}={}){
  let authorization,exchanges=0;
  const clientFactory=options=>{
    const client=new OAuth2Client(options);
    client.getToken=async({code,codeVerifier,redirect_uri})=>{
      exchanges++;assert.equal(code,'synthetic-code');assert.equal(redirect_uri,authorization.searchParams.get('redirect_uri'));
      assert.equal(createHash('sha256').update(codeVerifier).digest('base64url'),authorization.searchParams.get('code_challenge'));
      return {tokens:{access_token:'synthetic-access',refresh_token:refresh,id_token:'synthetic-id',refresh_token_expires_in:expires}};
    };
    client.verifyIdToken=async({audience})=>{assert.equal(audience,clientId);return {getPayload:()=>({email,email_verified:verified})};};
    client.getTokenInfo=async()=>({aud:clientId,scopes:scopes??(mode==='calendar'?calendarScopes:gmailScopes)});
    return client;
  };
  const openBrowser=async value=>{
    authorization=new URL(value);
    assert.equal(authorization.origin,'https://accounts.google.com');
    assert.equal(authorization.searchParams.get('code_challenge_method'),'S256');
    assert.equal(authorization.searchParams.get('access_type'),'offline');
    const callback=new URL(authorization.searchParams.get('redirect_uri'));
    assert.equal(callback.hostname,'127.0.0.1');assert.equal(callback.pathname,'/');
    const wrong=new URL(callback);wrong.searchParams.set('state','wrong');wrong.searchParams.set('code','synthetic-code');
    assert.equal((await fetch(wrong)).status,400);
    callback.searchParams.set('state',authorization.searchParams.get('state'));
    if(declined)callback.searchParams.set('error','access_denied');else callback.searchParams.set('code','synthetic-code');
    const result=await fetch(callback);assert.equal(result.status,200);
    assert(!result.headers.get('content-type').includes('html'));
    assert(!(await result.text()).includes('synthetic-code'));
  };
  return {run:()=>authorizeOwner({mode,clientId,clientSecret,account,openBrowser,clientFactory,timeoutMs:10_000}),get exchanges(){return exchanges;},get authorization(){return authorization;}};
}

test('owner Calendar authorization uses a loopback callback, PKCE and verified account/scopes',async()=>{
  const f=fixture();const credentials=await f.run();
  assert.equal(credentials.refreshToken,'synthetic-refresh');assert.equal(f.exchanges,1);
  const requested=f.authorization.searchParams.get('scope').split(' ');
  assert(calendarScopes.every(scope=>requested.includes(scope)));assert(!requested.includes(gmailScopes[0]));
  const env=environmentContents('calendar',credentials);
  assert.match(env,/ASSISTANT_GOOGLE_REFRESH_TOKEN=/);assert(!env.includes('ASSISTANT_CALENDAR_ENABLED'));
});
test('Gmail authorization requests only its own service scope and leaves it disabled',async()=>{
  const f=fixture({mode:'gmail'});const credentials=await f.run();
  const requested=f.authorization.searchParams.get('scope').split(' ');
  assert(requested.includes(gmailScopes[0]));assert(calendarScopes.every(scope=>!requested.includes(scope)));
  const env=environmentContents('gmail',credentials);assert.match(env,/ASSISTANT_GMAIL_REFRESH_TOKEN=/);assert(!env.includes('ASSISTANT_GMAIL_ENABLED'));
});
test('Google library exchanges a code once and verifies a signed owner identity using synthetic transport',async()=>{
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const part=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
  const now=Math.floor(Date.now()/1000);
  const payload=part({iss:'https://accounts.google.com',aud:clientId,sub:'synthetic-owner',email:account,email_verified:true,iat:now,exp:now+3600});
  const signed=`${part({alg:'RS256',kid:'synthetic-key',typ:'JWT'})}.${payload}`;
  const idToken=`${signed}.${sign('RSA-SHA256',Buffer.from(signed),privateKey).toString('base64url')}`;
  const calls=[];let authorization;
  const clientFactory=options=>{
    const client=new OAuth2Client(options);
    client.transporter.request=async request=>{
      const url=String(request.url);calls.push({url,retry:request.retry,maxRedirects:request.maxRedirects,timeout:request.timeout});
      if(url==='https://oauth2.googleapis.com/token'){
        assert.equal(request.method,'POST');assert.equal(request.data.get('client_id'),clientId);
        assert.equal(request.data.get('client_secret'),clientSecret);assert.equal(request.data.get('code'),'synthetic-code');
        assert.equal(createHash('sha256').update(request.data.get('code_verifier')).digest('base64url'),authorization.searchParams.get('code_challenge'));
        return {data:{access_token:'synthetic-access',refresh_token:'synthetic-refresh',id_token:idToken,expires_in:3600},headers:new Headers()};
      }
      if(url==='https://oauth2.googleapis.com/tokeninfo')return {data:{aud:clientId,scope:calendarScopes.join(' '),expires_in:3600},headers:new Headers()};
      if(url==='https://www.googleapis.com/oauth2/v1/certs')return {data:{'synthetic-key':publicKey.export({type:'spki',format:'pem'})},headers:new Headers({'cache-control':'max-age=3600'})};
      throw Error('Unexpected Google endpoint.');
    };
    return client;
  };
  const openBrowser=async value=>{authorization=new URL(value);const callback=new URL(authorization.searchParams.get('redirect_uri'));callback.searchParams.set('state',authorization.searchParams.get('state'));callback.searchParams.set('code','synthetic-code');assert.equal((await fetch(callback)).status,200);};
  const credentials=await authorizeOwner({mode:'calendar',clientId,clientSecret,account,openBrowser,clientFactory,timeoutMs:10_000});
  assert.equal(credentials.refreshToken,'synthetic-refresh');assert.equal(calls.filter(call=>call.url==='https://oauth2.googleapis.com/token').length,1);
  assert(calls.every(call=>call.retry===false&&call.maxRedirects===0&&call.timeout===15_000));
  assert(calls.every(call=>!call.url.includes('synthetic-access')&&!call.url.includes(clientSecret)));
});
test('wrong account, missing permissions or missing refresh token never return credentials',async()=>{
  for(const options of [{email:'other@example.test'},{verified:false},{scopes:[calendarScopes[0]]},{scopes:[...calendarScopes,gmailScopes[0]]},{refresh:''}]){
    await assert.rejects(fixture(options).run());
  }
});
test('declined authorization cannot be exchanged or saved',async()=>{
  const f=fixture({declined:true});await assert.rejects(f.run());assert.equal(f.exchanges,0);
});
test('time-limited grants are identified without being enabled',async()=>{
  const credentials=await fixture({expires:604800}).run();assert.equal(credentials.refreshExpiresInSeconds,604800);
  assert(!environmentContents('calendar',credentials).includes('ASSISTANT_CALENDAR_ENABLED'));
});
test('invalid authorization inputs do not open a browser',async()=>{
  let opened=false;
  await assert.rejects(authorizeOwner({mode:'toString',clientId,clientSecret,account,openBrowser:()=>{opened=true;}}));
  await assert.rejects(authorizeOwner({mode:'calendar',clientId:'invalid',clientSecret,account,openBrowser:()=>{opened=true;}}));
  assert.equal(opened,false);
});
test('credential-file formatting rejects newlines and unrelated modes',()=>{
  assert.throws(()=>environmentContents('calendar',{clientId:'valid',clientSecret:'bad\nvalue',refreshToken:'valid'}));
  assert.throws(()=>environmentContents('calendar',{clientId:'valid',clientSecret:'bad$variable',refreshToken:'valid'}));
  assert.throws(()=>environmentContents('other',{clientId:'valid',clientSecret:'valid',refreshToken:'valid'}));
});
test('local credential destination is ignored, new, and refuses a symlinked runtime directory',()=>{
  const parent=mkdtempSync(join(tmpdir(),'nasyrtech-google-auth-'));
  try{
    const normal=join(parent,'normal'),unsafe=join(parent,'unsafe'),other=join(parent,'other');
    for(const path of [normal,unsafe,other])mkdirSync(path);
    for(const path of [normal,unsafe]){execFileSync('git',['init','--quiet'],{cwd:path});writeFileSync(join(path,'.gitignore'),'.sites-runtime/\n');}
    const output=localCredentialPath(normal,'calendar');
    assert(!existsSync(output));assert.match(basename(output),/^google-calendar-.+\.env$/);
    execFileSync('git',['check-ignore','--quiet','--',output],{cwd:normal});
    symlinkSync(other,join(unsafe,'.sites-runtime'),process.platform==='win32'?'junction':'dir');
    assert.throws(()=>localCredentialPath(unsafe,'calendar'),/runtime directory/);
  }finally{
    const actual=realpathSync(parent),temp=realpathSync(tmpdir());
    if(!actual.startsWith(temp+sep)||!basename(actual).startsWith('nasyrtech-google-auth-'))throw Error('Unsafe temporary cleanup target.');
    rmSync(actual,{recursive:true,force:true});
  }
});
