"""HTTP observations: fixed IPv4 loopback, same-origin only, no redirects/JS/cookies/POST/API."""
import concurrent.futures as cf, datetime, hashlib, http.client, json, re, threading, time
from urllib.parse import quote,unquote,urlsplit
from markup_snapshot import G,UNKNOWN,load
from freeze import dump,file_class

ALLOW_INBOX={'/assistant-inbox','/assistant-inbox/','/assistant-inbox/index.html','/assistant-inbox/inbox.js','/assistant-inbox/inbox.css'}
HEAD_ONLY={'/assistant-inbox','/assistant-inbox/','/assistant-inbox/index.html'}
HEADERS=('x-robots-tag','content-disposition','content-security-policy','x-frame-options','x-content-type-options','referrer-policy')

def safe_target(target):
    if not isinstance(target,str) or not target.startswith('/') or target.startswith('//') or '#' in target or '\\' in target or any(ord(c)<32 or ord(c)==127 for c in target):raise ValueError('Unsafe nonlocal request target')
    path=urlsplit(target).path
    for _ in range(5):
        dec=unquote(path)
        if dec==path:break
        path=dec
    else:raise ValueError('Nested path encoding refused')
    low=path.lower();parts=low.split('/')
    if '\\' in path or '//' in path or any(ord(c)<32 for c in path) or any(p in {'.','..','api','.git','.wrangler','secrets','db','admin','inbox','inboxes','mailbox','mailboxes','session','sessions','keys','tokens','credentials','private'} or p.startswith(('.env','.dev.vars')) for p in parts) or (low.startswith('/assistant-inbox') and path not in ALLOW_INBOX):raise ValueError('Private/ambiguous path refused')
    return target

def probes(files,routes):
    items={}
    def add(target,kind,status,rel=None,loc=None,method='GET'):
        safe_target(target);items[target]={'kind':kind,'expected_status':status,'file':rel,'expected_location':loc,'method':method}
    for route,rel in routes.items():add(route,'unknown-404' if route==UNKNOWN else 'html-route',404 if route==UNKNOWN else 200,rel)
    for route in routes:
        if route==UNKNOWN:continue
        if route!='/':add(route[:-1],'redirect:all-canonicals-slash',307,loc=route,method='HEAD')
        add(route+'index.html','redirect:all-canonicals-index',307,loc=route,method='HEAD')
    for rel,row in files.items():
        if row['kind']=='html':continue
        target='/'+quote(rel,safe='/!$&\'()+,;=@-._~')
        if row['kind']=='serving-config':add(target,'not-public-config',404)
        else:add(target,'asset:'+row['kind'],200,rel)
    add('/pricing','redirect:slash',307,loc='/pricing/')
    add('/pricing?package=review','redirect:slash-query',307,loc='/pricing/?package=review')
    add('/about/index.html','redirect:index',307,loc='/about/')
    add('/privacy/','redirect:privacy',308,loc='{ORIGIN}/privacy-policy/')
    add('/privacy?keep=1','redirect:privacy-drops-query',308,loc='{ORIGIN}/privacy-policy/')
    add('/game-brief/?utm_source=qa','redirect:game-brief',308,loc='/services/game-ui-ux/?utm_source=qa#game-interface-brief')
    add('/first-workflow/?keep=a%2Fb&tag=1&tag=2','redirect:worksheet',308,loc='/services/workflow-automation/?keep=a%2Fb&tag=1&tag=2#time-savings')
    for source in ('linkedin','facebook','instagram','ig','threads','youtube','reddit','quora','stackoverflow'):
        add('/first-workflow/'+source+'/?keep=1','redirect:worksheet-campaign',308,loc='/services/workflow-automation/?keep=1&utm_campaign=first-workflow&utm_medium=organic_social&utm_source='+('instagram' if source=='ig' else source)+'#time-savings')
    add('/services/explainer-videos-toronto/?source=qa','redirect:toronto',308,loc='/service-areas/toronto/?source=qa#animation')
    for suffix in ('','/'):
        for path,to,kind in [('privacy','{ORIGIN}/privacy-policy/','privacy'),('game-brief','/services/game-ui-ux/#game-interface-brief','game-brief'),('first-workflow','/services/workflow-automation/#time-savings','worksheet'),('services/explainer-videos-toronto','/service-areas/toronto/#animation','toronto')]:
            add('/'+path+suffix,'redirect:'+kind,308,loc=to)
        for source in ('linkedin','facebook','instagram','ig','threads','youtube','reddit','quora','stackoverflow'):
            add('/first-workflow/'+source+suffix,'redirect:worksheet-campaign',308,loc='/services/workflow-automation/?utm_campaign=first-workflow&utm_medium=organic_social&utm_source='+('instagram' if source=='ig' else source)+'#time-savings')
    add('/first-workflow/ig?utm_source=old&tag=1&tag=2','redirect:existing-campaign-query',308,loc='/services/workflow-automation/?utm_source=instagram&tag=1&tag=2&utm_campaign=first-workflow&utm_medium=organic_social#time-savings')
    add('/assistant-inbox','redirect:inbox-shell',308,loc='/assistant-inbox/',method='HEAD')
    add('/assistant-inbox/index.html','redirect:inbox-index',308,loc='/assistant-inbox/',method='HEAD')
    add('/assistant-inbox/','inbox-shell-head-only',200,method='HEAD')
    return items

