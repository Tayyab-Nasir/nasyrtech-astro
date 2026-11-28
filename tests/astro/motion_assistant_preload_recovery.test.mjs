// Exercise the installed Vite production import wrapper, not a synthetic DOM event.
// Only chunk delivery is controlled; emitted JS, React and the recovery timer run normally.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {JSDOM, VirtualConsole} from 'jsdom';
import {build} from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const entry = 'fixture:assistant-entry', other = 'fixture:unowned-feature';
const {output} = await build({root, configFile:false, envFile:false, publicDir:false, logLevel:'error',
  plugins:[{name:'recovery-test-entry',
    resolveId(id) { if (id === entry || id === other) return '\0' + id; },
    load(id) {
      if (id === '\0' + entry) return `import {installAssistant} from '/src/astro/runtime/assistant.ts';
        window.fixtureApp = {installAssistant, loadUnowned: () => import('${other}')};`;
      if (id === '\0' + other) return 'export const ready = true;';
    },
  }],
  build:{write:false, copyPublicDir:false, cssCodeSplit:false, minify:false, reportCompressedSize:false,
    rollupOptions:{input:entry, preserveEntrySignatures:'strict'}},
});
const chunks = new Map(output.filter(o => o.type === 'chunk').map(o => [o.fileName, o]));
function fileFor(id) {
  const hits = [...chunks.values()].filter(c => Object.keys(c.modules).some(m => m.replaceAll('\\','/').endsWith(id)));
  assert.equal(hits.length, 1, `expected exactly one emitted chunk for ${id}`);
  return hits[0].fileName;
}
const files = {entry:fileFor('\0' + entry), reader:fileFor('/src/analytics-choice.ts'), sender:fileFor('/src/SiteAnalytics.tsx'),
  launcher:fileFor('/src/AssistantLauncher.tsx'), other:fileFor('\0' + other)};
assert.equal(new Set(Object.values(files)).size, Object.keys(files).length, 'import boundaries must remain distinct');
const role = new Map(Object.entries(files).map(([name,file]) => [file,name]));
let sequence = 0;
async function realm(t, {deny = new Map(), hold = new Map()} = {}) {
  const base = `nt-fixture://case-${++sequence}/`, events = [], requests = [], attempts = [], navigation = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (/navigation/i.test(e.message)) navigation.push(e); else throw e; });
  const {window:w} = new JSDOM('<body data-page-kind="home"><div id="root"><div data-motion="off"><main><textarea></textarea></main><dialog id="site-menu"></dialog></div></div></body>',
    {url:'https://fixture.invalid/', pretendToBeVisual:true, virtualConsole:vc});
  const d = w.document, saved = new Map(), notices = [];
  const observer = new w.MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) if (node.matches?.(alert)) notices.push(node);
  });
  observer.observe(d.body,{childList:true,subtree:true});
  w.localStorage.setItem('nasyrtech-optional-counts', 'on');
  w.sessionStorage.setItem('nt-assistant-greeting','seen');
  w.matchMedia = () => ({matches:false, addEventListener(){}, removeEventListener(){}});
  w.fetch = async (...args) => { requests.push(args); throw Error('no transport in this fixture'); };
  for (const key of ['window','document','navigator','location','localStorage','sessionStorage','Event','MouseEvent','Element','HTMLElement','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','Node','MutationObserver','getComputedStyle','requestAnimationFrame','cancelAnimationFrame','matchMedia','fetch']) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis,key));
    const value = w[key];
    Object.defineProperty(globalThis,key,{configurable:true,writable:true,value:/^(getComputedStyle|requestAnimationFrame|cancelAnimationFrame)$/.test(key)?value.bind(w):value});
  }
  w.addEventListener('vite:preloadError', e => events.push(e));
  const entered = new Set();
  w.awaitFixtureChunk = name => { entered.add(name); return hold.get(name).promise; };
  const hook = registerHooks({
    resolve(spec, ctx, next) {
      if (!spec.startsWith(base) && !ctx.parentURL?.startsWith(base)) return next(spec,ctx);
      const url = new URL(spec, ctx.parentURL), name = role.get(url.pathname.slice(1));
      if (name) attempts.push(name);
      if (deny.has(name)) throw deny.get(name);
      return {url:url.href, shortCircuit:true};
    },
    load(url,ctx,next) {
      if (!url.startsWith(base)) return next(url,ctx);
      const file = new URL(url).pathname.slice(1), name = role.get(file);
      const prefix = hold.has(name) ? `await window.awaitFixtureChunk(${JSON.stringify(name)});\n` : '';
      return {format:'module', source:prefix + chunks.get(file).code, shortCircuit:true};
    },
  });
  t.after(() => { observer.disconnect(); hook.deregister(); w.close(); for (const [key,desc] of saved) {
    if (desc) Object.defineProperty(globalThis,key,desc); else delete globalThis[key];
  }});
  await import(base + files.entry);
  const app = w.fixtureApp;
  const draft = d.querySelector('textarea'); draft.value = 'Unsent enquiry'; draft.focus();
  app.installAssistant();
  return {app,w,events,requests,attempts,entered,navigation,notices,draft,q:s=>d.querySelector(s)};
}
async function until(check, message) {
  for (let i=0; i<100 && !check(); i++) await delay(3);
  assert.ok(check(), message);
}
const turn = w => new Promise(resolve => w.setTimeout(resolve,0));
const alert = '.preload-recovery[role="alert"]';
for (const blocked of ['reader','sender']) test(`Vite: refusing only the ${blocked} leaves no notice over the home launcher`, async t => {
  const reason = new TypeError('module unavailable');
  const f = await realm(t,{deny:new Map([[blocked,reason]])});
  await until(()=>f.events.length && f.q('.nt-launcher'), 'did not exercise the package failure and real launcher');
  for (const name of ['pageshow','storage','nt:optional-counts-change']) f.w.dispatchEvent(new f.w.Event(name));
  await turn(f.w);
  assert.deepEqual(f.events.map(e=>[e.cancelable,e.defaultPrevented,e.payload === reason]), [[true,false,true]]);
  assert.equal(f.attempts.filter(x=>x===blocked).length,1);
  assert.deepEqual(f.requests,[]); assert.deepEqual(f.navigation,[]);
  assert.equal(f.q('textarea'),f.draft); assert.equal(f.draft.value,'Unsent enquiry');
  assert.equal(!!f.q(alert),false,'optional import raised the pointer-intercepting recovery notice');
  assert.equal(f.notices.length,0,'even a transient recovery notice can take the pointer');
  assert.equal(f.q('.nt-launcher').closest('[hidden],[inert],[aria-hidden="true"],:disabled'),null);
});

