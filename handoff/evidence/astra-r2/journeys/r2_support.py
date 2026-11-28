"""Windows lab serialization and read-only, post-shutdown D1 readback."""
from contextlib import contextmanager
from datetime import datetime,timezone
from http.client import HTTPConnection
from pathlib import Path
from queue import Queue,Empty
from threading import Thread
from urllib.parse import urlsplit
import hashlib,json,msvcrt,os,sqlite3,subprocess,time

def stamp():return datetime.now(timezone.utc).isoformat(timespec='milliseconds')

def static_health(base):
    u=urlsplit(base);assert u.scheme=='http' and u.hostname=='127.0.0.1' and u.port in [4870,4871];c=HTTPConnection(u.hostname,u.port,timeout=5)
    try:
        c.request('GET','/',headers={'Accept-Encoding':'identity'});r=c.getresponse();b=r.read();assert r.status==200 and b'<html' in b.lower(),(r.status,len(b));return {'status':r.status,'contentType':r.getheader('Content-Type'),'bodyBytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
    finally:c.close()

def git_snapshot(src):
    def run(*a):return subprocess.run(['git','-C',str(src),*a],capture_output=True,text=True,encoding='utf8',timeout=12).stdout.strip()
    return {'commit':run('rev-parse','HEAD'),'status':run('status','--porcelain','--untracked-files=no')}

def line(proc,timeout):
    q=Queue(1);Thread(target=lambda:q.put(proc.stdout.readline()),daemon=True).start()
    try:s=q.get(timeout=timeout)
    except Empty:raise TimeoutError('Bounded wait for isolated Worker exceeded')
    if not s:raise RuntimeError('Worker closed its output; see gateway.stderr.log')
    return json.loads(s)

@contextmanager
def browser_lock(lock,report,timeout):
    # Do not truncate/rename/unlink the shared inode. Windows permits locking past EOF.
    fd=os.open(str(lock),os.O_CREAT|os.O_RDWR|os.O_BINARY,0o600);start=time.monotonic();held=False
    info=report['browserLock']={'file':str(lock),'offset':0,'length':1,'waitStarted':stamp(),'maxWaitSeconds':timeout};print('Waiting for exclusive browser-lab.lock',flush=True)
    try:
        while True:
            os.lseek(fd,0,os.SEEK_SET)
            try:msvcrt.locking(fd,msvcrt.LK_NBLCK,1);held=True;break
            except OSError as e:
                if getattr(e,'winerror',None) not in (None,32,33,36,158) and e.errno not in (11,13,36):raise
                if time.monotonic()-start>=timeout:raise TimeoutError('Browser lab lock still held; no browser launched')
                time.sleep(.6)
        if os.fstat(fd).st_size==0:os.lseek(fd,0,os.SEEK_SET);os.write(fd,b'\0')
        info.update(acquired=stamp(),waitSeconds=round(time.monotonic()-start,3));print('Browser lock acquired',flush=True);yield
    finally:
        if held:os.lseek(fd,0,os.SEEK_SET);msvcrt.locking(fd,msvcrt.LK_UNLCK,1);info['released']=stamp()
        os.close(fd)

def persist_check(run,key,email):
    files=list((run/'d1').rglob('*.sqlite'));matching=[]
    for f in files:
        with sqlite3.connect(f.resolve().as_uri()+'?mode=ro',uri=True) as db:
            if db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='assistant_leads'").fetchone():
                db.row_factory=sqlite3.Row;sql='SELECT id,email,offering,plan,brief,status,calendar_consent,email_consent,idempotency_key,consent_version FROM assistant_leads WHERE idempotency_key = ? AND email = ?';rows=[dict(x) for x in db.execute(sql,(key,email))];totals={t:db.execute('SELECT COUNT(*) FROM '+t).fetchone()[0] for t in ['assistant_leads','assistant_bookings','assistant_notifications']};matching.append({'file':str(f.relative_to(run)),'mode':'read-only','idempotencyKey':key,'scopeSQL':sql,'rows':rows,'totals':totals})
    assert len(matching)==1,('expected one owned lead database',len(matching));return matching[0]

def proof(report,h,tests):
    db=report.get('database',{});disk=report.get('persistedD1',{});rows=db.get('rows') or [];zero={'assistant_leads':0,'assistant_bookings':0,'assistant_notifications':0};positive='conversion' in tests;want={**zero,'assistant_leads':int(positive)}
    d={'emptyAtStartup':db.get('initial')==zero,'onePostIfSelected':db.get('leadAttempts')==int(positive),'freshDatabaseTotals':db.get('totals')==disk.get('totals')==want,'readbackAgrees':rows==disk.get('rows') and len(rows)==int(positive)}
    if positive:
        r=rows[0] if len(rows)==1 else {};s=db.get('submitted') or {};e=h.expected if h else {};key=getattr(h,'key',None)
        d.update(scopedBeforeZero=db.get('beforeKey')==[],scopedAfterOne=db.get('scopedRowCount')==1,submissionKeyBound=bool(key and key==db.get('idempotencyKey')==disk.get('idempotencyKey')==r.get('idempotency_key')==s.get('idempotencyKey')),receiptMatches=bool(h and h.receipt=='NT-'+r.get('id','invalid')),syntheticMatches=bool(h and h.email==r.get('email')==s.get('email') and h.uid in r.get('brief','')),serviceFamily=bool(e.get('family') and 'Services: '+e['family'] in r.get('brief','').splitlines() and e.get('serviceSlug')=='websites-ecommerce'),offering=e.get('offering')==s.get('offering')==r.get('offering')=='website-design',tier=e.get('plan')==s.get('plan')==r.get('plan')=='Complete',market='Project market: Toronto, Canada' in r.get('brief','').splitlines(),consent=bool(r.get('consent_version') and r.get('email_consent')==r.get('calendar_consent')==0 and s.get('consent') is True and r.get('status')=='received'))
    return d
