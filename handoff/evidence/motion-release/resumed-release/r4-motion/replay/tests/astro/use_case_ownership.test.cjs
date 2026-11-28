const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const Module = require('node:module');
const {setImmediate: tick} = require('node:timers/promises');
const {build} = require('esbuild');
const {JSDOM} = require('jsdom');

// Section SSR + actual installer, including its real React mount on the old code.
// Only unrelated dynamic route leaves are external; no application build or HTTP.
const repo = path.resolve(__dirname,'../..');
const compiled = build({stdin:{resolveDir:repo, loader:'tsx', contents:`
  import Stage from './src/astro/runtime/inner-use-case';
  import {MotionEnabled} from './src/astro/MotionPreference';
  import {serviceStories} from './src/showcase-content';
  import {renderToString} from 'react-dom/server';
  export const uses=serviceStories.find(s=>s.uses[0].title==='Customer support')!.uses;
  export const html=renderToString(<MotionEnabled.Provider value={false}><Stage story={{uses}}/></MotionEnabled.Provider>);
  export {installInner} from './src/astro/runtime/inner';
  export {initState,setMotion} from './src/astro/runtime/state';`},
  bundle:true, write:false, external:['react','react-dom','framer-motion'], mainFields:['module','main'],
  nodePaths:[path.dirname(path.dirname(require.resolve('react/package.json')))], format:'cjs', platform:'node', jsx:'automatic',
  supported:{'dynamic-import':false}, plugins:[{name:'scope-to-use-case',setup(b){
    b.onResolve({filter:/^\./},args=>args.kind==='dynamic-import' && path.basename(args.importer)==='inner.ts' &&
      !args.path.startsWith('./inner-use-case') ? {path:args.path,external:true} : undefined);
  }}]});

async function fixture(t,{os=false,saved}={}) {
  const code=(await compiled).outputFiles[0].text;
  const name=path.join(repo,'use-case-in-memory.cjs'), mod=new Module(name,module);
  mod.filename=name;mod.paths=Module._nodeModulePaths(repo);mod._compile(code,name);
  const {html,uses,initState,installInner,setMotion}=mod.exports;
  const dom=new JSDOM(`<body data-page-kind="specialty"><div id="root"><div data-motion="off"><main id="main">${html}</main></div></div></body>`,
    {url:'http://127.0.0.1/services/workflow-automation/',pretendToBeVisual:true});
  const w=dom.window, observers=[], animations=[];
  class Observer {
    constructor(cb){this.cb=cb;this.targets=new Set();observers.push(this)}
    observe(el){this.targets.add(el)} unobserve(el){this.targets.delete(el)} disconnect(){this.targets.clear()}
  }
  w.matchMedia=q=>({matches:q.includes('prefers-reduced-motion')&&os,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
  w.IntersectionObserver=w.ResizeObserver=Observer;
  w.HTMLElement.prototype.animate=function(frames,options){
    const effect={element:this,frames,options,cancelled:false,cancel(){this.cancelled=true}};animations.push(effect);return effect;
  };
  if(saved)w.localStorage.setItem('nasyrtech-motion',saved);
  const globals=['window','document','location','Element','HTMLElement','SVGElement','Node','Event','KeyboardEvent','MouseEvent',
    'IntersectionObserver','ResizeObserver','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','matchMedia','requestAnimationFrame','cancelAnimationFrame'];
  const before=globals.map(k=>Object.getOwnPropertyDescriptor(globalThis,k));
  globals.forEach(k=>Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:/AnimationFrame$/.test(k)?w[k].bind(w):w[k]}));
  t.after(()=>{dom.window.close();globals.forEach((k,i)=>before[i]?Object.defineProperty(globalThis,k,before[i]):delete globalThis[k]);});
  const q=s=>w.document.querySelector(s), all=s=>[...w.document.querySelectorAll(s)];
  const stage=q('.use-case-stage'), detail=q('.use-case-detail'), rings=all('.use-case-orbit i'), buttons=all('.use-case-options button');
  assert.equal(rings.length,3);assert.equal(buttons.length,uses.length);assert.equal(detail.querySelector('h3').textContent,'Customer support');
  initState();installInner();
  function near(){for(const o of observers){const entries=[...o.targets].map(target=>({target,isIntersecting:true,intersectionRatio:1}));if(entries.length)o.cb(entries,o);}}
  async function settle(){for(let i=0;i<6;i++)await tick();assert.equal(q('.preload-recovery'),null,'optional activation failed, not a valid identity witness');}
  return {w,q,all,stage,detail,rings,buttons,uses,animations,near,settle,setMotion,installInner};
}

