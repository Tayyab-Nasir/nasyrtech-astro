"""Predeclared narrow comparison: a clock restart is not a pixel or UI verdict."""
from math import isfinite

def num(x):return type(x) in (int,float) and isfinite(x)

def assess(visits):
    r={'outcome':'unmatched','issues':[],'visits':{},'uiApproval':None}; issues=r['issues']; names=[f'{i}-{s}' for i in (1,2) for s in ('reference','scratch')]
    if set(visits)!=set(names): issues.append('missing/extra visit');return r
    for k in names:
        v=visits[k]; fs=v.get('frames',[]); flags=[]; nodes=False
        if v.get('error') or not num(v.get('cue')) or not 3200<=v['cue']<=3300: issues.append(k+': entry cue absent/late')
        if [a.get('mark') for a in fs]!=['pre','0','250','500']:issues.append(k+': incomplete frame sequence');continue
        for f in fs:
            if not (f.get('on') is True and f.get('viewport')==[390,844,2] and f.get('selected')==f.get('title')=='Customer support' and len(f.get('rings',[]))==3):issues.append(k+': wrong selected/visible surface');break
            if f['mark']=='pre':
                if not num(f.get('y')) or abs(f['y'])>1 or f.get('visible'):issues.append(k+': not a fresh offscreen approach')
            elif not(num(f.get('dt')) and int(f['mark'])<=f['dt']<=int(f['mark'])+45 and f.get('visible') is True and num(f.get('top')) and abs(f['top']-72)<=2):issues.append(k+': entry clock, scroll or visibility unmatched')
            if not all(all(num(a.get(p)) for p in ('clock','angle','start','duration','node')) and a.get('style')=='orbit-turn' and a.get('state')=='running' for a in f['rings']):issues.append(k+': missing/unmatched live orbit clock')
        for a,b in zip(fs,fs[1:]):
            for x,z in zip(a['rings'],b['rings']):
                nodes|=x.get('node')!=z.get('node'); flags.append((x.get('clock'),z.get('clock'),x.get('start'),z.get('start')))
        for c in v.get('changes',[]):
            nodes|=c.get('oldNode')!=c.get('newNode'); flags.append((c.get('oldClock'),c.get('newClock'),c.get('oldStart'),c.get('newStart')))
        restart=any(all(num(w) for w in x) and x[0]-x[1]>100 and x[3]-x[2]>100 for x in flags)
        r['visits'][k]={'ringNodeReplaced':nodes,'clockRestarted':restart,'cue':v.get('cue'),'marks':[{'ms':f.get('dt'),'clock0':f['rings'][0].get('clock') if f.get('rings') else None,'apex':f.get('apex')} for f in fs]}
    if issues:return r
    for i in (1,2):
        a,b=(visits[f'{i}-{side}'] for side in ('reference','scratch'))
        if abs(a['cue']-b['cue'])>45:issues.append(f'{i}: different navigation age')
        for x,y in zip(a['frames'][1:],b['frames'][1:]):
            if abs(x['dt']-y['dt'])>35 or abs(x['y']-y['y'])>1:issues.append(f'{i}: different scroll or elapsed time')
    if issues:return r
    ref=[r['visits'][f'{i}-reference']['clockRestarted'] for i in (1,2)]; cand=[r['visits'][f'{i}-scratch']['clockRestarted'] for i in (1,2)]
    r['outcome']=('repeatable-candidate-only-ring-restart' if all(cand) and not any(ref) else 'no-candidate-only-restart-observed' if not any(ref+cand) else 'shared-restart-observed' if all(ref+cand) else 'mixed-restart-evidence');return r
