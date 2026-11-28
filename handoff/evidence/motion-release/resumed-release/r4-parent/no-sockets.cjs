// Offline component fixtures use in-process DOM and stdio to the compiler. Do not open network sockets.
const net=require('node:net'), dgram=require('node:dgram'), dns=require('node:dns');
const deny=()=>{throw Error('Parent offline fixture: network operation denied');};
net.Socket.prototype.connect=deny;net.Server.prototype.listen=deny;dgram.createSocket=deny;
for(const obj of [dns,dns.promises])for(const key of Object.keys(obj))if(/^(lookup|resolve|reverse)/.test(key)&&typeof obj[key]==='function')obj[key]=deny;
