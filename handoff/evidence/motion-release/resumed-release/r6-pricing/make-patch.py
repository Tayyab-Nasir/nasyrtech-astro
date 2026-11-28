"""Generate only the incremental LF Git patch, against the frozen R5 file, entirely inside this directory."""
from pathlib import Path
import tempfile, subprocess, hashlib, os
O=Path(__file__).resolve().parent;assert Path.cwd()==O;f='src/astro/pricing-first.ts';old=(O.parent/'r5-pricing/final/mini'/f).read_bytes();assert hashlib.sha256(old).hexdigest()=='b567b2841f9601a3c38a01c4cbd0cad4dbed658c57faf68a2d3aeeaccdc5e723' and b'\r' not in old
s=old.decode();
def change(a,b):
 global s
 assert s.count(a)==1;s=s.replace(a,b)
change('function offer(slug:string){','''// First Compare can replace its whole section. Match the captured owner, never the action alone.
function replacementFocus(section:Element,owner:Element|null){
 if(!owner || !section.contains(owner))return;
 const link=owner.matches('a[href]'),key=link?'href':'id',value=owner.getAttribute(key);
 const selector=link&&value?'a[href]':owner.id?'[id]':owner.matches('.pricing-compare-toggle')?'.pricing-compare-toggle':'';
 if(!selector)return;
 const locate=(scope:Element)=>{
   const matches=[...scope.querySelectorAll<HTMLElement>(selector)].filter(el=>el.tagName===owner.tagName && el.getAttribute(key)===value);
   return matches.length===1?matches[0]:undefined;
 };
 if(locate(section)===owner)return locate;
}
function offer(slug:string,restoreId=true){''')
change('if(focus && !focused?.isConnected)', 'if(restoreId && focus && !focused?.isConnected)')
change("const slug=entry.dataset.pricingSeed||groups()[0].offers[0],wasFocused=document.activeElement===button;\n   if(!complete&&!adopted)offer(slug);", """const slug=entry.dataset.pricingSeed||groups()[0].offers[0],owner=document.activeElement;
   let locate:ReturnType<typeof replacementFocus>;
   if(!complete&&!adopted){
     if(button.closest('#pricing-plan-panel')?.getAttribute('aria-labelledby')==='pricing-service-'+slug)locate=replacementFocus(button.closest('#packages')!,owner);
     offer(slug,false);
   }""")
change("// A first input can replace the still-parsing section, including this button.\n   if(wasFocused && !button.isConnected)entry.querySelector<HTMLButtonElement>('.pricing-compare-toggle')?.focus({preventScroll:true});", "// Restore only after the rows/ARIA are current, and only if removal left no other owner.\n   if(locate && owner && !owner.isConnected && document.activeElement===document.body)locate(entry.querySelector('#packages')!)?.focus({preventScroll:true});")
with tempfile.TemporaryDirectory(dir=O,prefix='diff-') as d:
 t=Path(d);(t/'old').write_bytes(old);(t/'new').write_bytes(s.encode());args=['git','--no-optional-locks','-c','core.autocrlf=false','diff','--no-index','--no-ext-diff','--no-textconv','--full-index','--','old','new'];z=subprocess.run(args,cwd=t,capture_output=True,timeout=5);assert z.returncode==1 and not z.stderr
 diff=z.stdout;assert diff.startswith(b'diff --git a/old b/new\nindex ') and b'\r' not in diff
 for a,b in [('a/old','a/'+f),('b/new','b/'+f)]:assert diff.count(a.encode())==2;diff=diff.replace(a.encode(),b.encode())
 target=O/'pricing.patch';assert not target.exists();target.write_bytes(diff);print('patch',len(diff),hashlib.sha256(diff).hexdigest(),'source',len(old),len(s.encode()),hashlib.sha256(s.encode()).hexdigest())
