"""One optional forensic recording of the named :4870 origin. NEVER an original/candidate study slot.
The approved Worker has drifted. Preserve the actual browser trace/log from the named URL separately,
without altering the source, listener or acceptance checks. No result from here enters either cohort.
"""
import os, sys, threading, time
from pathlib import Path
sys.dont_write_bytecode=True
import capture as C
from probe_original import inspect

def main():
    out=C.H/'identity/unmatched-origin-probe';out.mkdir(parents=True,exist_ok=False);C.check_pins(); before=inspect(cpu=False);C.lab.save(out/'identity-before.json',before)
    assert not before['approvedFrozenOriginal'] and before['wireHomeSha256']==before['diskHomeSha256'] and before['localWrangler'] and before['listenerImage'].lower()=='workerd.exe' and before['observedHEAD']==C.lab.COMMIT,'probe applies only to the already identified differing original listener';t=C.H/'.runtime/quarantine'; t.mkdir(parents=True,exist_ok=True);os.environ.update({k:str(t) for k in ('TMP','TEMP','TMPDIR')});os.environ['PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD']='1';os.environ['LAB_LOCK_WAIT_S']='20';C.lab.WINDOW_MS=C.WINDOW;C.lab.cpu_delta=C.enriched_delta
    result={'use':'excluded: real local Worker URL, incorrect public package digest; this is not an original TBT visit and cannot enter the study','target':before['origin'],'targetMs':C.WINDOW,'startedUTC':C.lab.utc()};C.lab.save(out/'exclusion.json',result)
    with C.sync_playwright() as pw:
        for j in range(1,5):
            with C.isolation.browser_slot(out/'admission',j):
                a=C.isolation.cpu_snapshot();time.sleep(3);s=C.enriched_delta(a,C.isolation.cpu_snapshot());C.lab.save(out/f'admission/probe-{j}.json',s)
                if not s['contentionFlag']:
                    C.lab.perf_run(pw,before['origin'],'home','/',out,0);raw=C.json.loads((out/'raw.json').read_bytes());raw.update(batch='QA-LONG-HOME / IDENTITY FORENSICS ONLY',mode='quarantined-unmatched-origin',slot=None,notAStudyObservation=True,excludeReason=result['use']);C.lab.save(out/'raw.json',raw);break
            if j<4:time.sleep(10)
        else:print('No forensic visit due to high CPU');return 3
    after=inspect(cpu=False);C.lab.save(out/'identity-after.json',after);print('QUARANTINED ONLY',before['wireHomeSha256'],after['wireHomeSha256']);return 0
if __name__=='__main__':
    timer=threading.Timer(165,C.hard_end);timer.daemon=True;timer.start();sys.exit(main())
