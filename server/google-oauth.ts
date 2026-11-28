/** A per-request Google OAuth refresh grant. Credentials stay server-side. */
export type GoogleGrant = {clientId:string;clientSecret:string;refreshToken:string};

export function validGoogleCredential(value:unknown, maximum=4096): value is string {
  return typeof value==='string' && value.length>0 && value.length<=maximum && !/[\s\u0000-\u001f\u007f]/.test(value);
}

export class GoogleAuthorizationUnavailable extends Error {
  constructor() { super('Google authorization is temporarily unavailable.'); }
}

export function googleAccessToken(grant:GoogleGrant, transport:typeof fetch=fetch):()=>Promise<string> {
  let tokenPromise:Promise<string>|undefined;
  return ()=>tokenPromise??=(async()=>{
    try {
      if (!validGoogleCredential(grant.clientId,512) || !validGoogleCredential(grant.clientSecret) || !validGoogleCredential(grant.refreshToken)) throw new GoogleAuthorizationUnavailable();
      const body=new URLSearchParams({client_id:grant.clientId,client_secret:grant.clientSecret,refresh_token:grant.refreshToken,grant_type:'refresh_token'});
      // Workers support manual redirects, not redirect: 'error'. Non-2xx
      // responses below are rejected so credentials are never forwarded.
      const response=await transport('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString(),signal:AbortSignal.timeout(10_000),redirect:'manual'});
      if (!response.ok) throw new GoogleAuthorizationUnavailable();
      const result=await response.json() as {access_token?:unknown;token_type?:unknown;expires_in?:unknown}|null;
      if (!result || typeof result!=='object' || Array.isArray(result) || !validGoogleCredential(result.access_token)
        || typeof result.token_type!=='string' || result.token_type.toLowerCase()!=='bearer'
        || typeof result.expires_in!=='number' || !Number.isFinite(result.expires_in) || result.expires_in<30) throw new GoogleAuthorizationUnavailable();
      return result.access_token;
    } catch { throw new GoogleAuthorizationUnavailable(); }
  })();
}
