"""Read the public canonical URLs and compare their documents with the sealed Sites build."""
import argparse,hashlib,json,re,subprocess,sys,tempfile,time
from pathlib import Path

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'handoff/evidence/astra-r2/parity'))
from parity import extract
ORIGIN='https://www.nasyrtech.com'
AGENT='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36'

def check(reference,output):
    rows=[];paths=(ROOT/'tests/astro/publication-2026-11-28.txt').read_text().splitlines()
    with tempfile.TemporaryDirectory() as temp:
        body=Path(temp)/'public.html'
        for path in paths:
            saved=(reference/path.strip('/')/'index.html').read_bytes()
            row={'path':path}
            result=subprocess.run(['curl','--silent','--show-error','--compressed','--location','--proto','=https','--max-redirs','2','--max-time','15',
                                    '--retry','1','--user-agent',AGENT,'--output',str(body),'--write-out','%{http_code}',ORIGIN+path],capture_output=True,text=True)
            row['http']=int(result.stdout or 0)
            if result.returncode==0 and row['http']==200:
                live=body.read_bytes();row['sha256']=hashlib.sha256(live).hexdigest()
                row['identicalBytes']=saved==live
                if live==saved: row['contentMatch']=True
                else:
                    # Some edge responses add a per-request inline script before the
                    # closing body. Check its boundary and every original byte first.
                    ending=b'</body>'
                    tail=saved.rfind(ending)
                    inserted=live[tail:len(live)-(len(saved)-tail)] if tail>=0 else b''
                    if tail>=0 and live.startswith(saved[:tail]) and live.endswith(saved[tail:]) and re.fullmatch(br'\s*<script\b[^>]*>.*?</script>\s*',inserted,re.I|re.S):
                        row.update(contentMatch=True,extraEdgeScriptBytes=len(inserted))
                    else:
                        a,b=[extract(v.decode('utf-8')) for v in (saved,live)]
                        differences=[k for k in a if a[k]!=b[k]]
                        row.update(contentMatch=not differences,comparison='parsed document',differences=differences)
            rows.append(row)
            if len(rows)%25==0 or len(rows)==len(paths):
                print(len(rows),'/',len(paths),'public pages checked',flush=True)
                output.parent.mkdir(parents=True,exist_ok=True)
                output.write_text(json.dumps({'origin':ORIGIN,'pages':rows},indent=2)+'\n',encoding='utf8')
            time.sleep(.08)
    mismatches=[r['path'] for r in rows if not r.get('contentMatch')]
    print(len(rows)-len(mismatches),'matching documents')
    if mismatches: raise RuntimeError('Production documents differ or were unavailable: '+', '.join(mismatches))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('reference',type=Path);p.add_argument('--output',type=Path,required=True)
    args=p.parse_args();check(args.reference,args.output)
