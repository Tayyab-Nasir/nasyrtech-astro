import type { ZohoMailEnv } from './zoho-mail-integration';

// This exact endpoint belongs to the owner's isolated NasyrTech relay project.
// It is never selected from visitor input or a request body.
const relayUrl = 'https://ayardqkecsiqxfqocecd.supabase.co/functions/v1/nasyrtech-zoho-relay';

export function zohoRelayTransport(env: ZohoMailEnv, transport: typeof fetch = fetch): typeof fetch | undefined {
  const key = env.ASSISTANT_ZOHO_RELAY_KEY;
  const account = env.ASSISTANT_ZOHO_ACCOUNT_ID;
  if (env.ASSISTANT_ZOHO_RELAY_ENABLED !== 'true' || !key || !/^[a-f0-9]{64}$/.test(key) ||
      !account || !/^\d{1,30}$/.test(account)) return undefined;
  return async (input, init) => {
    if (typeof input !== 'string' || init?.method !== 'POST' || typeof init.body !== 'string')
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    let payload: Record<string, string>;
    if (input === 'https://accounts.zoho.com/oauth/v2/token') {
      payload = { action: 'token', body: init.body };
    } else if (input === `https://mail.zoho.com/api/accounts/${account}/messages`) {
      const zohoAuthorization = new Headers(init.headers).get('Authorization');
      if (!zohoAuthorization || !/^Zoho-oauthtoken [^\s\u0000-\u001f\u007f]{1,4096}$/.test(zohoAuthorization))
        return Response.json({ error: 'Invalid request' }, { status: 400 });
      payload = { action: 'mail', account, zohoAuthorization, body: init.body };
    } else return Response.json({ error: 'Invalid request' }, { status: 400 });
    return transport(relayUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: init.signal,
      redirect: 'manual',
    });
  };
}
