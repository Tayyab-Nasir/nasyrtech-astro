import test from 'node:test';
import assert from 'node:assert/strict';
import { clearPendingBooking, conversationLifetime, conversationStorageKey, maintainConversationStorage, maintainPendingBookingStorage, pendingBookingLifetime, pendingBookingStorageKey, readPendingBooking, savePendingBooking } from '../../src/assistant-storage.ts';

function withStorage(run) {
  const original={window:globalThis.window,document:globalThis.document,sessionStorage:globalThis.sessionStorage,now:Date.now};
  const values=new Map(),timers=new Map(),listeners=new Map(),windowListeners=new Map();
  let now=2_000_000_000,nextTimer=0;
  globalThis.sessionStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};
  globalThis.window={setTimeout:(callback,delay)=>{const id=++nextTimer;timers.set(id,{callback,delay});return id;},clearTimeout:id=>timers.delete(id),addEventListener:(event,callback)=>windowListeners.set(event,callback),removeEventListener:event=>windowListeners.delete(event),dispatchEvent:event=>windowListeners.get(event.type)?.()};
  globalThis.document={visibilityState:'visible',addEventListener:(event,callback)=>listeners.set(event,callback),removeEventListener:event=>listeners.delete(event)};
  Date.now=()=>now;
  const clock={advance:ms=>{now+=ms;},fire:()=>{const [id,timer]=timers.entries().next().value;timers.delete(id);timer.callback();return timer.delay;},delay:()=>timers.values().next().value?.delay,visible:()=>listeners.get('visibilitychange')?.(),listeners,windowListeners};
  try{return run({values,clock,get now(){return now;}});}finally{
    Date.now=original.now;
    for(const key of ['window','document','sessionStorage'])original[key]===undefined?delete globalThis[key]:globalThis[key]=original[key];
  }
}

test('saved conversations expire without reopening the panel',()=>withStorage(({values,clock,now})=>{
  values.set(conversationStorageKey,JSON.stringify({savedAt:now-(conversationLifetime-5000),messages:[{role:'user',text:'Example'}]}));
  const stop=maintainConversationStorage();
  assert.equal(clock.delay(),5000);
  clock.advance(5000);clock.fire();
  assert.equal(values.has(conversationStorageKey),false);
  stop();
}));

test('an earlier expiry timer preserves a newer conversation and reschedules',()=>withStorage(({values,clock,now})=>{
  values.set(conversationStorageKey,JSON.stringify({savedAt:now-(conversationLifetime-5000),messages:[]}));
  const stop=maintainConversationStorage();
  clock.advance(4000);
  values.set(conversationStorageKey,JSON.stringify({savedAt:now+4000,messages:[{role:'user',text:'New message'}]}));
  clock.advance(1000);clock.fire();
  assert.equal(values.has(conversationStorageKey),true);
  assert.equal(clock.delay(),conversationLifetime-1000);
  clock.advance(conversationLifetime-1000);clock.fire();
  assert.equal(values.has(conversationStorageKey),false);
  stop();
}));

test('invalid timestamps and malformed saved conversations are removed',()=>{
  for(const makeValue of [now=>'{',now=>JSON.stringify({savedAt:now+1,messages:[]}),now=>JSON.stringify({savedAt:now-conversationLifetime,messages:[]}),now=>JSON.stringify({savedAt:now,messages:'invalid'})]){
    withStorage(({values,now})=>{
      values.set(conversationStorageKey,makeValue(now));
      const stop=maintainConversationStorage();
      assert.equal(values.has(conversationStorageKey),false);
      stop();
    });
  }
});

test('returning to a throttled tab removes expired storage and cleans up listeners',()=>withStorage(({values,clock,now})=>{
  values.set(conversationStorageKey,JSON.stringify({savedAt:now,messages:[]}));
  const stop=maintainConversationStorage();
  clock.advance(conversationLifetime+1);clock.visible();
  assert.equal(values.has(conversationStorageKey),false);
  stop();
  assert.equal(clock.listeners.size,0);
}));

const bookingReference='NT-11111111-1111-4111-8111-111111111111';
test('pending booking recovery stores only the minimum session-bound reference',()=>withStorage(({values,now})=>{
  assert.equal(savePendingBooking(bookingReference,now+3600000,'developer'),true);
  const saved=JSON.parse(values.get(pendingBookingStorageKey));
  assert.deepEqual(saved,{reference:bookingReference,start:now+3600000,specialist:'developer',savedAt:now});
  assert.deepEqual(readPendingBooking(),saved);
  assert.equal(JSON.stringify(saved).includes('email'),false);
  clearPendingBooking();assert.equal(readPendingBooking(),null);
}));
test('invalid, excessive or expired booking markers are discarded',()=>{
  for(const makeValue of [now=>'{',now=>JSON.stringify({reference:'bad',start:now,specialist:'developer',savedAt:now}),
    now=>JSON.stringify({reference:bookingReference,start:now,specialist:'other',savedAt:now}),
    now=>JSON.stringify({reference:bookingReference,start:now,specialist:'developer',savedAt:now+1}),
    now=>JSON.stringify({reference:bookingReference,start:now,specialist:'developer',savedAt:now-pendingBookingLifetime}),
    now=>JSON.stringify({reference:bookingReference,start:now,specialist:'developer',savedAt:now,email:'visitor@example.test'})]){
    withStorage(({values,now})=>{values.set(pendingBookingStorageKey,makeValue(now));assert.equal(readPendingBooking(),null);assert.equal(values.has(pendingBookingStorageKey),false);});
  }
});
test('a booking marker saved after startup expires without reopening the assistant',()=>withStorage(({values,clock,now})=>{
  const stop=maintainPendingBookingStorage();assert.equal(clock.delay(),undefined);
  assert.equal(savePendingBooking(bookingReference,now+3600000,'developer'),true);
  assert.equal(clock.delay(),pendingBookingLifetime);
  clock.advance(pendingBookingLifetime);clock.fire();assert.equal(values.has(pendingBookingStorageKey),false);
  stop();assert.equal(clock.listeners.size,0);assert.equal(clock.windowListeners.size,0);
}));
test('reading or returning to the tab does not extend booking-marker expiry',()=>withStorage(({values,clock,now})=>{
  savePendingBooking(bookingReference,now+3600000,'developer');const stop=maintainPendingBookingStorage();
  clock.advance(pendingBookingLifetime-5000);assert(readPendingBooking());clock.visible();assert.equal(clock.delay(),5000);
  clock.advance(5000);clock.fire();assert.equal(values.has(pendingBookingStorageKey),false);stop();
}));
