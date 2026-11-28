"""Offline semantic fingerprint for this release's compact Schema.org data model (no remote fetches)."""
import json
from representations import serial
SCHEMA='https://schema.org'

def fingerprint(blocks):
    def literal(x): return ['literal',serial(x)] # bool/number/string remain distinct, native JSON literal array order retained
    def as_set(values):
        xs={serial(x):x for x in values};return ['set',[xs[k] for k in sorted(xs)]]
    def items(v):return v if isinstance(v,list) else [v]
    def value(x):
        if not isinstance(x,dict):return literal(x)
        if x.get('@type')=='@json':return ['typed-json',serial(x)]
        if set(x)=={'@set'}:return as_set([value(i) for i in items(x['@set'])])
        p={}
        for k,v in x.items():
            if k in {'@context','@value','@language','@direction','@index','@id'}:p[k]=literal(v)
            elif k=='@list':p[k]=['list',[value(i) for i in items(v)]]
            else:
                if isinstance(v,dict) and set(v)=={'@set'}:v=v['@set']
                p[k]=as_set([value(i) for i in items(v)])
        return ['node',p]
    roots=[]
    def root(x,context=None):
        if isinstance(x,list):
            for y in x:root(y,context)
        elif isinstance(x,dict):
            ctx=x.get('@context',context)
            if ctx==SCHEMA and set(x)<= {'@context','@graph'} and '@graph' in x:
                for y in items(x['@graph']):root(y,ctx)
            elif ctx==SCHEMA:
                roots.append([SCHEMA,value({k:v for k,v in x.items() if k!='@context'})])
            else:roots.append(['unexpanded-opaque-context',literal(x)])
        else:roots.append(['unexpanded-scalar',literal(x)])
    root(blocks);return as_set(roots)
