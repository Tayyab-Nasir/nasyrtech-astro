"""Compare Astro's compact animation source with the two painted rows of the approved design."""
import html
import re
from collections import Counter
from html.parser import HTMLParser

# Generated React root prefixes are deliberately local to each Astro leaf.
GENERATED = re.compile(r'_(?:r[\da-zA-Z]+R_|R_)[\da-zA-Z_]+')
GLYPH = re.compile(r'<span class="roll-window roll-rest">([^<]*)</span>')

class Identifiers(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[];self.references=[];self.template=0;self.literal=[]
    def handle_starttag(self,tag,attrs):
        if tag=='template': self.template+=1
        if self.template:return
        a=dict(attrs)
        if a.get('id'):self.ids.append(a['id'])
        for key in ('aria-describedby','aria-labelledby','aria-controls','for'):
            self.references.extend((a.get(key) or '').split())
        for _,value in attrs:
            if value:self.references.extend(re.findall(r'url\(#([^)]+)\)',value))
    def handle_endtag(self,tag):
        if tag=='template':self.template-=1

def animation_model(source):
    ids=Identifiers();ids.feed(source)
    counts=Counter(ids.ids)
    for ident in ids.ids+ids.references:
        if GENERATED.match(ident):
            assert counts[ident]==1,('generated ID or reference must have exactly one target',ident,counts[ident])
    def expand(m):
        return ''.join('<span class="roll-window"><span class="roll-glyph"><span>'+html.escape(c)+'</span><span>'+html.escape(c)+'</span></span></span>' for c in html.unescape(m[1]))
    return GENERATED.sub('_R_local_',GLYPH.sub(expand,source))

def printed_runs(source):
    """Keep internal spaces in prose. Each template is free to indent around element boundaries."""
    from parity import Tree
    tree=Tree();tree.feed(source)
    def visit(node):
        if node.tag in ('script','style','template','noscript'):return
        children=[]
        for child in node.children:
            # React separates adjoining interpolations with comments. HTML textContent joins them.
            if isinstance(child,str) and children and isinstance(children[-1],str): children[-1]+=child
            else: children.append(child)
        for child in children:
            if isinstance(child,str):
                text=re.sub(r'\s+',' ',child).strip()
                if text:yield text
            else:yield from visit(child)
    body=next(child for el in tree.root.children if not isinstance(el,str) and el.tag=='html' for child in el.children if not isinstance(child,str) and child.tag=='body')
    return list(visit(body))
