"""Read-only evidence replay. No execution/authorization mode; stdout only."""
import os, sys, json
from pathlib import Path
if not(sys.flags.isolated and sys.dont_write_bytecode and __debug__): raise SystemExit('require python -I -B')
def offline(event,args):
    if event.startswith(('socket.','subprocess.','sqlite3.connect','os.spawn','os.system','os.remove','os.mkdir','os.rename','os.rmdir')) or (event=='open' and args[2] & (os.O_WRONLY|os.O_RDWR|os.O_CREAT|os.O_TRUNC|os.O_APPEND)):
        raise RuntimeError('offline fence: '+event)
sys.addaudithook(offline)
HERE=Path(__file__).absolute().parent
sys.path.insert(0,str(HERE))
import consent_gate as gate, policy as p
RUNS=p.V/'isolated-runs'
ARCHIVES=[('350fb00a-5025-45d8-bd64-950d83bd3c6e',p.OLD_REV,p.OLD_BUILD,'221e70353d3562d3f7c2a53b493f3093fb50423387f4a5d422f61fa598a4f29c','c6c69fa50514b0c53f23be84898359ce5370dff08a558acfa07c351ff307fc18'),('c2a67331-8a3d-48f5-a0de-63f5477d2123','5aabe04b8847ee32ad968f18c78eb1d0e5940217','d6e0cc299eb70cf7e0ff837c2388e09b3bed57aeeb50021d3af31267f09b7aa8','03b4c8d4b717d6516289a09214c0f40b25f067914a50fc0b9aceaa85e366ae2c','88454c691ef8df36fa7dc62ac85af45dd11613309f37f2c07bc545c65da8ef40')]
def fixture():
    m,_=gate.prepare()
    return m|{'executionAuthorized':False}
def strict(result,plan,uid,rev,build):
    key='POST '+p.API
    p.need(result['uuid']==result['gateway']['uuid']==uid and result['target']=='scratch' and result['start']['identity']==result['end']['identity']=={'sourceRevision':rev,'buildId':build,'workerSha256':p.WORKER},'strict identity')
    cases=result['cases']; c=[x for x in cases if x['case']=='consent']; p.need(len(set(x['case'] for x in cases))==len(cases)==14 and sum(x['status']=='pass' for x in cases)==12 and len(c)==1,'strict case accounting');c=c[0]
    p.need(c['status']=='fail' and c['exception']=='TimeoutError' and c['url']=='/about/' and c['error']=='Timeout 5500ms exceeded while waiting for event "response"','not the recorded timeout')
    p.need(p.READER not in plan['staticPaths'] and p.SENDER in plan['staticPaths'] and key in plan['api'] and result['blocked'].get('GET '+p.READER+' [script]')==27,'strict reader boundary')
    p.need(key not in result['privateAPIRequests'] and not any(x['path']==p.API for x in result['database']['api']) and result['database']['siteCounts']==[],'strict count attempted or stored')
    return {'run':uid,'revision':rev,'suitePassed':12,'suiteTotal':14,'readerDeniedSuiteWide':27,'countPosts':0,'siteCounts':[],'consent':'TIMEOUT','error':c['error']}
def archive(i):
    uid,rev,build,rh,ph=ARCHIVES[i];path=RUNS/uid
    return strict(p.obj(p.read(path/'result.json',rh)),p.obj(p.read(path/'private-plan.json',ph)),uid,rev,build)
def main():
    if sys.argv[1:]:raise SystemExit('no arguments; offline only')
    m=fixture();q=p.shared_inputs(); neg=q['negativeWorkerControls'];p.need(all(neg[k]['status']==s and neg[k]['before']==neg[k]['after'] and neg[k]['after']=={'assistant_leads':0,'assistant_bookings':0,'assistant_notifications':0,'counts':[]} for k,s in [('actualPackagedGET',405),('actualPackagedGPC',204)]),'archived negative controls')
    print(json.dumps({'revision':p.REV,'build':p.BUILD,'review':p.REVIEW,'parentReceiptSha256':p.MOUNTHASH,'manifestSha256':gate.MH,'protocolSha256':p.protocol(),'fixtureFiles':len(m['assets']),'fixtureBytes':m['fixtureBytes'],'history':[archive(0),archive(1)],'archivedNegativeWorkerOnly':{'GET':405,'GPC':204,'aggregateDelta':0},'executionAuthorized':False,'browserResult':None,'affirmativeHTTP':None,'storedDelta':None},indent=2))
if __name__=='__main__': main()