def wire(target,spec,port):
    safe_target(target)
    method=spec['method']
    if method not in {'GET','HEAD'} or target.split('?')[0] in HEAD_ONLY and method!='HEAD':raise ValueError('No inbox bodies or non-read requests')
    origin=f'http://127.0.0.1:{port}'
    for attempt in range(2):
        c=http.client.HTTPConnection('127.0.0.1',port,timeout=8)
        try:
            c.request(method,target,headers={'Accept-Encoding':'identity','User-Agent':'Local-Parity-Receipt/1.0','Connection':'close'})
            r=c.getresponse();headers=dict((k.lower(),v) for k,v in r.getheaders());loc=headers.get('location')
            if loc and (loc==origin or loc.startswith(origin+'/')):loc='{ORIGIN}'+loc[len(origin):]
            h=hashlib.sha256();n=0
            while True:
                b=r.read(256*1024)
                if not b:break
                n+=len(b);h.update(b)
                if n>128*1024*1024:raise ValueError('Oversized public response')
            stable={k:headers[k] for k in HEADERS if k in headers}
            if target.startswith('/assistant-inbox'):stable['cache-control']=headers.get('cache-control')
            return {'status':r.status,'location':loc,'mime':(headers.get('content-type') or '').split(';')[0].strip().lower(),'headers':stable,'bytes':n,'sha256':h.hexdigest() if method=='GET' else None}
        except (OSError,http.client.HTTPException) as e:
            if attempt:return {'error':type(e).__name__+': '+str(e)}
        finally:c.close()

def observe(specs,port,workers=1):
    # Refuse immediately if localhost server is absent instead of multiplying timeouts by all routes.
    import socket
    if port not in {4870,4871} or workers!=1:raise ValueError('Only approved loopback endpoints and one in-flight request are permitted')
    with socket.create_connection(('127.0.0.1',port),timeout=3):pass
    def call(it):
        t,s=it; result=wire(t,s,port);time.sleep(.012);return t,result
    return dict(map(call,sorted(specs.items())))

def baseline():
    dst=G/'runtime.json'
    if dst.exists():raise SystemExit('Refusing to replace baseline observations')
    f=load(G/'freeze.json');files=load(G/'build-files.json');routes={r:x['file'] for r,x in f['routes'].items()};routes[UNKNOWN]='404.html';specs=probes(files,routes);obs=observe(specs,4870)
    issues=[]
    for t,s in specs.items():
        w=obs[t]
        for k,v in {'status':s['expected_status'],'location':s['expected_location']}.items():
            if w.get(k)!=v:issues.append((t,k,v,w.get(k)))
        if s['file'] and w.get('sha256')!=files[s['file']]['sha256']:issues.append((t,'disk-vs-wire-sha256',files[s['file']]['sha256'],w.get('sha256')))
        if s['method']=='HEAD' and w.get('bytes')!=0:issues.append((t,'unexpected-HEAD-body',0,w.get('bytes')))
        if t in HEAD_ONLY and 'noindex' not in w.get('headers',{}).get('x-robots-tag',''):issues.append((t,'protected-shell-noindex',True,False))
    if issues:
        dump(G.parent/'baseline-blockers.json',issues);raise SystemExit('Baseline did not satisfy source contracts: '+str(issues[:4]))
    dump(dst,{'utc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'port':4870,'specs':specs,'observations':obs})
    from collections import Counter
    print(json.dumps({'requests':len(obs),'status':dict(Counter(w['status'] for w in obs.values())),'redirects':sum(s['kind'].startswith('redirect:') for s in specs.values()),'byte_verified':sum(s['file'] is not None for s in specs.values()),'issues':0}))
if __name__=='__main__':baseline()
