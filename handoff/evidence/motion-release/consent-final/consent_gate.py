"""Preflight is read-only. Run requires an independent authenticated decision digest, never generated here."""
import os,sys
from pathlib import Path
if not (sys.flags.isolated and sys.dont_write_bytecode and __debug__):raise SystemExit('Use python -I -B, without -O')
sys.path.insert(0,str(Path(__file__).absolute().parent))
from policy import *
import argparse,time,ctypes
from store import engine
MH='2f7de42a5cf1c07076a7f129327b419a344366b6889cc4411dfa14645cbaa04e'
def prepare():
    m,f=current();need(obj(read(HERE/'manifest.json',MH))==m,'reviewed manifest mismatch');engine();return m,f
def consume(rid):
    folder=HERE/'runs';checked(HERE,True);folder.mkdir(exist_ok=True);checked(folder,True);out=folder/uid(rid);out.mkdir(exist_ok=False);checked(out,True);return out
def main():
    ap=argparse.ArgumentParser();cmd=ap.add_subparsers(dest='mode',required=True);cmd.add_parser('preflight');run=cmd.add_parser('run');run.add_argument('--decision-sha256',required=True);a=ap.parse_args();m,f=prepare();prot=protocol();public={'reviewId':REVIEW,'revision':REV,'buildId':BUILD,'manifestSha256':MH,'protocolSha256':prot,'fixtures':len(f),'fixtureBytes':m['fixtureBytes'],'parentMountReceiptSha256':MOUNTHASH,'browserResult':None,'storedDelta':None}
    if a.mode=='preflight':print(json.dumps(public,indent=2));return 0
    pin=hexid(a.decision_sha256,64);file=HERE/'decision.json';d=obj(read(file,pin,16384));rid=decision(d,MH,m);user=ctypes.create_unicode_buffer(257);n=ctypes.c_ulong(257);need(ctypes.windll.advapi32.GetUserNameW(user,ctypes.byref(n)) and user.value==d['operator'],'wrong Windows operator');need(rid!=REVIEW,'run UUID must be independent');out=consume(rid);report={**public,'mode':SCOPE,'runId':rid,'decisionSha256':pin,'startedUTC':datetime.now(timezone.utc).isoformat(),'ok':False};print('Consumed once:',str(out),flush=True);start=time.monotonic();expires=datetime.fromisoformat(d['expiresUTC'])
    def check():need(time.monotonic()-start<580 and datetime.now(timezone.utc)<expires,'deadline or approval expired')
    try:
        put(out/'decision.json',read(file,pin));from browser_case import entry
        passed=entry(d,m,f,out,report,check);check();need(passed and protocol()==prot and sha(read(file))==pin,'final identity drift');report['browserResult']=report['frozen'];report['storedDelta']=report['snapshots'][-1]['state'];report['ok']=True
    except Exception as e:report['error']=(type(e).__name__+': '+str(e))[:1800]
    finally:
        report['endedUTC']=datetime.now(timezone.utc).isoformat();raw=enc(report);used=sum(p.stat().st_size for p in out.rglob('*') if p.is_file());
        if used+len(raw)>=CAP:report['ok']=False;report['error']='quota exceeded; incomplete';raw=enc({'ok':False,'runId':rid,'error':report['error']})
        put(out/'result.json',raw);print(out/'result.json','ok:',report['ok'])
    return 0 if report['ok'] else 2
if __name__=='__main__':
    try:raise SystemExit(main())
    except (OSError,ValueError,KeyError,TypeError) as e:print('REFUSED:',e,file=sys.stderr);raise SystemExit(2)
