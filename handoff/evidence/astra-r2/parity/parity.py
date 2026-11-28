"""Source-markup contract, not a browser or an application runtime. Python stdlib."""
from html.parser import HTMLParser
from collections import defaultdict
import hashlib, json, re

VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
BLOCK = set('address article aside blockquote br button caption dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr label legend li main nav ol option p pre section select summary table tbody td textarea th thead tr ul'.split())
HEADINGS = set('h1 h2 h3 h4 h5 h6'.split())
ATOMIC = HEADINGS | {'a','button','img','input','textarea','select','svg'}
QUIET = {'script','style','template'}
MEDIA = {'img','picture','source','video','audio','track','iframe','object','embed','image','canvas'}
CONTROL = {'form','label','input','button','textarea','select','option','fieldset','legend','output','summary','details'}
MEDIA_ATTR = set('src srcset sizes alt width height style class poster type media crossorigin loading decoding fetchpriority autoplay muted loop playsinline controls preload default srclang kind label title href xlink:href viewbox preserveaspectratio tabindex aria-label data-src data-srcset data-poster data-video data-hd data-4k data-object-position'.split())
LINK_ATTR = set('href target rel download title hreflang type aria-label aria-labelledby name'.split())
FORM_ATTR = set('id name action method type value placeholder for min max step minlength maxlength pattern multiple required disabled readonly selected checked autocomplete inputmode aria-label aria-labelledby aria-describedby aria-expanded aria-controls aria-pressed role open'.split())
HARD_WS = re.compile(r'[\t\r\n\f ]+')
GENERATED_ID = re.compile(r'^(?:_R_|:r[\da-z]+:)', re.I)
CROP = re.compile(r'(?:object-(?:fit|position)|aspect-ratio|background(?:-image|-position|-size)?|clip-path|--[\w-]*(?:crop|focal|aspect|position))\s*:[^;]+', re.I)

def norm(s): return HARD_WS.sub(' ',s).strip(' \t\n\r\f')
def sha(b): return hashlib.sha256(b).hexdigest()
def chosen(attrs, keys): return {k:v for k,v in attrs.items() if k in keys}

