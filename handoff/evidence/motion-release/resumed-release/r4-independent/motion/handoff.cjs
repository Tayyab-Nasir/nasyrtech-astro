// Independent, in-process DOM control. No render, assets, timers, sockets or browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const W=process.cwd(), D=path.resolve(__dirname,'../..'), req=require('node:module').createRequire(path.join(W,'package.json'));
const {JSDOM}=req('jsdom'), ts=req('typescript'), hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const patch=fs.readFileSync(path.join(D,'r4-motion/workflow-orbit.patch'));
assert.equal(hash(patch),'7c40e25a11967284d54beb9d5c01fa6843a40bba305ac0413c4a35d11a140a64');
const diff=patch.toString(), controller=diff.split('@@ -0,0 +1,29 @@\n')[1].split('diff --git')[0].trimEnd().split('\n').map(l=>{assert.equal(l[0],'+');return l.slice(1)}).join('\n');
const [oldLine,newLine]=diff.split('\n').filter(l=>/^[-+]    (bind|own)\(main,'\.use-case-stage'/.test(l)).map(l=>l.slice(1));assert.ok(oldLine&&newLine);
const page=fs.readFileSync(path.join(W,'.astro-local/10f6be22-7fc7-4d84-ba74-5d46a57af855/package/client/services/workflow-automation/index.html'));
assert.equal(hash(page),'354a2e6c9c3532022c57f60a5646a44ec1912249d5b675a6437b88b40da6f023');const html=page.toString();
const stage=html.match(/<section class="section use-case-stage"[\s\S]*?<\/section>/)[0];const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('nt:page-controls-installed'));assert.ok(script.index<html.indexOf(stage));
function run(first){
const dom=new JSDOM('<body data-page-kind="specialty"><div id="root"><div data-motion="off"><main id="main"></main></div></div></body>',{url:'https://review.invalid/',runScripts:'outside-only',pretendToBeVisual:true}), w=dom.window,d=w.document;
// Only the digest-verified retained stage is inserted. All other route scripts/resources stay inert.
w.eval(script[1]);d.querySelector('main').innerHTML=stage;
const mods={},obs=[],effects=[]; const media=new w.EventTarget();media.matches=false;w.matchMedia=()=>media;
w.IntersectionObserver=class{constructor(cb){this.cb=cb;this.targets=[];obs.push(this)}observe(e){this.targets.push(e)}unobserve(){}disconnect(){this.targets=[]}};
w.HTMLElement.prototype.animate=function(frames,opts){const fx={node:this,frames,opts,canceled:false,cancel(){this.canceled=true}};effects.push(fx);return fx};
function load(name){name=name.replace(/^\.\//,'');if(mods[name])return mods[name];let s=name==='inner-use-case-controls'?controller:fs.readFileSync(path.join(W,'src/astro/runtime',name+'.ts'),'utf8');if(name==='inner'){assert.ok(s.includes(oldLine));s="import {installUseCase} from './inner-use-case-controls';\n"+s.replace(oldLine,newLine)}
const ex=mods[name]={};w.Function('require','exports',ts.transpileModule(s,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(load,ex);return ex;}
const q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)],ss=q('.use-case-stage'), detail=()=>q('.use-case-detail'), rings=()=>qa('.use-case-orbit i'),start=detail(),startR=rings(), buttons=qa('.use-case-options button'),head=q('h2'),groups=qa('h2 .animated-words'),uses=JSON.parse(ss.dataset.innerUses);
assert.equal(start.style.transform,'none');assert.equal(startR.length,3);assert.equal(groups.length,2);
const records=new w.MutationObserver(()=>{});records.observe(ss,{childList:true}); const before=buttons[1];if(first!=='pointer')before.focus();
function key(b,t,k){assert.ok(b.dispatchEvent(new w.KeyboardEvent(t,{key:k,bubbles:true,cancelable:true})));}
function mouse(b,t,detail=1){return b.dispatchEvent(new w.MouseEvent(t,{bubbles:true,cancelable:true,button:0,detail}));}
if(first==='pointer'){for(const t of ['pointerover','pointerdown','mousedown'])mouse(before,t);before.focus();for(const t of ['pointerup','mouseup'])mouse(before,t);assert.equal(mouse(before.querySelector('span'),'click'),false);}else{key(before,'keydown',' ');if(first==='space'){key(before,'keyup',' ');assert.equal(mouse(before,'click',0),false);}}
assert.equal(start,detail());const state=load('state');state.initState();load('shell-static').installType(q('#root > [data-motion]'));const install=load('inner').installInner; install();install();
for(const o of obs)o.cb(o.targets.map(target=>({target,isIntersecting:true})));assert.ok(groups.every(g=>g.dataset.rolled==='true'));assert.ok(qa('h2 .roll-glyph').some(g=>parseFloat(g.style.transitionDelay)>0));assert.equal(start,detail());assert.deepEqual(startR,rings());assert.equal(effects.length,0);
const ready=()=>w.dispatchEvent(new w.Event('nt:page-controls-installed'));ready();ready();
if(first==='split-space'){assert.equal(start,detail());assert.equal(d.activeElement,before);key(before,'keyup',' ');assert.ok(mouse(before,'click',0));}
function selected(i,count){assert.equal(detail().querySelector('h3').textContent,uses[i].title);assert.equal(detail().querySelector('p').textContent,uses[i].copy);assert.deepEqual(qa('.use-case-options [aria-pressed="true"]'),[buttons[i]]);assert.equal(records.takeRecords().length,count);assert.equal(head,q('h2'));assert.equal(detail().style.transform,'none');assert.equal(rings().length,3);}
selected(1,1);assert.equal(d.activeElement,before);assert.ok(startR.every(r=>!r.isConnected));assert.equal(effects.length,1);const same=rings();before.click();selected(1,0);assert.deepEqual(same,rings());
const b=buttons[2];b.focus();key(b,'keydown','Enter');mouse(b,'click',0);key(b,'keyup','Enter');selected(2,1);assert.equal(d.activeElement,b);assert.ok(effects[0].canceled);assert.equal(effects[1].opts.duration,450);assert.equal(effects[1].frames[0].transform,'translateY(25px)');
media.matches=true;media.dispatchEvent(new w.Event('change'));assert.ok(effects[1].canceled);assert.equal(q('#root > [data-motion]').dataset.motion,'off');assert.ok(groups.every(g=>g.dataset.rolled==='false'));buttons[0].click();selected(0,1);assert.equal(effects.length,2);
media.matches=false;media.dispatchEvent(new w.Event('change'));buttons[1].click();selected(1,1);state.setMotion(false);assert.ok(effects[2].canceled);buttons[2].click();selected(2,1);assert.equal(effects.length,3);assert.equal(w.localStorage.getItem('nasyrtech-motion'),'off');assert.equal(q('#root > [data-motion]').dataset.motion,'off');
console.log(`${first}: pre-ready switches 0, first choice 1, duplicate/reselect 0, rapid switch 1; three rings retained until choice; headings roll/reset; OS and explicit pause cancel in-flight; copy/focus OK`);dom.window.close();}
run('pointer');run('space');run('split-space');
