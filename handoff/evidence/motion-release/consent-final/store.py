"""Parent-only test-service dispatch. No sockets/forwarding. Job, D1 and evidence share one run UUID."""
from policy import *
import sqlite3, subprocess
D=W/'node_modules/wrangler/node_modules'; EXE=D/'@cloudflare/workerd-windows-64/bin/workerd.exe'; EXEH='9735b7c2bd70f8bb9bc82cf48c56b074d3cbfa2bc2eee253bd29fe3903088403'; MOD=D/'miniflare/dist/src/workers'; PINS={'d1/database.worker.js':'df11c40a05b4610fac87eff6b323370d30563883b2223af228f0cf01e27750d0','d1/entry.worker.js':'3cb150d4e828b7174ddf328318773a01938fc71772b60884874e9df29fe6294d','shared/index.worker.js':'310f918f64598cfd22c116c0e613d49db6253c561ccdc00fcde69b8b1b8e12fb','shared/zod.worker.js':'5a9d4cf976995e6d128213b12d7ed7fa41d2df5e9af442afba479df45196af17'}
TABLES=('assistant_bookings','assistant_lead_reviews','assistant_leads','assistant_limits','assistant_notifications','assistant_sessions');ZERO={**dict.fromkeys(TABLES,0),'counts':[]};TAIL=Path('d1/consent-contrast-memory/7cc02b664fe49b121e4cec9df3a35c204d3c22348a86abecf67fe47411c64dad.sqlite')
def engine():
    with checked(EXE).open('rb') as f:need(hashlib.file_digest(f,'sha256').hexdigest()==EXEH,'engine drift')
    return {k:read(MOD/k,v) for k,v in PINS.items()}
def owner(out,rid):need(out==HERE/'runs'/uid(rid),'foreign run owner');return checked(out,True)
def delta(before,after,dates):
    need(before==ZERO and set(after)==set(ZERO) and all(type(after[k]) is int and after[k]==0 for k in TABLES) and len(after['counts'])==1,'unexpected side effect');row=after['counts'][0];need(row.get('day') in dates and row==dict(BODY,day=row['day'],total=1) and type(row['total']) is int,'wrong aggregate/day');return after
def observed(db):
    db.execute('pragma query_only=on');db.execute('pragma trusted_schema=off');db.row_factory=sqlite3.Row;names={r[0] for r in db.execute("select name from sqlite_master where type='table'")};need(names==set(TABLES)|{'site_daily_counts','_cf_METADATA'},'unexpected D1 tables');return {**{k:db.execute('select count(*) from '+k).fetchone()[0] for k in TABLES},'counts':[dict(r) for r in db.execute('select day,page,event,channel,total from site_daily_counts order by day,page,event,channel')]}
class Store:
    def __init__(self,out,rid,manifest):
        self.out=owner(out,rid);self.rid=rid;self.db=out/TAIL;self.seq=0;self.m=manifest;self.seen=[];self.after=ZERO;self.sent=False;self.jobs=[]
        self.inc=out/'modules';self.inc.mkdir();(self.inc/'d1').mkdir();(self.inc/'shared').mkdir();(out/'d1').mkdir();(out/'observations').mkdir();self.server=identity(REVIEW,REV,BUILD)/'server'
        for k,b in engine().items():put(self.inc/k,b)
        put(self.inc/'index.js',read(self.server/'index.js',WORKER));put(self.inc/'worker.capnp',read(C/'worker.capnp',SHARED[C/'worker.capnp']));put(self.inc/'driver.mjs',read(HERE/'driver.mjs'))
        sql=[s.strip() for k,h in sorted(manifest['migrations'].items()) for s in read(self.server/'drizzle'/k,h).decode().split('--> statement-breakpoint') if s.strip()];r=self.invoke('init',{},sql);need(r['after']==ZERO,'non-empty init');self.observe('before-browser')
    def invoke(self,mode,req,sql):
        owner(self.out,self.rid);job=self.out/mode;job.mkdir();put(job/'input.json',enc({'mode':mode,'runId':self.rid,**req}));put(job/'schema.json',enc(sql));env={k:os.environ[k] for k in ('SYSTEMROOT','WINDIR') if k in os.environ};env.update({k:str(job) for k in ('TEMP','TMP','TMPDIR','HOME','USERPROFILE','APPDATA','LOCALAPPDATA')},WRANGLER_SEND_METRICS='false',CLOUDFLARE_CF_FETCH_ENABLED='false',NO_COLOR='1');
        with checked(EXE).open('rb') as ex:need(hashlib.file_digest(ex,'sha256').hexdigest()==EXEH,'workerd drift')
        for k,h in {**PINS,'index.js':WORKER,'worker.capnp':SHARED[C/'worker.capnp'],'driver.mjs':sha(read(HERE/'driver.mjs'))}.items():read(self.inc/k,h)
        completed=subprocess.run([str(EXE),'test','--experimental','-d','dbdisk='+str(checked(self.out/'d1',True)),'-I',str(self.inc),'-I',str(job),str(self.inc/'worker.capnp'),'suite'],cwd=job,env=env,capture_output=True,timeout=12);log=completed.stdout+completed.stderr;need(len(log)<16384,'worker log over cap');put(job/'worker.log',log);rows=[obj(l[10:]) for l in log.splitlines() if l.startswith(b'NT_RESULT ')];need(completed.returncode==0 and b'[ PASS ] suite' in log and b'NT_EGRESS_DENIED' not in log and len(rows)==1 and rows[0]['runId']==self.rid and rows[0]['mode']==mode,'Worker receipt/egress failed');self.jobs.append({'mode':mode,'inputSha256':sha(read(job/'input.json')),'result':rows[0],'logSha256':sha(log)});return rows[0]
    def observe(self,stage):
        owner(self.out,self.rid);checked(self.db);self.seq+=1;need(self.seq<=40,'too many observations');stat0=self.db.stat();need(not os.path.lexists(str(self.db)+'-journal'),'rollback journal; stop');wal=Path(str(self.db)+'-wal');shm=Path(str(self.db)+'-shm');f=self.db;immutable=True;witness={'mainSha256':sha(read(f))}
        if os.path.lexists(shm):checked(shm)
        if os.path.lexists(wal):
            mirror=self.out/'observations'/str(self.seq);mirror.mkdir();f=mirror/'snapshot.sqlite';put(f,read(self.db));wb=read(wal);put(Path(str(f)+'-wal'),wb);witness['walSha256']=sha(wb);immutable=False
        with sqlite3.connect(f.as_uri()+'?mode=ro'+('&immutable=1' if immutable else ''),uri=True) as db:a=observed(db)
        db.close();need(os.path.samestat(stat0,self.db.stat()) and a==self.after,'persisted snapshot mismatch');self.seen.append({'stage':stage,'runId':self.rid,'database':TAIL.as_posix(),**witness,'state':a});return a
    def post(self,url,method,headers,raw):
        need(not self.sent,'dispatch already spent');self.sent=True;self.observe('immediately-before-post');d1=datetime.now(timezone.utc).date().isoformat();r=self.invoke('post',{'url':url,'method':method,'headers':headers,'body':raw.decode('utf8')},[]);d2=datetime.now(timezone.utc).date().isoformat();need(r['status']==204 and r['body']=='' and set(r['headers'])=={'cache-control','referrer-policy','x-robots-tag'},'actual Worker did not return an empty 204');self.after=delta(r['before'],r['after'],{d1,d2});self.observe('immediately-after-post');return r
