// The relay does not store grants or messages. Only the website knows the
// random bearer key; deployment embeds its SHA-256 verifier, never the key.
const sender = 'contact@nasyrtech.com';
const maxBody = 128_000;
const validEmail = (value: unknown): value is string =>
  typeof value === 'string' && value.length <= 254 &&
  /^[^\s@<>,;:"\\]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value);
const validCredential = (value: unknown, maximum = 4096): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= maximum &&
  !/[\s\u0000-\u001f\u007f]/.test(value);
const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const reply = (status: number, body: unknown) => Response.json(body, { status, headers });

async function readBounded(request: Request): Promise<string | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const result = await reader.read();
    if (result.done) break;
    size += result.value.byteLength;
    if (size > maxBody) { await reader.cancel(); return null; }
    parts.push(result.value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  return new TextDecoder().decode(bytes);
}

async function authorized(request: Request, expectedHash: string): Promise<boolean> {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('authorization') || '');
  if (!match || !/^[a-f0-9]{64}$/.test(expectedHash)) return false;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(match[1])));
  let difference = 0;
  for (let i = 0; i < digest.length; i++) difference |= digest[i] ^ parseInt(expectedHash.slice(i * 2, i * 2 + 2), 16);
  return difference === 0;
}

type RelayInput = { action?: unknown; body?: unknown; account?: unknown; zohoAuthorization?: unknown };

export function createRelay(expectedHash: string, transport: typeof fetch = fetch) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') return reply(405, { error: 'Method not allowed' });
    if (!await authorized(request, expectedHash)) return reply(401, { error: 'Unauthorized' });
    const raw = await readBounded(request);
    if (!raw) return reply(400, { error: 'Invalid request' });
    let input: RelayInput;
    try { input = JSON.parse(raw); } catch { return reply(400, { error: 'Invalid request' }); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply(400, { error: 'Invalid request' });
    if (input.action === 'health') {
      try {
        const results = await Promise.all([
          transport('https://accounts.zoho.com/oauth/v2/token', { redirect: 'manual', signal: AbortSignal.timeout(10_000) }),
          transport('https://mail.zoho.com/api/accounts', { redirect: 'manual', signal: AbortSignal.timeout(10_000) }),
        ]);
        return reply(200, { accounts: results[0].status, mail: results[1].status });
      } catch { return reply(502, { error: 'Provider unavailable' }); }
    }
    let url: string, init: RequestInit;
    if (input.action === 'token' && typeof input.body === 'string' && input.body.length <= 14_000) {
      const form = new URLSearchParams(input.body);
      if (form.get('grant_type') !== 'refresh_token' ||
          !validCredential(form.get('client_id'), 512) ||
          !validCredential(form.get('client_secret')) ||
          !validCredential(form.get('refresh_token')) ||
          [...form.keys()].some(key => !['grant_type', 'client_id', 'client_secret', 'refresh_token'].includes(key)) ||
          [...form.keys()].length !== 4) return reply(400, { error: 'Invalid request' });
      url = 'https://accounts.zoho.com/oauth/v2/token';
      init = { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form.toString(), redirect: 'manual', signal: AbortSignal.timeout(12_000) };
    } else if (input.action === 'mail' && typeof input.body === 'string' && input.body.length <= 100_000 &&
               typeof input.account === 'string' && /^\d{1,30}$/.test(input.account) &&
               typeof input.zohoAuthorization === 'string' && /^Zoho-oauthtoken [^\s\u0000-\u001f\u007f]{1,4096}$/.test(input.zohoAuthorization)) {
      let message: Record<string, unknown>;
      try { message = JSON.parse(input.body); } catch { return reply(400, { error: 'Invalid request' }); }
      if (!message || typeof message !== 'object' || Array.isArray(message) || message.fromAddress !== sender ||
          !validEmail(message.toAddress) || typeof message.subject !== 'string' ||
          !message.subject.trim() || message.subject.length > 200 || /[\u0000-\u001f\u007f]/.test(message.subject) ||
          typeof message.content !== 'string' || !message.content.trim() || message.content.length > 80_000 ||
          message.mailFormat !== 'html' || message.encoding !== 'UTF-8' ||
          Object.keys(message).some(key => !['fromAddress', 'toAddress', 'subject', 'content', 'mailFormat', 'encoding'].includes(key)))
        return reply(400, { error: 'Invalid request' });
      url = `https://mail.zoho.com/api/accounts/${input.account}/messages`;
      init = { method: 'POST', headers: { Authorization: input.zohoAuthorization, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(message), redirect: 'manual', signal: AbortSignal.timeout(18_000) };
    } else return reply(400, { error: 'Invalid request' });
    try {
      const upstream = await transport(url, init);
      // Preserve provider status and JSON for the existing outbox logic.
      // Redirects and unexpectedly large/non-JSON responses are never followed.
      if (upstream.status >= 300 && upstream.status < 400) return reply(502, { error: 'Provider unavailable' });
      const text = await upstream.text();
      if (text.length > 30_000) return reply(502, { error: 'Provider unavailable' });
      let body: unknown;
      try { body = JSON.parse(text); } catch { return reply(502, { error: 'Provider unavailable' }); }
      return reply(upstream.status, body);
    } catch { return reply(502, { error: 'Provider unavailable' }); }
  };
}
