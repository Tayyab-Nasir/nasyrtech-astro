"""NT-ASTRO-1128/R2: fixed writable evidence enclave, original/candidate read-only."""
import ctypes, os, re, sys
from pathlib import Path
sys.dont_write_bytecode = True
PROJECT = Path('C:/Users/Asus/NasyrTech/Astro-Migration').resolve()
HERE = Path(__file__).resolve().parent
ENCLAVE = PROJECT / 'evidence/astra-r2/parity'
child_ok=(HERE.parent==ENCLAVE/'reruns' and re.fullmatch(r'[a-z0-9][a-z0-9-]{0,39}',HERE.name))
if (HERE!=ENCLAVE and not child_ok) or ENCLAVE!=ENCLAVE.resolve() or (child_ok and (ENCLAVE/'reruns').resolve()!=ENCLAVE/'reruns'):
    raise RuntimeError('Run only in the isolated ASTRA-R2 parity directory')

def guard(path):
    if isinstance(path,int): return
    p=Path(os.fsdecode(path)).resolve()
    if str(p).lower() in {os.devnull.lower(),str(Path(os.devnull).resolve()).lower()}:return
    if p != HERE and HERE not in p.parents: raise PermissionError('Write outside ASTRA-R2 parity denied: '+str(p))
    if p.exists() and p.is_file() and p.stat().st_nlink>1:raise PermissionError('Write through hardlink denied: '+str(p))

def audit(event,args):
    if event=='open' and args[2] & (os.O_WRONLY|os.O_RDWR|os.O_CREAT|os.O_TRUNC|os.O_APPEND):guard(args[0])
    elif event in {'os.mkdir','os.rmdir','os.remove','os.chmod','os.utime','os.truncate'}:guard(args[0])
    elif event=='os.rename':guard(args[0]);guard(args[1])
    elif event in {'os.link','os.symlink'}:raise PermissionError('No links in evidence or fixtures')
    elif event=='socket.connect' and isinstance(args[1],tuple) and (args[1][0]!='127.0.0.1' or args[1][1] not in {4870,4871}):raise PermissionError('Network outside approved loopback endpoints denied')
sys.addaudithook(audit)
if os.name=='nt':
    k=ctypes.windll.kernel32
    # BELOW_NORMAL_PRIORITY_CLASS, per audit process and inherited by its child, not by the lab.
    k.SetPriorityClass(k.GetCurrentProcess(),0x4000)
