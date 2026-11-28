import difflib,sys,subprocess,json,hashlib,os
from pathlib import Path
D=Path(__file__).resolve().parent; W=Path(r"C:/Users/Asus/NasyrTech/Astro-Migration/motion-integration"); rev="048d12980ee8e27a6464d7ff27761f911294d46f"; A=D/'tests/astro'; out=D/'request-bound-witness.patch'; check=D/'apply-check'; check.mkdir(exist_ok=True); (check/'tests/astro').mkdir(parents=True,exist_ok=True)
files=('worksheet_first_browser.py','native_popup_witness_test.py','native_popup_channel.py'); diff=[]; report=[]
def run(args,cwd):return subprocess.run(args,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1','GIT_OPTIONAL_LOCKS':'0'})
for name in (*files,'review_browser_support.py','worksheet_witness_test.py'):
    rel='tests/astro/'+name; new=(A/name).read_text().splitlines(True); exists=name!=files[-1]
    old=run(['git','show',rev+':'+rel],W).stdout if exists else b''
    if exists: (check/rel).write_bytes(old)
    old=old.decode('utf8').splitlines(True)
    if name not in files:continue
    diff.append('diff --git a/'+rel+' b/'+rel+'\n');
    if not exists:diff.append('new file mode 100644\n')
    diff.extend(difflib.unified_diff(old,new,fromfile='a/'+rel if exists else '/dev/null',tofile='b/'+rel))
    if name==files[1]:
        def why(i):
            if i<12:return 'Import the JSON envelope and real source-route constants.'
            if i<40:return 'Delete URL/offline resource transport; target sampling remains, payload lookup moves to the separate ID-keyed session.'
            if i<82:return 'Model the prearmed target discovery/session, raw document events and ID-only byte store separately from the late Page session.'
            if i<100:return 'Success now requires the request ID. Stale raw bytes cannot be rescued by a good generic response.'
            if i<153:return 'Move timing hooks off deleted offline/URL calls; reject post-seal generic evidence, trap every generic native body read.'
            if i<187:return 'Mutate at the retained post-read count suspension; frame/loader/history assertions and duplicate/unpaired negatives remain.'
            if i<235:return 'Deliver the original adverse callback on the raw request-ID read for native tabs; preserve ordinary-body callbacks separately.'
            if i<246:return 'Unrelated frame cannot supply bytes; assert request-bound witness and hash instead of offline status.'
            if i<281:return 'Keep early and late replacement hooks; after trace closure deliver raw events without mutating frozen trace, and fail on late generic evidence.'
            if i<333:return 'Missing pre-gesture recording may reject before a late hook fires. The actual-mark replacement matrix still requires each hook to fire.'
            return 'Additional raw-channel negative/positive transport controls.'
        for tag,i,j,k,l in difflib.SequenceMatcher(None,old,new,autojunk=False).get_opcodes():
            if tag=='equal':continue
            for n in range(i,j):report.append(f'old {n+1}: {old[n].strip()} | '+why(n+1))
            for n in range(k,l):report.append(f'new {n+1}: {new[n].strip()} | '+why(i+1))
(D/'fixture-line-map.txt').write_text('\n'.join(report)+'\n',encoding='utf8');out.write_bytes(''.join(diff).encode()); digest=hashlib.sha256(out.read_bytes()).hexdigest(); (D/'SHA256.txt').write_text(digest+'  '+out.name+'\n')
for path,args in [(W,['git','apply','--check',str(out)]),(check,['git','apply','--check',str(out)]),(check,['git','apply',str(out)])]:
    r=run(args,path);print(args[:3],r.returncode,r.stdout.decode());assert r.returncode==0
for n in files:assert (check/'tests/astro'/n).read_text()==(A/n).read_text()
for title,args,path in [('green-unit',[sys.executable,'-B','-m','unittest','-v','worksheet_witness_test','native_popup_witness_test'],check/'tests/astro'),('green-independent',[sys.executable,'-B','independent_replay.py'],D)]:
    r=run(args,path);(D/(title+'.json')).write_text(json.dumps({'exit_code':r.returncode,'output':r.stdout.decode()},indent=2));print(title,r.returncode,r.stdout.decode()[-450:]);assert r.returncode==0
print('PATCH_SHA256',digest,'TOTAL_BYTES',sum(f.stat().st_size for f in D.rglob('*') if f.is_file()))
