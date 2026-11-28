"""Exercise source-level offline contracts separately from the single real-form lead database."""
import argparse,hashlib,json,os,subprocess,uuid
from datetime import datetime,timezone
from pathlib import Path
HERE=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);a=p.parse_args();src=a.source.resolve();uid=str(uuid.uuid4());dest=HERE/'contracts'/uid;dest.mkdir(parents=True,exist_ok=False)
loader=src/'tests/assistant/register-types.mjs';logic=src/'server/booking.ts';assert loader.is_file() and logic.is_file();env={k:v for k,v in os.environ.items() if k.upper() in {'PATH','PATHEXT','SYSTEMROOT','WINDIR','COMSPEC','PROCESSOR_ARCHITECTURE','SYSTEMDRIVE'}};env.update(TEMP=str(dest),TMP=str(dest),TMPDIR=str(dest),NODE_ENV='test',CLOUDFLARE_CF_FETCH_ENABLED='false');ts=datetime.now(timezone.utc).isoformat();s=subprocess.run(['node','--experimental-transform-types','--import',loader.as_uri(),str(HERE/'booking-contracts.mjs'),str(src),uid],cwd=dest,env=env,capture_output=True,text=True,encoding='utf8',timeout=22)
(dest/'stderr.log').write_text(s.stderr,encoding='utf8');
try:r=json.loads(s.stdout)
except ValueError:r={'ok':False,'stdout':s.stdout,'error':'No JSON; see stderr.log'}
r.update(source=str(src),sourceSHA256=hashlib.sha256(logic.read_bytes()).hexdigest(),startedAt=ts,endedAt=datetime.now(timezone.utc).isoformat(),exit=s.returncode);(dest/'result.json').write_text(json.dumps(r,indent=2),encoding='utf8');print(json.dumps({'result':str(dest/'result.json'),'ok':r['ok'],'passed':len(r.get('cases',[])),'calls':r.get('calls'),'error':r.get('error')}));raise SystemExit(0 if r['ok'] and s.returncode==0 else 1)
