// Preload in the isolated local Wrangler control plane. Worker services receive
// no provider credentials; --local disables remote resource bindings.
const net = require('node:net');
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = first && typeof first === 'object' && first.port != null ? first.host : typeof first === 'number' ? args[1] : null;
  if (typeof host === 'string' && !['127.0.0.1','localhost','::1','[::1]'].includes(host)) throw new Error('Local review denies non-loopback TCP');
  return connect.apply(this,args);
};
