"""Offline-only qualification; not a browser result. Run with python -B."""
import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
if not (HERE/'contrast.py').is_file(): raise SystemExit('RED: no sealed byte admission or affirmative dispatch gate')
from contrast import *
from handler import dispatch
from lab import audit

def qualify():
 files,art=sealed();G.tools();r=strict_record();passed=[]
 def reject(name,fn):
  try:fn()
  except (ValueError,TypeError,AssertionError):passed.append(name);return
  raise AssertionError('accepted negative case: '+name)
 for k,v in [('sourceRevision','be02494'),('buildId','0'*64),('sourceDirtyAtBuild',True)]:reject(k,lambda:identity(G.load(PKG/'server/local-preview.json')|{k:v}))
 for m,u,t in [('POST',ORIGIN+'/about/','document'),('GET',ORIGIN+'/private/','document'),('GET',ORIGIN+'/about/?x=1','document'),('GET',ORIGIN+'/about/#q','document'),('GET',ORIGIN+'/about/','script'),('GET','https://www.nasyrtech.com/about/','document'),('GET','http://127.0.0.1:4871/about/','document'),('GET',ORIGIN+'/assets/%2e%2e/index.js','script'),('GET',ORIGIN+API,'fetch'),('GET','wss://consent-contrast.invalid/socket','websocket')]:need(admit(u,m,t,files) is None,'admitted wrong static request');passed.append(m+' '+u+' '+t)
 need(admit(ORIGIN+OPT,'GET','script',files)==OPT and admit(ORIGIN+OPT,'GET','script',files,True) is None,'cohort distinction');base=[ORIGIN+API,'POST',{'origin':ORIGIN,'content-type':'application/json'},json.dumps(BODY).encode(),True,0];positive(*base)
 for label,i,val in [('off',4,False),('duplicate',5,1),('wrong payload',3,b'{}'),('wrong origin',2,base[2]|{'origin':'https://else.invalid'}),('GPC',2,base[2]|{'sec-gpc':'1'}),('DNT',2,base[2]|{'dnt':'1'}),('cookies',2,base[2]|{'cookie':'synthetic'}),('other API',0,ORIGIN+'/api/assistant/leads')]:v=base.copy();v[i]=val;reject(label,lambda:positive(*v))
 def fake(k,p,ph=0):return {'constants':{'logEventTypes':{k:1}},'events':[{'type':1,'params':p,'source':{'id':1},'phase':ph}]}
 for label,net in [('real TCP',fake('TCP_CONNECT_ATTEMPT',{'address':'127.0.0.1:4871'},1)),('UDP transfer',fake('UDP_BYTES_SENT',{})),('TCP transfer',fake('SOCKET_BYTES_SENT',{})),('successful TCP',fake('TCP_CONNECT',{},2))]:reject(label,lambda:audit(net,12345))
 a=dispatch('GET',{},None,control=True);b=dispatch('POST',{'origin':ORIGIN,'content-type':'application/json','sec-gpc':'1'},json.dumps(BODY).encode(),control=True)
 return {'ok':True,'layer':'offline qualification only; no affirmative UI event simulated','browserLaunches':0,'socketListeners':0,'buildId':BUILD,'sourceRevision':REV,'artifact':art,'staticManifestEntries':len(files),'manifestSha256':MAN,'rejected':passed,'strictOriginal':r,'actualPackagedGET':a,'actualPackagedGPC':b}
if __name__=='__main__':
    result=qualify(); (HERE/'qualification.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8'); print(json.dumps(result))