for (const [first,shared] of [['reader',false],['other',false],['other',true]]) {
  test(`Vite: concurrent unowned failure survives (${first} first, shared payload=${shared})`, async t => {
    const second = first === 'reader' ? 'other' : 'reader';
    const reasons = {reader:new TypeError('module unavailable'), other:new TypeError('module unavailable')};
    if (shared) reasons.other = reasons.reader;
    const gates = new Map(['reader','other'].map(name=>[name,Promise.withResolvers()]));
    const f = await realm(t,{hold:gates});
    const unowned = assert.rejects(f.app.loadUnowned(), e => e === reasons.other);
    await until(()=>f.entered.size === 2 && f.q('.nt-launcher'),'both actual imports must be outstanding');
    // Release the other fault inside Vite's first dispatch, before either recovery timer.
    f.w.addEventListener('vite:preloadError',()=>gates.get(second).reject(reasons[second]),{once:true});
    gates.get(first).reject(reasons[first]);
    await unowned;
    await until(()=>f.events.length === 2,'expected two independent Vite dispatches');
    await turn(f.w);
    assert.equal(f.events[0].payload,reasons[first]); assert.equal(f.events[1].payload,reasons[second]);
    assert.ok(f.events.every(e=>e.cancelable && !e.defaultPrevented));
    assert.match(f.q(alert)?.textContent ?? '',/Part of this page could not load/);
    assert.equal(f.q(alert+' button').hidden,true,'no retry owner for the unrelated import');
    assert.deepEqual(f.requests,[]); assert.deepEqual(f.navigation,[]);
  });
}

test('Vite: an actual launcher fault still announces and retries alongside a denied reader', async t => {
  const reader = new TypeError('module unavailable'), launcher = new TypeError('module unavailable');
  const deny = new Map([['reader',reader],['launcher',launcher]]);
  const f = await realm(t,{deny});
  await until(()=>f.events.length === 2 && f.q(alert),'the missing launcher must have a recovery owner');
  await turn(f.w);
  assert.ok(f.events.some(e=>e.payload === reader) && f.events.some(e=>e.payload === launcher));
  assert.ok(f.events.every(e=>e.cancelable && !e.defaultPrevented));
  assert.equal(f.q('.nt-launcher'),null);
  const retry = f.q(alert+' button'); assert.equal(retry.hidden,false); assert.match(retry.textContent,/Try again/);
  deny.delete('launcher'); retry.click();
  await until(()=>f.q('.nt-launcher'),'retry did not restore the real launcher');
  await turn(f.w);
  assert.equal(f.q(alert),null,'the optional failure must not leave a stale notice after retry');
  assert.equal(f.q('textarea'),f.draft); assert.equal(f.draft.value,'Unsent enquiry');
  assert.deepEqual(f.requests,[]); assert.deepEqual(f.navigation,[]);
});
