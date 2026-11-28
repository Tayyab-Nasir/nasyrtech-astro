"""Idempotent offline cohort summary. Never consults the 18 s visit timings or forensic data as samples."""
import csv, hashlib, json, math
from pathlib import Path
import capture as C
SLOTS=['pilot']+[f'visit-{i:02}' for i in range(1,6)]
def load(p,default=None):return json.loads(p.read_bytes()) if p.is_file() else default
def stats(values):
    a=sorted(values);n=len(a)
    def q(p):
        if not n:return None
        i=(n-1)*p;l=math.floor(i);h=math.ceil(i);return a[l]+(a[h]-a[l])*(i-l)
    lo=q(.25);hi=q(.75);return {'n':n,'minMs':q(0),'q1Ms':lo,'medianMs':q(.5),'q3Ms':hi,'iqrMs':hi-lo if n else None,'maxMs':q(1)}
def slot_data(base,slot):
    attempts=[]; selected=None
    for d in sorted((base/'series'/slot).glob('attempt-*')):
        cap=load(d/'capture.json',{});m=load(d/'metrics.json',{});allraw=all((d/f).is_file() for f in ('raw.json','trace.json.gz','devtoolslog.json.gz'))
        row={'attempt':d.name,'path':d.relative_to(C.H).as_posix(),'captureStatus':cap.get('status','interrupted'),'captureReason':cap.get('reason'),'scoringFailure':load(d/'scoring-failure.json'),'rawPresent':allraw,'tbtMs':m.get('tbtMs'),'ttiMs':m.get('ttiMs'),'fcpMs':m.get('fcpMs'),'metricFailures':m.get('metricFailures'),'hostCPU':m.get('hostCPU'),'quietWitness':m.get('quietWitness'),'networkGuard':m.get('guard')};attempts.append(row)
        if cap.get('status')=='captured' and m and not row['scoringFailure'] and allraw:
            assert selected is None,'multiple accepted attempts for one slot';assert m['cutoffMs']==C.WINDOW and m['chrome']==C.CHROME and not m['hostCPU']['contentionFlag']; assert (m['tbtMs'] is None)==(m['ttiMs'] is None);selected=row
    return {'slot':slot,'state':('observed' if selected['tbtMs'] is not None else 'censored') if selected else ('excluded-or-incomplete' if attempts else 'not-run'),'selected':selected,'attempts':attempts,'tbtMs':selected['tbtMs'] if selected else None}
def build(variant):
    base=C.H/variant; base.mkdir(exist_ok=True); pilot,*rows=[slot_data(base,k) for k in SLOTS];q=stats([r['tbtMs'] for r in rows if r['state']=='observed']);counts={k:sum(r['state']==k for r in rows) for k in ('observed','censored','excluded-or-incomplete','not-run')};assert sum(counts.values())==5
    cpu=[r['selected']['hostCPU']['persistentExternalProcessPercentOfMachine'] for r in rows if r['selected']];last=load(base/'last-invocation.json',{});report={'study':C.P['study'],'variant':variant,'asOfUTC':C.lab.utc(),'targetMs':C.WINDOW,'pilotExcluded':pilot,'plannedNumberedVisits':5,'coverage':counts,'cohortTBT':q,'conditionalOnObserved':q['n'] not in (0,5),'tbtForAllFiveAvailable':q['n']==5,'persistentExternalCPUPercentMinMax':[min(cpu),max(cpu)] if cpu else None,'lastInvocation':last,'visits':rows,'protocol':'../protocol.json','attemptsDoNotIncludePreflightOnlyRejections':True};C.lab.save(base/'summary.json',report)
    def fmt(x):return '—' if x is None else f'{x:,.2f}'
    text=[f'# {C.P["study"]} · {variant} · 45-second home TBT','',f'Observed: **{q["n"]}/5**. {counts["censored"]} clean visits censored; {counts["excluded-or-incomplete"]} incomplete/excluded slots; {counts["not-run"]} never run. Pilot: {pilot["state"]} (excluded by design).','',f'Observed TBT, ms: min **{fmt(q["minMs"])}**, median **{fmt(q["medianMs"])}**, Q1–Q3 **{fmt(q["q1Ms"])}–{fmt(q["q3Ms"])}**, IQR **{fmt(q["iqrMs"])}**. '+('No statistic exists for a sample of zero.' if q['n']==0 else 'Type-7 quartiles; denominator is measurable, clean visits only.'),'','| Slot | State | FCP ms | TTI ms | Actual TBT ms | Persistent external CPU % |','|---|---|---:|---:|---:|---:|']
    for r in [pilot,*rows]:
        s=r['selected'] or {};text.append(f'| {r["slot"]} | {r["state"]} | {fmt(s.get("fcpMs"))} | {fmt(s.get("ttiMs"))} | {fmt(r["tbtMs"])} | {fmt((s.get("hostCPU") or {}).get("persistentExternalProcessPercentOfMachine"))} |')
    text.extend(['',f'Last invocation: {last.get("status","none")} — {last.get("reason","")}.','', 'Cold Chrome profiles; normal intro, motion and loading delay. Build and OS caches are not cleared. The machine is shared: per-attempt build/toolchain CPU in `summary.json`/`raw.json` is a lower-bound boundary estimate; short-lived work can be missed, and timing changes cannot be attributed to a specific build. No 18-second samples, fixed-window proxy, or quarantined records are pooled. See `../README.md` and `../protocol.json`.']);(base/'summary.md').write_text('\n'.join(text)+'\n',encoding='utf8')
    with (base/'samples.csv').open('w',newline='',encoding='utf8') as f:
        w=csv.writer(f);w.writerow(['slot','state','countedInNumberedSummary','attemptPath','fcpMs','ttiMs','tbtMs','externalCPUPercent','censorReasons']);
        for r in [pilot,*rows]:
            s=r['selected'] or {};w.writerow([r['slot'],r['state'],r['slot']!='pilot' and r['state']=='observed',s.get('path'),s.get('fcpMs'),s.get('ttiMs'),r['tbtMs'],(s.get('hostCPU') or {}).get('persistentExternalProcessPercentOfMachine'),json.dumps(s.get('metricFailures') or {})]);
    files=[]
    for p in sorted((base/'series').rglob('*')):
        if p.is_file():
            with p.open('rb') as f: sha=hashlib.file_digest(f,'sha256').hexdigest()
            files.append({'path':p.relative_to(C.H).as_posix(),'bytes':p.stat().st_size,'sha256':sha})
    C.lab.save(base/'raw-manifest.json',{'files':files,'count':len(files)});print(variant,'observed',q['n'],'/ 5;',counts,'median',q['medianMs'],flush=True);return report
