"""Generate a portable LF patch from a pinned Git blob; no Git index, tree or refs are written."""
import difflib,hashlib,sys
from repro import E,PATH,blob
base=blob(PATH).decode(); old=' assert(/<link rel="stylesheet" href="\\/assets\\/InnerPages-/.test(page),`${slug}: media layout must be styled before hydration`);'; assert base.count(old)==1
before='import { runnerImport } from "vite";'; assert base.count(before)==1
new=base.replace(before,before+'\nimport { checkInitialCaseCss } from "./check-initial-case-css.mjs";').replace(old," await checkInitialCaseCss(slug, page, path=>readFile('dist/client'+path,'utf8'));")
helper='scripts/check-initial-case-css.mjs'; src=(E/'check-initial-case-css.mjs').read_text(encoding='utf8')
def digest(s):
 b=s.encode();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def diff(a,b,p):return ''.join(difflib.unified_diff(a.splitlines(keepends=True),b.splitlines(keepends=True),'a/'+p if a else '/dev/null','b/'+p))
patch=f'diff --git a/{PATH} b/{PATH}\nindex {digest(base)}..{digest(new)} 100644\n'+diff(base,new,PATH)+f'diff --git a/{helper} b/{helper}\nnew file mode 100644\nindex '+('0'*40)+'..'+digest(src)+'\n'+diff('',src,helper)
sys.stdout.buffer.write(patch.encode())
