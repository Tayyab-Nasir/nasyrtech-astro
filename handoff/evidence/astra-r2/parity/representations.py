"""Public prerender text models. Never fetch JSON-LD contexts or execute page code."""
import json, re
from collections import Counter
BLOCK=set('address article aside blockquote br button caption dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr label legend li main nav ol option p pre section select summary table tbody td textarea th thead tr ul'.split())
SKIP={'script','style','template','noscript','head'}
SR={'sr-only','visually-hidden','screen-reader-only'}
WS=re.compile('[\\t\\r\\n\\f ]+')
def norm(s):return WS.sub(' ',s).strip(' \t\n\r\f')
def classes(n):return set(n.a.get('class','').split())
def serial(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'))
def raw(n):return ''.join(c if isinstance(c,str) else raw(c) for c in n.children) if n.tag not in SKIP else ''
def nodes(n):return [c for c in n.children if not isinstance(c,str)]
def ld_semantics(blocks):
    # This build uses schema.org compact JSON-LD. Treat independent graphs/blocks and unordered RDF value sets alike; preserve @list, context order and literal JSON values. No remote-context expansion/equivalence claims.
    def canon(x,key=None):
        if isinstance(x,dict):
            if x.get('@type')=='@json':return {k:(v if k=='@value' else canon(v,k)) for k,v in x.items()}
            return {k:canon(v,k) for k,v in x.items()}
        if isinstance(x,list):
            vals=[canon(v) for v in x];return vals if key in ('@list','@context') else sorted(vals,key=serial)
        return x
    roots=[]
    for block in blocks:roots.extend(block if isinstance(block,list) else [block])
    return sorted([canon(obj) for obj in roots],key=serial)

def enrich(root,record):
    body=next((n for h in nodes(root) if h.tag=='html' for n in nodes(h) if n.tag=='body'),None)
    if body is None:raise ValueError('No public body element')
    verbatim=[];animations=[];credits=[];heads=[]
    def anim(n):
        sr=[c for c in nodes(n) if classes(c)&SR];deco=[c for c in nodes(n) if c.a.get('aria-hidden')=='true']
        if not sr and not deco:return
        sizes=[]
        def rows(x):
            if isinstance(x,str):return (x,x)
            children=nodes(x)
            if 'roll-glyph' in classes(x):
                sizes.append(len(children));return (raw(children[0]) if children else '',raw(children[1]) if len(children)>1 else '')
            a=[];b=[]
            for sub in x.children:
                l,r=rows(sub);a.append(l);b.append(r)
            return ''.join(a),''.join(b)
        pairs=[rows(c) for c in deco]
        animations.append({'sr':'|'.join(raw(c) for c in sr),'first_row':''.join(p[0] for p in pairs),'second_row':''.join(p[1] for p in pairs),'sr_nodes':len(sr),'decorative_aria_hidden_wrappers':len(deco),'glyph_row_counts':dict(sorted(Counter(str(z) for z in sizes).items()))})
    def v(n,suppress=False,svg=False):
        if n.tag in SKIP:return ''
        cls=classes(n);tag=n.tag;attr=n.a
        if 'word-group' in cls:anim(n)
        if cls&{'case-meta','case-disclosure','footer-legal'}:
            credits.append({'kind':sorted(cls&{'case-meta','case-disclosure','footer-legal'})[0],'parts':[raw(c) for c in nodes(n)] or [raw(n)],'links':[{'href':c.a['href'],'text':raw(c)} for c in nodes(n) if c.tag=='a' and 'href' in c.a]})
        if tag=='a' and ('skiper' in attr.get('href','').lower() or 'license' in attr.get('rel','').lower()):credits.append({'kind':'attribution-link','href':attr.get('href'),'text':raw(n)})
        hidden=suppress or 'hidden' in attr or bool(cls&SR) or 'typewriter-measure' in cls or bool(re.search(r'(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)(?:\s*!important)?\s*(?:;|$)',attr.get('style',''),re.I))
        in_svg=svg or tag=='svg';current_svg=in_svg and tag not in ('text','tspan'); visual=[];prior=False;ix=0
        for c in n.children:
            if isinstance(c,str):
                verbatim.append(c)
                if not hidden and not current_svg:visual.append(c)
                if c:prior=False
                continue
            # Two painted rows share a clipped roll window; only row one forms the initial visible string. Both rows are frozen independently above.
            val=v(c,hidden or ('roll-glyph' in cls and ix>0),in_svg);ix+=1
            unit=c.tag in {'a','button'} or bool(classes(c)&{'hero-line','word-group','roll-link'})
            if val and prior and unit:visual.append(' ')
            visual.append(val)
            if val:prior=unit
        s=''.join(visual)
        if tag in {'h1','h2','h3','h4','h5','h6'}:heads.append({'tag':tag,'visible':norm(s),'aria_label':attr.get('aria-label')})
        if hidden:return ''
        return ' '+s+' ' if tag in BLOCK else s
    val=v(body)
    record['visible_copy']=norm(val);record['verbatim_body_text']=''.join(verbatim);record['animated_words']=animations;record['visible_headings']=heads;record['credit_labels']=credits
    record['jsonld']=ld_semantics(record['jsonld'])
    return record
