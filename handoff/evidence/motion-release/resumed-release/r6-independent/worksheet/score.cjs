'use strict';
// Retained-data consistency test. Does not import, run or replace the candidate.
const A = require('node:assert/strict'), fs = require('node:fs'), crypto = require('node:crypto');
const D = 'C:/Users/Asus/NasyrTech/Astro-Migration/evidence/motion-release/resumed-release/';
A.ok(process.permission && !process.permission.has('fs.write') && !process.permission.has('child') && !process.permission.has('worker'));
const hash = x => crypto.createHash('sha256').update(x).digest('hex');
const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v);
const read = (p, pin) => {const b=fs.readFileSync(D+p); A.equal(hash(b),pin); return JSON.parse(b);};
const j=read('r6-worksheet/observations.json','402892eb5756b4f4c166c18badc481e5dba6ab49ddcfa57c897e05439311584f');
const old=read('r5-independent/worksheet/observed.json','b60fda7236aedf7706b14c26e82da6dd01ff049d5338780e64c0ea8ed277423f');
const parent=read('r5-parent/review-runs/03f5adf5-10c2-4e15-9151-1e21f23acdf1/receipt.json','4a3259231575bf1ff08f371ab7ab733b9b21270784b06b9db6509e993a6474a5');
const by = new Map(j.schedules.map(r=>[r.case,r])); A.equal(by.size,10); A.equal(j.schedules.length,10);
A.deepEqual(new Set(j.schedules.map(r=>r.transcript)),new Set(Object.keys(j.observableTranscripts)));
for(const [k,v] of Object.entries(j.observableTranscripts)) A.equal(hash(canon(v)),k);
const tape = r => JSON.parse(JSON.stringify(j.observableTranscripts[r.transcript])); // the artifact interns equal streams
const keys=(t,k)=>t.flatMap(([name,val],i)=>name===k?[[i,val]]:[]);
const one=(t,k)=>{const v=keys(t,k); A.equal(v.length,1,k); return v[0];};
const names=['ordinary','same-URL history change before last history read','same-URL history change','during tab detach'];
const [s,b,n,t]=names.map(k=>tape(by.get(k)));
A.equal(s.length,63); A.equal(b.length,57); A.deepEqual(s,n); A.deepEqual(s,t); A.equal(canon(s),canon(n)); A.equal(canon(s),canon(t));
A.deepEqual(s.slice(0,50),b.slice(0,50)); A.notDeepEqual(s[50],b[50]);
const url=s[24][1]; A.deepEqual(s[24],['page.url','http://127.0.0.1:50020/contact/?worksheet=example#project-brief']);
// Only input to this function is a delivered public tape; no scheduling labels, oracle, annotations or rows.
function inspect(x){
  const hist=keys(x,'tab.reply:Page.getNavigationHistory'); A.equal(hist.length,2);
  const samples=hist.map(([i,h])=>{A.deepEqual(Object.keys(h).sort(),['currentIndex','entries']); for(const e of h.entries) A.deepEqual(Object.keys(e).sort(),['id','transitionType','url']); return [i,h.currentIndex,h.entries.map(e=>e.id),h.entries[h.currentIndex].id];});
  const tb=one(x,'tab.detach.begin')[0], ta=one(x,'tab.detach.ack'), nb=one(x,'native.detach.begin')[0];
  const na=keys(x,'native.detach.ack'), er=keys(x,'native.detach.error'); A.equal(na.length+er.length,1); A.equal(ta[1],null); if(na.length) A.equal(na[0][1],null);
  const end=(na[0]||er[0])[0]; A.ok(hist[1][0]<tb && tb<ta[0] && ta[0]<nb && nb<end);
  A.ok(!x.slice(ta[0]+1).some(([k])=>k.startsWith('tab.call:')));
  const child=keys(x,'native.call:Target.sendMessageToTarget').map(([,m])=>JSON.parse(m.message).method);
  A.deepEqual(child,['Network.enable','Network.streamResourceContent']);
  const journal=one(x,'native.journal')[1].map(e=>e.kind); for(const k of ['request','response','wire','finish']) A.equal(journal.filter(v=>v===k).length,1);
  return {samples,tb,ta:ta[0],nb,end,ack:na.length===1};
}
const stable=inspect(s),before=inspect(b);
A.deepEqual(stable,{samples:[[38,0,[2],2],[50,0,[2],2]],tb:53,ta:54,nb:57,end:58,ack:true});
A.deepEqual(before,{samples:[[38,0,[2],2],[50,1,[2,3],3]],tb:51,ta:52,nb:53,end:54,ack:true});
for(const x of [s,b,n,t]){
  const es=keys(x,'tab.reply:Page.getNavigationHistory').flatMap(([,v])=>v.entries); A.ok(es.every(e=>e.url===url && e.transitionType==='link'));
  A.deepEqual(one(x,'trace.detach.ack'),[44,null]); A.deepEqual(one(x,'read.call'),one(s,'read.call')); A.deepEqual(one(x,'read.bytes.hex'),[47,'3c21646f63747970652068746d6c3e0d0a3c703e636166c3a93c2f703e']);
  const [idx,[proof,requested]]=one(x,'read.call'); A.deepEqual([idx,proof.frameId,proof.loaderId,proof.requestId,requested],[46,'main','first','first',url.split('#')[0]]);
  const messages=keys(x,'native.event:Target.receivedMessageFromTarget').map(([,e])=>JSON.parse(e.message));
  const param=k=>{const v=messages.filter(m=>m.method===k); A.equal(v.length,1); return v[0].params;};
  const wire=param('Network.responseReceivedExtraInfo'), data=param('Network.dataReceived'), finish=param('Network.loadingFinished');
  A.deepEqual([wire.requestId,wire.statusCode,data.requestId,data.dataLength,finish.requestId],['first',200,'first',29,'first']); A.equal(Buffer.from(data.data,'base64').toString('hex'),one(x,'read.bytes.hex')[1]);
}
A.deepEqual(s.slice(51).map(e=>e[0]),['tab.call:Page.getFrameTree','tab.reply:Page.getFrameTree','tab.detach.begin','tab.detach.ack','page.main_frame','page.url','native.detach.begin','native.detach.ack','page.main_frame','page.url','worksheet.errors','native.journal']);
A.deepEqual(s[52][1],s[34][1]); A.deepEqual(s[52][1].frameTree.frame,{id:'main',loaderId:'first',mimeType:'text/html',url});
const compact=(r,p)=>({state:r.state,rowSha:r.sha256,diagnosticSha:r.diagnostic.bodySha256,firstResponseVerified:r.firstResponseVerified,accepted:p,sourceVerified:r.sourceVerified,noteEditObserved:r.noteEditObserved});
function refuses(r,p){A.equal(r.state,'UNVERIFIED'); A.equal(r.sha256,null); A.equal(r.diagnostic.bodySha256,null); A.equal(r.firstResponseVerified,false); A.equal(r.gestureRunnerOK,false); A.equal(p,false);}
for(const r of by.values()){
  const x=tape(r), f=inspect(x), d=r.negativeRow.diagnostic, o=r.frozenR5Row, gates=one(x,'worksheet.independent-inputs')[1];
  const conflict=f.samples[0][3]!==f.samples[1][3] || f.samples[1][2].length!==1, reason=conflict?'history_identity_conflict':'history_interval_uncovered';
  A.equal(r.cut.reason,reason); A.ok(d.reasons.includes(reason)); A.equal(r.cut.endIndex,f.end); A.equal(r.cut.nativeAckIndex,f.ack?f.end:null); A.equal(r.cut.tabAckIndex,f.ta); A.equal(r.cut.lastHistoryIndex,f.samples[1][0]);
  refuses(r.negativeRow,r.negativeParent); A.equal(hash(canon(o)),r.frozenR5RowSHA256);
  for(const row of [r.negativeRow,o]){A.deepEqual([row.sourceVerified,row.noteEditObserved],gates); A.equal(row.diagnostic.observationClosed,f.ack); A.equal(row.diagnostic.readAttempts,1); A.equal(row.diagnostic.counts.wire,1); A.equal(row.diagnostic.counts.finish,1);}
  for(const why of o.diagnostic.reasons.filter(z=>z!=='package_bytes_differ')) A.ok(d.reasons.includes(why));
}
const historic=[[],[]]; A.equal(old.rows.length,7); for(const v of old.rows){const r=by.get(v.case); A.deepEqual(r.oldOracle,v.expected); A.equal(r.frozenR5RowSHA256,v.serializedRowSHA256); A.deepEqual(compact(r.frozenR5Row,r.frozenR5Parent),v.observed); for(const [i,[row,p]] of [[r.frozenR5Row,r.frozenR5Parent],[r.negativeRow,r.negativeParent]].entries()) if(canon(compact(row,p))!==canon(v.expected)) historic[i].push(v.case);}
A.deepEqual(historic,[[names[2]],['source absent; note retained','source verified; note absent']]);
for(const [k,why] of [['short body; detach error','detach_failed'],['late main-frame pair','late_navigation_conflict'],['late worksheet error','worksheet_errors']]) A.ok(by.get(k).negativeRow.diagnostic.reasons.includes(why));
for(const [k,vals] of [['source absent; note retained',[false,true]],['source verified; note absent',[true,false]]]) {const r=by.get(k); A.deepEqual([r.negativeRow.sourceVerified,r.negativeRow.noteEditObserved],vals); A.deepEqual([r.frozenR5Parent,r.negativeParent],[false,false]);}
const short=by.get('identified shorter bytes'); A.equal(short.frozenR5Row.state,'MISMATCH'); A.equal(short.frozenR5Parent,false); A.equal(one(tape(short),'read.bytes.hex')[1].length/2,27);
A.deepEqual(compact(by.get(names[2]).frozenR5Row,by.get(names[2]).frozenR5Parent),parent.worksheet.duringDetach);
A.deepEqual(compact(by.get(names[1]).frozenR5Row,by.get(names[1]).frozenR5Parent),parent.worksheet.beforeLastRead);
for(const k of [names[0],names[2],names[3]]){const r=by.get(k); A.equal(r.frozenR5RowSHA256,parent.worksheet.wronglyAcceptedRow); A.equal(r.frozenR5Parent,true); A.deepEqual(r.negativeRow,by.get(names[0]).negativeRow);}
A.equal(parent.runs.worksheet.stdoutSha256,hash(fs.readFileSync(D+'r5-independent/worksheet/observed.json'))); A.equal(parent.runs.worksheet.exit,1); A.equal(parent.runs.worksheet.archivedBytesEqual,true); A.equal(j.physicalAllowance,false); A.equal(j.collectorQualified,false);
// External test oracle ONLY, after the tape/row checks. Nothing here supplies identity to an observer.
for(const [i,k] of names.entries()){const z=by.get(k); A.deepEqual(z.externalScorer,{currentId:i?3:2,ids:i?[2,3]:[2],injectedAt:i?[[null,'before-history','native-detach','tab-detach'][i]]:[],sameURL:true});}
for(const z of by.values()) A.deepEqual(z.atAwait,{provisionalDigest:false,readAttempts:1,sealed:false,tabAlreadyDetached:true});
// Non-vacuity tests of this reviewer; edits are in RAM only, never evidence of browser behavior.
const base=by.get(names[0]).negativeRow;
for(const edit of [r=>{r.sha256='x';},r=>{r.diagnostic.bodySha256='x';},r=>{r.firstResponseVerified=true;}]) {const copy=JSON.parse(JSON.stringify(base));edit(copy);A.throws(()=>refuses(copy,false),A.AssertionError);}
A.throws(()=>refuses(base,true),A.AssertionError); const changed=tape(by.get(names[2]));changed[58][1]={entryId:3};A.throws(()=>inspect(changed),A.AssertionError);
console.log(JSON.stringify({result:'PASS: negative certificate only',runtime:process.version,uniqueTranscripts:Object.keys(j.observableTranscripts).length,records:[s.length,b.length,n.length,t.length],equivalentStreamSHA256:hash(canon(s)),beforeStreamSHA256:hash(canon(b)),stable,before,readBytes:one(s,'read.bytes.hex')[1].length/2,oldPinsMatched:old.rows.length,frozenR5OriginalMatches:old.rows.length-historic[0].length,R6OriginalMatches:old.rows.length-historic[1].length,originalTotal:old.rows.length,serializedRefusals:by.size,representativeRefusal:compact(base,by.get(names[0]).negativeParent),reviewerMutationChecks:5}));
