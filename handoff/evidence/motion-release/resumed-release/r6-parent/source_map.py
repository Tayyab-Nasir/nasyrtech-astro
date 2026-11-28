"""Read-only provenance preflight. Recompute Git trees in memory; do not transfer an object or make a checkout."""
import datetime, hashlib, json, os, subprocess, sys, uuid
from pathlib import Path
assert sys.flags.isolated and sys.dont_write_bytecode and __debug__ and os.name=='nt' and len(sys.argv)==1
O=Path(__file__).resolve().parent; D=O.parent; P=D.parents[2]; W=P/'motion-integration'; H=D.parent/'handoff-review/resumed-release/clean-handoff'; C=H/'checkout-6725852'
old='6725852be1d5f5a761d16ecd5f57b5129a60dfad'; new='048d12980ee8e27a6464d7ff27761f911294d46f'; target='c4bb170e5b26fe659562d94558415a8369f96b42';oldtree='c66dba337d22f400206a6f6e806382918d185345'
limit={'src/astro/PricingConfigurator.tsx','src/astro/pricing-native.ts','src/pages/[...path].astro','tests/astro/native_popup_witness_test.py','tests/astro/pricing_cold.test.mjs','tests/astro/worksheet_first_browser.py'}; env={k.upper():v for k,v in os.environ.items() if k.upper() in ('SYSTEMDRIVE','SYSTEMROOT','WINDIR','PATH','PATHEXT','COMSPEC','PROGRAMFILES','PROGRAMFILES(X86)')};env.update(GIT_CONFIG_NOSYSTEM='1',GIT_CONFIG_GLOBAL=os.devnull,GIT_NO_REPLACE_OBJECTS='1',GIT_TERMINAL_PROMPT='0',GIT_OPTIONAL_LOCKS='0',GIT_NO_LAZY_FETCH='1');assert Path(env['SYSTEMROOT']).is_dir() and env['SYSTEMDRIVE'].lower()==W.drive.lower() and Path.cwd()==O

def git(r,*args):
    z=subprocess.run(['git','--no-optional-locks','-c','core.fsmonitor=false','-c','gc.auto=0','-C',str(r),*args],env=env,cwd=O,capture_output=True,timeout=20,check=True);assert not z.stderr;return z.stdout

def listing(r,revision):
    data=git(r,'ls-tree','-rz','--full-tree',revision);rows={}
    for line in data.rstrip(b'\0').split(b'\0'):
        head,path=line.split(b'\t',1); mode,kind,oid=head.split();assert kind==b'blob' and mode in (b'100644',b'100755') and len(bytes.fromhex(oid.decode()))==20 and path not in rows;rows[path]=(mode,oid.decode())
    return rows

def obj(typ,b):return hashlib.sha1(typ+b' '+str(len(b)).encode()+b'\0'+b).hexdigest()

def tree(rows):
    # Git orders subtrees as their name plus slash, while serializing the name without that slash.
    root={}
    for name,v in rows.items():
        node=root;parts=name.split(b'/');assert all(k and k not in (b'.',b'..') for k in parts)
        for k in parts[:-1]:node=node.setdefault(k,{})
        assert parts[-1] not in node;node[parts[-1]]=v
    def fold(node):
        records=[]
        for name,val in node.items():
            isdir=isinstance(val,dict);mode,oid=(b'40000',fold(val)) if isdir else val;records.append((name+(b'/' if isdir else b''),mode+b' '+name+b'\0'+bytes.fromhex(oid)))
        return obj(b'tree',b''.join(data for _,data in sorted(records)))
    return fold(root)

def state():
    return {k:dict(head=git(r,'rev-parse','HEAD').decode().strip(),status=git(r,'status','--porcelain=v1','--branch').decode().splitlines(),remotes=git(r,'remote').decode().splitlines()) for k,r in [('independent',C),('integration',W)]}

stamp=lambda:datetime.datetime.now(datetime.timezone.utc).isoformat(); h=lambda b:hashlib.sha256(b).hexdigest(); log={'startedUTC':stamp(),'scope':'Tracked Git-object provenance only; no checkout, build, transfer to clone, or package.', 'verified':False}
try:
    receipt=(H/'source-proof.json').read_bytes();assert h(receipt)=='c46acaf283f7a026f9d2b5534976e4153dcc50b2b525129f7a35dd7759f04ebf';prev=json.loads(receipt);assert prev['sha']==old and prev['tree']==oldtree and prev['gitFsck']=='full strict PASS' and prev['forbiddenTrackedPaths']==[]
    before=state();assert before['independent']=={'head':old,'status':['## HEAD (no branch)'],'remotes':[]} and before['integration']=={'head':new,'status':['## build/motion-parity','?? %SystemDrive%/'],'remotes':[]};assert git(W,'rev-parse',new+'^').decode().strip()==old and git(W,'rev-parse',new+'^{tree}').decode().strip()==target
    base=listing(C,old);dest=listing(W,new);assert tree(base)==oldtree and set(base)==set(dest) and len(base)==prev['trackedFiles'];changed={p for p in base if base[p]!=dest[p]};assert set(p.decode() for p in changed)==limit;assert all(b'%systemdrive%' not in p.lower().split(b'/') for p in dest)
    reconstructed=dict(base);blobs=[];poisoned=None
    for p in sorted(changed):
        mode,oid=dest[p];b=git(W,'cat-file','blob',oid);assert obj(b'blob',b)==oid and mode==base[p][0];reconstructed[p]=(mode,oid);blobs.append({'path':p.decode(),'gitBlob':oid,'sha256':h(b),'bytes':len(b)})
        if poisoned is None:poisoned=(p,(mode,obj(b'blob',b+b'!')))
    assert reconstructed==dest and tree(reconstructed)==target; plus=dict(reconstructed);plus[b'%SystemDrive%/synthetic-control']=(b'100644',obj(b'blob',b'synthetic'));wrong=dict(reconstructed);wrong[poisoned[0]]=poisoned[1]
    assert tree(plus)!=target and len(wrong)==len(dest) and tree(wrong)!=target and state()==before
    lock=b'package-lock.json';assert base[lock]==dest[lock] and dest[lock][1]=='7b6b6b9ea0f935abf4d17b7b2e8ea675a39917e5'
    log.update(verified=True,independentSourceReceiptSha256=h(receipt),baseRevision=old,baseTree=oldtree,candidateRevision=new,reconstructedTree=tree(reconstructed),trackedPaths=len(dest),unchangedPaths=len(dest)-len(changed),changed=blobs,lockBlob=dest[lock][1],extraPathControlRejected=True,substitutedBlobSameCountRejected=True,oldCheckoutAndDirtyIntegrationUnchanged=True,eitherCheckoutAtNewRevisionAndClean=False,sourceWorktreeBytesUsed=False)
except Exception as exc:log['error']=repr(exc)[:600]
log['endedUTC']=stamp();out=O/('source-map-'+str(uuid.uuid4())+'.json');
with out.open('x',encoding='utf8') as f:json.dump(log,f,indent=2);f.write('\n')
print(out);print(json.dumps(log));sys.exit(0 if log['verified'] else 2)
