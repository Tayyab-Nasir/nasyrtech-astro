import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { setImmediate as immediate } from 'node:timers/promises';

// Use the real DOM event algorithm and real React roots. A delayed loader replaces network timing;
// live browser and packaged-Worker checks separately exercise the actual delivery path.
const entry=fileURLToPath(new URL('./surface-fixture.tsx', import.meta.url));
const runtime=fileURLToPath(new URL('../../src/astro/runtime/surface.ts',import.meta.url));
const state=fileURLToPath(new URL('../../src/astro/runtime/state.ts',import.meta.url));
const req=createRequire(import.meta.url);
const html='<div id="root"><div data-motion="off"><main><section id="tools"><button aria-label="First">First</button><button aria-label="Second">Second</button><input aria-label="Draft" value=""><a href="#answer">Answer</a></section><p id="answer">Native destination</p></main></div></div>';
const newDOM=()=>new JSDOM(html,{url:'https://local.invalid/resources/test/',pretendToBeVisual:true});
async function waitFor(f){for(let i=0;i<100;i++){if(f())return;await immediate()}assert.ok(f(),'surface did not commit')}

test('motion state and a slow surface preserve a visitor’s first real action',async()=>{
  const dom=newDOM(), win=dom.window; const old=new Map();
  for (const [n,v] of Object.entries({window:win,document:win.document,Element:win.Element,HTMLElement:win.HTMLElement,Node:win.Node,HTMLInputElement:win.HTMLInputElement,HTMLSelectElement:win.HTMLSelectElement,HTMLTextAreaElement:win.HTMLTextAreaElement,KeyboardEvent:win.KeyboardEvent,MouseEvent:win.MouseEvent,Event:win.Event,location:win.location,localStorage:win.localStorage,sessionStorage:win.sessionStorage,requestAnimationFrame:win.requestAnimationFrame.bind(win),cancelAnimationFrame:win.cancelAnimationFrame.bind(win)})){old.set(n,Object.getOwnPropertyDescriptor(globalThis,n));Object.defineProperty(globalThis,n,{value:v,configurable:true,writable:true})}
  win.matchMedia=globalThis.matchMedia=(query)=>({media:query,matches:false,addEventListener(){},removeEventListener(){}});
  try {
    let demo;
    if(existsSync(runtime)&&existsSync(state)){
      const dir=await mkdtemp(fileURLToPath(new URL('../../.astro-fixture-',import.meta.url)));
      try {
        const output=join(dir,'fixture.cjs');
        await build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',packages:'external',outfile:output,jsx:'automatic',logLevel:'silent'});
        demo=req(output);
      } finally {await rm(dir,{force:true,recursive:true});}
      demo.start();
    }
    assert.equal(document.querySelector('[data-motion]').dataset.motion,'on','a normal visitor must not be stuck in the SSR reduced-motion fallback');
    const before=document.querySelectorAll('#tools button')[1];before.focus();before.click();
    assert.equal(demo.calls(),0,'not yet loaded; this click must be replayed once');
    assert.equal(document.activeElement,before,'initially preserve the visitor’s focus');
    demo.release();await waitFor(()=>demo.calls()===1);assert.equal(demo.last(),'Second');assert.equal(document.activeElement?.getAttribute('aria-label'),'Second');
    const now=document.querySelectorAll('#tools button')[1];now.click();assert.equal(demo.calls(),2,'normal clicks not double-applied');
    demo.pause();assert.equal(document.querySelector('[data-motion]').dataset.motion,'off');assert.equal(localStorage.getItem('nasyrtech-motion'),'off');
    await waitFor(()=>document.querySelector('#tools')?.getAttribute('data-effective-motion')==='off');
    // React's external store schedules a render after the synchronous shell
    // attribute update. Let the real commit finish before closing this DOM.
    await immediate();
    assert.equal(document.querySelectorAll('#tools').length,1);assert.equal(document.querySelector('main > #answer').textContent,'Native destination');
  } finally {dom.window.close();for(const [n,v] of old){if(v)Object.defineProperty(globalThis,n,v);else delete globalThis[n]} delete globalThis.matchMedia;}
});