for(const trigger of ['near','focus','hover','current option'])test(`workflow: ${trigger} preserves the original three rings`,async t=>{
  const f=await fixture(t); const [current,next]=f.buttons;
  if(trigger==='near')f.near();else if(trigger==='focus')next.focus();else if(trigger==='hover')next.dispatchEvent(new f.w.Event('pointerover',{bubbles:true}));else current.click();
  await f.settle();const after=f.all('.use-case-orbit i');assert.equal(after.length,3);
  assert.ok(f.rings.every((n,i)=>n===after[i] && n.isConnected),`${trigger} replaced existing orbit nodes`);
  assert.ok(f.detail===f.q('.use-case-detail'));assert.equal(f.animations.filter(a=>a.element===f.detail).length,0);
  if(trigger==='focus')assert.ok(f.w.document.activeElement===next);
});

// jsdom does not implement a keyboard's trusted default click. Model that click
// only when the real native button survives the uncancelled key event(s).
async function press(f,b,key){
  assert.ok(b instanceof f.w.HTMLButtonElement && !b.disabled && b.tabIndex===0);b.focus();
  const send=type=>b.dispatchEvent(new f.w.KeyboardEvent(type,{bubbles:true,cancelable:true,key}));
  assert.ok(send('keydown'));if(key==='Enter')b.click();await f.settle();assert.ok(b.isConnected && f.w.document.activeElement===b,'button lost focus before keyup');
  assert.ok(send('keyup'));if(key===' ')b.click();await f.settle();
}
for(const [label,prefs,moving] of [['normal',{},true],['OS reduced',{os:true},false],['user paused',{saved:'off'},false]]){
  test(`workflow: first changed choice exactly once, repeat is inert (${label})`,async t=>{
    const f=await fixture(t,prefs), [initial,next]=f.buttons;f.installInner();
    const changes=[];const observer=new f.w.MutationObserver(rs=>changes.push(...rs));observer.observe(f.stage,{childList:true});
    await press(f,next,' ');const panel=f.q('.use-case-detail');
    assert.deepEqual(changes.flatMap(r=>[...r.removedNodes]),[f.detail]);assert.deepEqual(changes.flatMap(r=>[...r.addedNodes]),[panel]);
    assert.ok(f.rings.every(n=>!n.isConnected));assert.equal(panel.querySelectorAll('.use-case-orbit[aria-hidden="true"] i').length,3);
    assert.equal(panel.querySelector('h3').textContent,f.uses[1].title);assert.equal(panel.querySelector('p').textContent,f.uses[1].copy);
    assert.deepEqual(f.all('.use-case-options [aria-pressed="true"]'),[next]);assert.ok(f.w.document.activeElement===next);
    const entries=f.animations.filter(a=>a.element===panel);assert.equal(entries.length,Number(moving));
    if(moving){assert.equal(entries[0].frames[0].transform,'translateY(25px)');assert.match(entries[0].frames.at(-1).transform,/^(none|translateY\(0(?:px)?\))$/);assert.equal(entries[0].options.duration,450);assert.equal(entries[0].options.easing.replaceAll(' ',''),'cubic-bezier(0.22,1,0.36,1)');}
    const rings=f.all('.use-case-orbit i');await press(f,next,'Enter');assert.equal(changes.flatMap(r=>[...r.removedNodes]).length,1);
    assert.ok(rings.every((n,i)=>n===f.all('.use-case-orbit i')[i]));assert.equal(f.animations.filter(a=>a.element===panel).length,entries.length);
    if(moving){f.setMotion(false);assert.ok(entries[0].cancelled,'pause must cancel an in-flight entrance');}
    await press(f,initial,'Enter');assert.deepEqual(f.all('.use-case-options [aria-pressed="true"]'),[initial]);assert.equal(f.q('.use-case-detail h3').textContent,f.uses[0].title);
    assert.equal(f.animations.filter(a=>a.element===f.q('.use-case-detail')).length,0);observer.disconnect();
  });
}
