'use strict';
// Guard Node-side tooling (the Worker's outbound service is separately denied).
// Local named pipes and numeric loopback only; no ambient control-plane fetches.
const net = require('node:net');
const orig = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...a) {
  const tag = Array.isArray(a[0]) ? a[0][0] : a[0];
  let h;
  if (tag && typeof tag === 'object') {
    if (tag.path && !tag.host && !tag.port) return orig.apply(this, a);
    h=tag.host;
  } else if (typeof tag === 'number') h=(typeof a[1] === 'string' ? a[1] : undefined);
  else if (typeof tag === 'string' && !/^\d+$/.test(tag)) return orig.apply(this, a);
  if (h && !['127.0.0.1','localhost','::1','[::1]','::ffff:127.0.0.1'].includes(String(h))) throw new Error('Non-loopback TCP denied by reference QA');
  return orig.apply(this,a);
};
if (globalThis.fetch) {
  const origFetch=globalThis.fetch;
  globalThis.fetch=(x,...a)=>{const u=new URL(typeof x==='string'||x instanceof URL?x:x.url);if (!['127.0.0.1','localhost','[::1]'].includes(u.hostname)) throw new Error('Non-loopback fetch denied by reference QA');return origFetch(x,...a);};
}
