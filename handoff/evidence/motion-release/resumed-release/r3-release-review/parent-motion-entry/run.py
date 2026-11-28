"""Four local, locked, read-only visual visits; no release or speed metrics."""
import argparse,json,shutil,sys,time,uuid
from pathlib import Path
sys.dont_write_bytecode=True
H=Path(__file__).resolve().parent
sys.path.insert(0,str(H.parents[2]/'side-by-side'))
import replay as R,repair_pin as P
from entry_score import assess
G=R.G; NEED=G.need; ROUTE='/services/workflow-automation/'; LIMIT=1342177280+112*1048576
JS=(H/'observe-entry.js').read_text(encoding='utf8')

def admission():
    NEED(__debug__ and sys.dont_write_bytecode and shutil.disk_usage(H).free>LIMIT,'headroom/flags');s=P.CORRECTED
    NEED(s.name=='repair-048d129' and s.rev=='048d12980ee8e27a6464d7ff27761f911294d46f' and s.build=='459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3' and s.port==52987 and R.A.ROUTES['workflow']==ROUTE,'pins');a=argparse.Namespace(target='scratch',qualification=s.name,source=P.SOURCE,revision=s.rev,port=s.port,package=s.pkg,build_id=s.build,lock_wait=20,budget_seconds=115);o=argparse.Namespace(target='reference',port=None,source=None,revision=None,package=None,build_id=None,lock_wait=20)
    G.tools(); pin=R.qualification(a); targets={'reference':G.Target(o),'scratch':G.Target(a)};R.mounted(pin,targets['scratch']);seal=R.original_seal(targets['reference']);return a,o,pin,targets,seal

def main():
    a,o,pin,ts,seal=admission();out=H/'runs'/str(uuid.uuid4());out.mkdir(parents=True,exist_ok=False);print('OUTPUT',out,flush=True);end=time.monotonic()+115
    report={'scope':'One scripted scroll per fresh visitor at 390x844@2 touch, CSS/DOM timing; not phone touch input, a raster comparison, benchmark or UI approval. No app changes.','pin':pin,'referenceSeal':seal,'start':{k:v.check_start for k,v in ts.items()},'guards':{},'visits':{},'uiApproval':None,'guardVerified':False}; samples={}
    def save():
        temp=out/'receipt.writing';temp.write_text(json.dumps(report,indent=1,allow_nan=False,ensure_ascii=True)+'\n',encoding='utf8');temp.replace(out/'receipt.json')
    try:
        for i,k in [(1,'reference'),(1,'scratch'),(2,'scratch'),(2,'reference')]:
            NEED(time.monotonic()<end and shutil.disk_usage(H).free>LIMIT,'clock/headroom floor'); t=ts[k];now=t.verify();NEED(all(now[n]==t.check_start[n] for n in ('identity','listener','matchedBytesSHA256')),'mount drift');
            if k=='scratch':P.check_mount(pin,now)
            key=f'{i}-{k}';dest=out/key;dest.mkdir();guard=report['guards'].setdefault(k,{}); item=report['visits'][key]={}
            with G.browser(t,t.base,guard,dest,20) as browser:
                v=R.PairedVisit(t,browser,dest,guard);v.item=item
                try:
                    p=v.go(ROUTE,w=390,h=844,dpr=2,mobile=True);p.wait_for_function("document.fonts.status==='loaded' && document.querySelector('[data-motion]')?.dataset.motion==='on' && document.querySelector('.use-case-options button[aria-pressed=true] span')?.textContent.trim()==='Customer support'",timeout=4000);item['entry']=p.evaluate(JS);samples[key]=item['entry']
                except Exception as exc:item['error']=str(exc)[:500];samples[key]={'error':item['error']}
                finally:v.restore()
            NEED(R.guard_complete(guard,i) and not guard.get('privateAPIRequests') and not guard.get('blockedExtraDocuments') and not guard.get('blockedWebSockets') and item.get('documents')==[{'path':ROUTE,'status':200,'sha256':G.dh(t.disk(ROUTE))}],'document/lock/egress/identity');NEED(not item.get('pageErrors') and all('ERR_BLOCKED_BY_CLIENT' in x for x in item.get('consoleErrors',[])),'unexpected page/console error');print('VISIT',key,samples[key].get('cue'),len(samples[key].get('changes',[])),item.get('error',''),flush=True);save()
        a2,o2,p2,t2,s2=admission();NEED(p2==pin and s2==seal,'end provenance drift');report['end']={k:v.check_start for k,v in t2.items()};NEED(all(report['start'][k][n]==report['end'][k][n] for k in ts for n in ('identity','listener','matchedBytesSHA256')),'end mount drift');report['guardVerified']=True;report['comparison']=assess(samples);rc={'no-candidate-only-restart-observed':0,'repeatable-candidate-only-ring-restart':1}.get(report['comparison']['outcome'],2)
    except Exception as exc:report['fatal']=str(exc)[:600];rc=3
    report['exit']=rc;save();print('RESULT',report.get('comparison',{}).get('outcome'),report.get('comparison',{}).get('issues'),report.get('fatal',''),out/'receipt.json',flush=True);return rc
if __name__=='__main__':raise SystemExit(main())