def sig(value): return sha(json.dumps(value,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode('utf8'))

class Node:
    __slots__ = ('tag','a','children')
    def __init__(self,tag,a): self.tag,self.a,self.children=tag,dict(a),[]

class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.root=Node('#document',[]); self.stack=[self.root]
    def start(self,t,a,empty):
        n=Node(t,[(k,'' if v is None else v) for k,v in a]); self.stack[-1].children.append(n)
        if not empty and t not in VOID: self.stack.append(n)
    def handle_starttag(self,t,a): self.start(t,a,False)
    def handle_startendtag(self,t,a): self.start(t,a,True)
    def handle_endtag(self,t):
        if t in VOID: return
        for i in range(len(self.stack)-1,0,-1):
            if self.stack[i].tag==t: del self.stack[i:]; break
    def handle_data(self,s): self.stack[-1].children.append(s)

def extract(html):
    p=Tree();p.feed(html);p.close()
    keys='title meta canonical head_links jsonld headings links labels hidden_copy screen_reader_copy media crops controls targets noscript resources landmarks inline_css'.split()
    out={k:[] for k in keys}; out.update(lang=None,copy='',body_text='')
    def reserve(k):
        i=len(out[k]);out[k].append(None);return i
    def walk(n,body=False,hidden=False,anc=(),svg=False):
        t=n.tag;a=n.a
        if t=='html':out['lang']=a.get('lang')
        if t=='body':body=True
        if t=='script':
            if a.get('type','').lower()=='application/ld+json':
                text=''.join(x for x in n.children if isinstance(x,str))
                try: out['jsonld'].append(json.loads(text))
                except ValueError: out['jsonld'].append({'!invalid_json_sha256':sha(text.encode())})
            elif a.get('src'):out['resources'].append({'tag':'script',**chosen(a,{'src','type','integrity','crossorigin','defer','async','nomodule'})})
            return '',''
        if t=='style':
            text=''.join(x for x in n.children if isinstance(x,str));out['inline_css'].append(sha(text.encode()));return '',''
        if t=='template':return '',''
        if t=='meta':
            name=(a.get('property') or a.get('name') or a.get('http-equiv') or '').lower()
            if name and (name in {'description','robots','googlebot','bingbot','viewport','theme-color','og','refresh'} or name.startswith(('og:','twitter:','article:','fb:'))):out['meta'].append({'key':name,'content':a.get('content')})
        if t=='link':
            rel=a.get('rel','').lower().split(); item=chosen(a,{'rel','href','hreflang','title','type','as','imagesrcset','imagesizes','media','fetchpriority','crossorigin','integrity','sizes'})
            if 'canonical' in rel:out['canonical'].append(a.get('href'))
            if any(k in rel for k in ('canonical','alternate','icon','manifest','author','license')):out['head_links'].append(item)
            else:out['resources'].append({'tag':t,**item})
        if t=='title' and not body and not svg:out['title'].append(norm(''.join(x for x in n.children if isinstance(x,str))))
        own_hidden=a.get('aria-hidden','').lower()=='true' or 'hidden' in a or 'inert' in a
        hidden_here=hidden or own_hidden
        sr=bool({'sr-only','visually-hidden','screen-reader-only'}.intersection(a.get('class','').split()))
        heading=ln=lb=hd=sc=ctl=ns=None
        if body:
            if t in HEADINGS: heading=reserve('headings')
            if t in ('a','area') and 'href' in a: ln=reserve('links')
            if 'aria-label' in a:lb=reserve('labels')
            if own_hidden and not hidden: hd=reserve('hidden_copy')
            if sr:sc=reserve('screen_reader_copy')
            if t in CONTROL:ctl=reserve('controls')
            if t=='noscript':ns=reserve('noscript')
            if t in ('header','nav','main','aside','footer','article') or 'role' in a and a['role'] in {'navigation','main','region','dialog','banner','contentinfo'}:out['landmarks'].append({'tag':t,**chosen(a,{'role','aria-label','aria-labelledby'})})
            if a.get('id') and not GENERATED_ID.match(a['id']):out['targets'].append(a['id'])
            if t=='a' and a.get('name'):out['targets'].append(a['name'])
            if t in MEDIA:
                item={'tag':t,'attrs':chosen(a,MEDIA_ATTR)}
                if t in {'img','image','picture','video','source','canvas','iframe','object','audio'}:
                    item['context']=[{'tag':pt,**ctx} for pt,ctx in anc[-4:] if ctx]
                out['media'].append(item)
            cs=CROP.findall(a.get('style',''))
            if cs:out['crops'].append({'tag':t,'class':a.get('class',''),'css':cs})
        ctx={}
        if 'class' in a:ctx['class']=norm(a['class'])
        if 'style' in a:
            c=CROP.findall(a['style']);
            if c:ctx['crop']=c
        new_anc=(*anc[-3:],(t,ctx)) if body else ()
        raws=[];values=[];previous_unit=False
        for child in n.children:
            if isinstance(child,str):
                raws.append(child);values.append(child)
                if child:previous_unit=False
            else:
                raw,val=walk(child,body,hidden_here,new_anc,svg or t=='svg');raws.append(raw)
                # Adjacent UI labels and visually block-level hero lines are separate reading units.
                # Do not split arbitrary inline spans (e.g. co<span>py</span>) or add spaces before punctuation.
                unit=child.tag in {'a','button'} or bool(set(child.a.get('class','').split()) & {'hero-line','word-group','roll-link'})
                if val and previous_unit and unit:values.append(' ')
                values.append(val)
                if val:previous_unit=unit
        raw=''.join(raws); desc=''.join(values); label=a.get('aria-label',''); desc_text=norm(desc)
        if heading is not None:out['headings'][heading]={'tag':t,'name':norm(label) or desc_text,'descendant_text':desc_text,'hidden':hidden_here}
        if ln is not None:out['links'][ln]={'attrs':chosen(a,LINK_ATTR),'text':norm(label) or desc_text,'descendant_text':desc_text,'hidden':hidden_here}
        if lb is not None:out['labels'][lb]={'tag':t,'label':label,'hidden':hidden_here,'descendant_text':desc_text if (t in ATOMIC or a.get('role')=='img') else None}
        if hd is not None:out['hidden_copy'][hd]={'tag':t,'attrs':chosen(a,{'aria-hidden','hidden','inert','aria-label'}),'text':norm(raw)}
        if sc is not None:out['screen_reader_copy'][sc]=norm(raw)
        if ctl is not None:out['controls'][ctl]={'tag':t,'attrs':chosen(a,FORM_ATTR),'text':desc_text if t not in {'form','fieldset','select','details'} else None}
        if ns is not None:out['noscript'][ns]=norm(raw)
        if t=='body':out['body_text']=norm(raw);out['copy']=desc_text
        val=desc
        if label and (t in ATOMIC or a.get('role') in {'img','button','link','heading'}):val=label
        elif t=='img':val=a.get('alt','')
        if hidden_here or t in {'noscript','head'} or (t=='svg' and not label):val=''
        if t in {'noscript','head'}:raw=''
        # Block edges separate adjacent blocks but preserve split inline words.
        if t in BLOCK:raw=' '+raw+' ';val=(' '+val+' ') if val else ' '
        return raw,val
    walk(p.root)
    from representations import enrich
    return enrich(p.root,out)
