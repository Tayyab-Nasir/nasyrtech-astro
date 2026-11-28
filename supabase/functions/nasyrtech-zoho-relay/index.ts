import { createRelay } from './relay.ts';

// Deployment replaces this placeholder with the hash of a random server key.
// The key itself is stored only in the website's server-side secret store.
const handler = createRelay('__RELAY_KEY_SHA256__');
Deno.serve(handler);
