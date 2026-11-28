'use strict';
// All target anchors come from the sealed pricing island. No click/navigation on a quote.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),p=require('node:path');
const W=process.env.NT_R5_SOURCE,D=process.env.NT_R5_EVIDENCE;for(const g of [p.join(W,'scripts/astro/loopback-only.cjs'),p.join(D,'r4-parent/no-sockets.cjs')]) assert.ok(require.cache[require.resolve(g)]);
const parts=fs.readFileSync(process.env.NT_R6_UP,'utf8').split('(async()=>{const client=');assert.equal(parts.length,2);
const X=vm.compileFunction(parts[0]+'\nreturn {fixture,mount,act,expectedRows,rows,market,afterCompare,req,pathToFileURL,doc,island};',['require'])(require);
const tiers=['Focused','Complete','Connected'],quotes=s=>[...s.querySelectorAll('.pricing-plan a')],toggle='.pricing-compare-toggle';
const href=(tier,market)=>'/contact/?service=branding-design&offering=brand-strategy&package='+tier+(market?'&market=toronto':'')+'#project-brief';
// `follow` is static markup sliced from the hash-pinned route, never visitor-controlled HTML.
const follow=X.doc.slice(X.doc.indexOf(X.island)+X.island.length).match(/^<\/div>(<section class="section pricing-custom">[\s\S]*?<\/section>)/)[1];
const jobs=[];for(const tier of tiers)for(const cut of [true,false])for(const market of [false,true])jobs.push({name:`${tier}-${cut?'cut':'full'}${market?'-Toronto':''}`,tier,cut,market});
for(const name of ['outside-owner','outside-duplicate','missing-live','ambiguous-live','ambiguous-source','intervening-choice','intervening-Compare','intervening-id','late-choice'])jobs.push({name,tier:'Complete',cut:true,market:false});
(async()=>{const client=(await import(X.pathToFileURL(X.req.resolve('@astrojs/react/client.js')).href)).default;let failed=0;
for(const {name,tier,cut,market} of jobs){const bad=[],phases=[];let wanted,orig,old,chosen,external,stale,events=0,anyQuoteClick=0;const observe=(d,phase)=>{const a=d.activeElement,b=d.querySelector(toggle);assert.equal(b.getAttribute('aria-controls'),'pricing-plan-panel');assert.equal(d.querySelectorAll('#pricing-plan-panel').length,1);assert.equal(b.getAttribute('aria-expanded'),'true');assert.deepEqual(X.rows(d),X.expectedRows('brand-strategy'));if(a!==wanted||!wanted.isConnected)bad.push(phase);phases.push([phase,a.getAttribute('href')||a.id||a.tagName]);};
 const activate=w=>{const d=w.document,sec=d.querySelector('#packages'),e=d.querySelector('[data-pricing-entry]');assert.equal(!d.querySelector('.pricing-scope-note'),cut);if(market)X.market(w,'toronto');const i=tiers.indexOf(tier);const links=quotes(sec);assert.deepEqual(links.map(a=>a.getAttribute('href')),tiers.map(k=>href(k,market)));assert.deepEqual([...sec.querySelectorAll('.pricing-plan h4')].map(h=>h.textContent),tiers);old=links[i];assert.equal(old.id,'');assert.equal(old.href,new w.URL(href(tier,market),w.location).href);orig=sec.querySelector(toggle);assert.equal(orig.getAttribute('aria-expanded'),'false');
 if(name==='outside-owner'){e.insertAdjacentHTML('beforebegin',follow);external=d.querySelector('a[href="/services/#service-directory"]');assert.ok(external&&!sec.contains(external));}
 if(name==='ambiguous-source')links[0].setAttribute('href',href(tier,market));
 chosen=external||(name==='intervening-Compare'?orig:name==='intervening-id'?sec.querySelector('#pricing-category-0'):old);chosen.focus();assert.equal(d.activeElement,chosen);
 d.addEventListener('focusin',ev=>{if(ev.target.matches(toggle))events++;});d.addEventListener('click',ev=>{if(ev.target.closest('a'))anyQuoteClick++;},true);
 // Inject exactly at the replacement boundary; the extra/missing destination and an alternate choice
 // are adversarial controls, not claims about the published markup or physical input.
 const replace=sec.replaceWith;let undo=()=>{};if(cut)sec.replaceWith=function(live){replace.call(this,live);assert.equal(sec.isConnected,false);const fresh=quotes(live);stale=!chosen.isConnected;
   if(name==='outside-duplicate'){const other=links[0];other.setAttribute('href',href(tier,market));e.before(other);undo=()=>other.remove();}
   if(name==='missing-live'||name==='ambiguous-live'){const dest=fresh[name==='missing-live'?i:0],prior=dest.getAttribute('href');if(name==='missing-live')dest.removeAttribute('href');else dest.setAttribute('href',href(tier,market));undo=()=>dest.setAttribute('href',prior);}
   if(name.startsWith('intervening-')){assert.equal(d.activeElement,d.body);fresh[2].focus();assert.equal(d.activeElement,fresh[2]);}
 };
 orig.click();assert.equal(orig.isConnected,!cut);assert.equal(chosen.isConnected,!cut||name==='outside-owner');if(cut)assert.equal(stale,!chosen.isConnected);const live=quotes(d.querySelector('#packages'));
 wanted=external||(name.startsWith('intervening-')?live[2]:['missing-live','ambiguous-live','ambiguous-source'].includes(name)?d.body:live[i]);observe(d,'first');undo();assert.deepEqual(live.map(a=>a.getAttribute('href')),tiers.map(k=>href(k,market)));if(name==='late-choice'){wanted=live[0];wanted.focus();observe(d,'later deliberate choice');}
 };
 const {w,errors}=X.fixture(!cut&&market?'?market=toronto':'',cut?X.afterCompare:'',activate),d=w.document;if(!cut)activate(w);assert.deepEqual(errors,[]);observe(d,'post-tail');let ready=0;d.querySelector('[data-pricing-entry]').addEventListener('pricing:ready',()=>{ready++;observe(d,'ready-event');});const close=await X.mount(w,client);assert.equal(ready,1);observe(d,'after ready');assert.deepEqual(quotes(d.querySelector('#packages')).map(a=>a.getAttribute('href')),tiers.map(k=>href(k,market)));assert.deepEqual(errors,[]);if(events)bad.push('Compare received focus');assert.equal(anyQuoteClick,0);console.log(JSON.stringify({name,phases,compareFocusEvents:events,quoteClicks:anyQuoteClick,bad}));if(bad.length)failed++;await close();}
process.exitCode=failed?1:0;})().catch(e=>{console.error(e);process.exitCode=2;});
