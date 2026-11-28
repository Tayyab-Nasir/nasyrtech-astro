'use strict';
// Narrow in-process experiment. Reuse only the pinned parser/mount primitives; no upstream test main.
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm'),assert=require('node:assert/strict');
const baseline=process.argv[2]==='r4';
const W=process.cwd(),D=p.resolve(__dirname,'../..'),up=p.join(D,baseline?'r4-independent/pricing/probe.cjs':'r5-pricing/probe.cjs');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
for(const guard of [p.join(W,'scripts/astro/loopback-only.cjs'),p.join(D,'r4-parent/no-sockets.cjs')]) assert.ok(require.cache[require.resolve(guard)]);
for(const [key,v] of Object.entries({CI:'true',ASTRO_TELEMETRY_DISABLED:'1',NPM_CONFIG_OFFLINE:'true',NODE_DISABLE_COMPILE_CACHE:'1'})) assert.equal(process.env[key],v);
for(const key of ['HOME','USERPROFILE','TMP','TEMP','TMPDIR']) assert.ok(p.resolve(process.env[key]).startsWith(__dirname+p.sep));
const bytes=fs.readFileSync(up); assert.equal(hash(bytes),baseline?'d6d460e6319c21c726ea207e73a7c75776ccfbf50861e203221ce77defd3e00f':'88aea03ab614b89d4a6207ebe116b530a5a28e84c46d316bdd957b2e04fc8f65');
const parts=bytes.toString('utf8').split('(async()=>{const client=');assert.equal(parts.length,2);
const X=vm.compileFunction(parts[0]+'\nreturn {doc,island,fixture,mount,state,space,rows,expectedRows,act,req,pathToFileURL,afterCompare};',['require'])(require);
assert.equal(hash(X.doc),'b7ded2e8c1dfbd4b0279f59cceafdc30ae046f1210ab7aaad1fb8820760729c6');assert.equal(hash(X.island),'d297a86d31c67bf0b5b7d9e96f53d22c5eb6949f1154429186cfe897133b02fc');
const follow=X.doc.slice(X.doc.indexOf(X.island)+X.island.length).match(/^<\/div>(<section class="section pricing-custom">[\s\S]*?<\/section>)/)[1];
const tog='.pricing-compare-toggle', complete='.pricing-plan.is-featured a', name=e=>e.matches(tog)?'Compare':e.getAttribute('href')||e.id||e.tagName;
const completeHref='/contact/?service=branding-design&offering=brand-strategy&package=Complete#project-brief',connectedHref=completeHref.replace('=Complete#','=Connected#');
// Model uncancelled sequential default only for this fixture's native controls (no CSS/layout/UA chrome).
function tab(w,reverse){const d=w.document,src=d.activeElement;assert.ok(src.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Tab',shiftKey:reverse,bubbles:true,cancelable:true})));const items=Array.from(d.querySelectorAll('a[href],button')).filter(e=>!e.disabled&&e.tabIndex>=0&&!e.closest('[inert],[hidden]'));assert.ok(items.includes(src));const dest=items[items.indexOf(src)+(reverse?-1:1)];assert.ok(dest);dest.focus();assert.equal(d.activeElement,dest);dest.dispatchEvent(new w.KeyboardEvent('keyup',{key:'Tab',shiftKey:reverse,bubbles:true}));return dest;}
const fails=[];
(async()=>{const client=(await import(X.pathToFileURL(X.req.resolve('@astrojs/react/client.js')).href)).default;
if(baseline){const states=[];const snap=(w)=>{const s=X.state(w);states.push([s.focus,s.expanded,s.rows.join('/')]);};const {w,errors}=X.fixture('',X.afterCompare,w=>{const b=w.document.querySelector(tog);b.focus();snap(w);assert.ok(X.space(w));assert.ok(!b.isConnected);snap(w);});snap(w);const close=await X.mount(w,client);snap(w);const activated=X.space(w);snap(w);assert.deepEqual(errors,[]);console.log(JSON.stringify({revision:'R4',states,secondSpaceOnCurrentFocus:activated}));await close();process.exitCode=activated&&states.at(-1)[1]==='false'?0:1;return;}
for(const [mode,partial] of [['stay',true],['back',true],['forward',true],['unfocused:body',true],['unfocused:quote',true],['unfocused:quote',false]]){
 const phases=[],focusEvents=[],bad=[];let orig,owner,live,reason='';const keep=(v,s)=>{if(!v)bad.push(s);};
 const phase=(d,tag)=>{const b=d.querySelector(tog),id=b.getAttribute('aria-controls'),panels=d.querySelectorAll('#'+id),rows=X.rows(d);assert.equal(id,'pricing-plan-panel');assert.equal(panels.length,1);assert.ok(panels[0].contains(b));const expanded=b.getAttribute('aria-expanded');assert.equal(b.textContent,expanded==='true'?'Show the essentials':'Compare all inclusions');assert.deepEqual(rows,X.expectedRows('brand-strategy').map(r=>expanded==='true'?r:r.slice(0,4)));phases.push([tag,name(d.activeElement),expanded,rows.map(r=>r.length).join('/')]);};
 const activation=w=>{const d=w.document;orig=d.querySelector(tog);assert.ok(!orig.disabled);assert.equal(Boolean(d.querySelector('.pricing-scope-note')),!partial);
   owner=mode==='unfocused:quote'?d.querySelector(complete):mode==='unfocused:body'?d.body:orig;if(owner!==d.body)owner.focus();assert.equal(d.activeElement,owner);
   if(mode==='unfocused:quote'){const prior=d.querySelector('.pricing-plan a');prior.focus();assert.equal(tab(w,false),owner);assert.equal(owner.getAttribute('href'),completeHref);}
   phase(d,'before');d.addEventListener('focusin',e=>{if(e.target.matches(tog)){const b=e.target;focusEvents.push([b.textContent,b.getAttribute('aria-expanded'),b.getAttribute('aria-controls'),X.rows(d).map(x=>x.length).join('/')]);}});
   if(mode.startsWith('unfocused:'))orig.click();else assert.ok(X.space(w));live=d.querySelector(tog);phase(d,'first');assert.equal(orig.isConnected,!partial);assert.equal(live.getAttribute('aria-expanded'),'true');
   if(mode==='unfocused:quote'){owner=d.querySelector(complete);reason='focus on equivalent native Complete anchor';}
   else if(mode==='unfocused:body'){reason='BODY retained';}else{owner=live;reason='live Compare retained';}
   keep(d.activeElement===owner,'first: '+reason);
   if(mode==='back'){owner=tab(w,true);assert.equal(name(owner),connectedHref);phase(d,'after Shift+Tab at cut');}
 };
 const {w,errors}=X.fixture('',partial?X.afterCompare:'',activation),d=w.document;if(!partial)activation(w);assert.deepEqual(errors,[]);phase(d,'post-tail');keep(d.activeElement===owner,'post-tail: '+reason);
 // `follow` is a fixed section from the SHA-256-checked local page above; no external or visitor markup.
 if(mode==='forward'){d.querySelector('[data-pricing-entry]').insertAdjacentHTML('afterend',follow);owner=tab(w,false);assert.equal(name(owner),'/services/#service-directory');phase(d,'after Tab');}
 const oldOwner=owner;let n=0;d.querySelector('[data-pricing-entry]').addEventListener('pricing:ready',()=>{n++;phase(d,'ready-event');keep(d.activeElement===oldOwner,'ready-event: chosen focus');});const close=await X.mount(w,client);assert.equal(n,1);phase(d,'after ready');keep(d.activeElement===oldOwner,'after ready: chosen focus');
 if(mode==='stay'){await X.act(async()=>assert.ok(X.space(w)));phase(d,'second Space on current focus');assert.equal(d.activeElement,live);assert.equal(live.getAttribute('aria-expanded'),'false');}
 assert.deepEqual(focusEvents,mode.startsWith('unfocused:')?[]:[['Show the essentials','true','pricing-plan-panel','3/4/5']]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({mode,partial,phases,compareFocusEvents:focusEvents,bad}));fails.push(...bad);await close();
}console.log('Failed focus checkpoints:',fails.length);process.exitCode=fails.length?1:0;
})().catch(e=>{console.error(e);process.exitCode=2;});
