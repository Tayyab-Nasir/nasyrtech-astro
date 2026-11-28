import test from 'node:test';
import assert from 'node:assert/strict';
import {installPreloadRecovery} from '../../src/preload-recovery.ts';

class Element extends EventTarget {
  constructor() { super(); this.children=[]; this.attributes={}; this.textContent=''; }
  append(...children) { this.children.push(...children); }
  setAttribute(name, value) { this.attributes[name]=value; }
}
class Input extends Element {
  constructor(value='') { super(); this.type='text'; this.value=value; this.checked=false; this.defaultChecked=false; }
}
class Textarea extends Element { constructor(value='') { super(); this.value=value; } }
class Select extends Element { constructor(index=0) { super(); this.selectedIndex=index; } }

function environment({storage=new Map(),online=true,fields=[],blockedStorage=false}={}) {
  const original=Object.fromEntries(['window','document','navigator','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const doc=new EventTarget(); doc.body=new Element(); doc.createElement=()=>new Element(); doc.querySelectorAll=()=>fields;
  const win=new EventTarget(); let reloads=0;
  win.location={reload:()=>{reloads++;}};
  win.sessionStorage={getItem:key=>{if(blockedStorage)throw Error('blocked');return storage.get(key)??null;},setItem:(key,value)=>{if(blockedStorage)throw Error('blocked');storage.set(key,value);}};
  for(const [key,value] of Object.entries({window:win,document:doc,navigator:{onLine:online},HTMLInputElement:Input,HTMLTextAreaElement:Textarea,HTMLSelectElement:Select}))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  installPreloadRecovery();
  return {win,doc,reloads:()=>reloads,restore:()=>{for(const [key,descriptor] of Object.entries(original)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}};
}

test('a stale clean page reloads once, then offers a manual recovery instead of looping',()=>{
  const storage=new Map(); const first=environment({storage});
  try {const event=new Event('vite:preloadError',{cancelable:true});first.win.dispatchEvent(event);assert.equal(first.reloads(),1);assert.equal(event.defaultPrevented,true);} finally {first.restore();}
  const second=environment({storage});
  try {second.win.dispatchEvent(new Event('vite:preloadError',{cancelable:true}));assert.equal(second.reloads(),0);assert.equal(second.doc.body.children.length,1);assert.match(second.doc.body.children[0].children[0].textContent,/Copy any information/);} finally {second.restore();}
});

test('an edited or prefilled form is preserved and gets a single reload notice',()=>{
  for(const scenario of ['edited','prefilled']){
    const env=environment({fields:scenario==='prefilled'?[new Input('Project details')]:[]});
    try {if(scenario==='edited')env.doc.dispatchEvent(new Event('input'));env.win.dispatchEvent(new Event('vite:preloadError',{cancelable:true}));env.win.dispatchEvent(new Event('vite:preloadError',{cancelable:true}));assert.equal(env.reloads(),0);assert.equal(env.doc.body.children.length,1);assert.equal(env.doc.body.children[0].attributes.role,'alert');} finally {env.restore();}
  }
});

test('offline or unavailable session storage does not trigger an automatic reload',()=>{
  for(const settings of [{online:false},{blockedStorage:true}]){
    const env=environment(settings);
    try {env.win.dispatchEvent(new Event('vite:preloadError',{cancelable:true}));assert.equal(env.reloads(),0);assert.equal(env.doc.body.children.length,1);} finally {env.restore();}
  }
});
