"""Loaded only by the parent after consuming a one-run decision. No network-delivery handler."""
from policy import *
import mimetypes
sys.path.insert(0,str(C));spec=importlib.util.spec_from_file_location('contrast_ui_reference',C/'run.py');old=importlib.util.module_from_spec(spec);spec.loader.exec_module(old)
from lab import browser
from journeys import CASES
from playwright.sync_api import expect
from store import Store,ZERO

def entry(d,m,files,out,r,check):
    old.G.tools();store=Store(out,d['runId'],m);r.update(choices=[],documents=[],violations=[],requests=[],denied=[],served={},attempts=[],postResponses=[],snapshots=store.seen,workerJobs=store.jobs)
    class Case(old.Harness):
        def context(self,signal=None,js=True):
            p=super().context(signal,js);self.first=True;self._seen=None
            self.ctx.on('request',lambda q:r['requests'].append({'stage':self.current,'method':q.method,'path':urlsplit(q.url).path if q.url.startswith(ORIGIN+'/') else '<foreign>'}) if '/api/' in q.url or q.method!='GET' else None)
            self.ctx.on('page',lambda page:r['violations'].append('unexpected window'));p.on('download',lambda _:r['violations'].append('unexpected download'));p.on('console',lambda msg:r['violations'].append('CSP refusal') if 'Content Security Policy' in msg.text or 'content security policy' in msg.text.lower() else None);return p
        def settle(self):
            super().settle()
            if self.page and self.current:
                k=(id(self.ctx),self.page.url,self.current)
                if getattr(self,'_seen',None)!=k:store.observe(self.current);self._seen=k
        def go(self,path):
            check();p=super().go(path)
            if self.first and self.js:
                need(p.evaluate("localStorage.getItem('nasyrtech-optional-counts')===null"),'preseeded choice');self.first=False
            return p
        def route(self,rt):
            q=rt.request;u=urlsplit(q.url);path=u.path;stage=self.current.split(':')[0];profile={'on':'on','strict-on':'strict','off':'off','globalPrivacyControl':'gpc','doNotTrack':'dnt','no-js':'nojs','legal':'legal'}.get(stage,'invalid');local=q.url==ORIGIN+path
            try:
                check();need(profile!='invalid' and q.frame==self.page.main_frame and q.redirected_from is None,'wrong stage/frame or redirect');need(not r['violations'],'previous violation; distribution stopped')
                if local and path==API:
                    heads=q.all_headers();raw=q.post_data_buffer;r['attempts'].append({'stage':self.current,'origin':heads.get('origin') if heads.get('origin') in (None,'null',ORIGIN) else '<foreign>','secFetchSite':heads.get('sec-fetch-site'),'method':q.method,'type':q.resource_type,'frame':q.frame.url if q.frame.url==ORIGIN+'/about/' else '<wrong>','bodySha256':sha(raw) if raw else None});need(self.armed and self.off and not self.signal and not self.strict and self.js,'not explicitly armed');headers=count(q.url,q.method,q.resource_type,q.frame.url,profile,len(r['attempts'])-1,heads,raw);r['attempts'][-1].update(body=obj(raw),admittedHeaders=headers);result=store.post(q.url,q.method,headers,raw);rt.fulfill(status=result['status'],headers=result['headers'],body=result['body']);r['postResponses'].append(result['status']);return
                key=static(q.url,q.method,q.resource_type,files,profile)
                if key is None:
                    row={'stage':self.current,'path':path if local and path in files else '<out-of-manifest>','method':q.method,'type':q.resource_type};r['denied'].append(row);need(profile=='strict' and local and path==READER and q.method=='GET' and q.resource_type=='script','unexpected denied request');rt.abort('blockedbyclient');return
                if key in DOCS:need(self.current.endswith(':'+key) and q.is_navigation_request(),'unplanned document')
                if key in (READER,SENDER):need(self.armed and self.off and self.js and not self.signal and self.current.endswith(':/about/') and q.frame.url==ORIGIN+'/about/','optional fixture out of phase')
                typ='text/html; charset=utf-8' if key in DOCS else 'text/javascript' if key.endswith('.js') else mimetypes.guess_type(key)[0];headers={'content-type':typ,'cache-control':'no-store'}
                if key in DOCS:headers['content-security-policy']=old.CSP
                r['served'].setdefault(self.current,{})[key]=m['assets'][key];rt.fulfill(status=200,headers=headers,body=files[key])
            except Exception as e:r['violations'].append(str(e)[:240]);rt.abort('blockedbyclient')
    def close(h):
        if h.ctx:
            try:h.settle()
            finally:h.ctx.close();h.ctx=None
    with browser(out,r) as b:
        h=Case(b,files,r,True)
        try:
            p=h.context();h.go('/privacy-policy/#analytics');h.ready_ui();p.get_by_role('button',name='Turn counts off').click();h.go('/about/');h.ready_ui();h.go('/privacy-policy/#analytics');h.ready_ui();p.get_by_role('button',name='Turn counts on').click();h.go('/about/');h.ready_ui();h.settle();need(r['denied'] and all(x['stage']=='strict-on:/about/' and x['path']==READER for x in r['denied']) and not r['requests'] and not r['attempts'] and not r['violations'],'strict contrast failed');r['strictRestored']=True
        finally:close(h)
        h=Case(b,files,r)
        try:
            for sig in ('globalPrivacyControl','doNotTrack'):
                p=h.context(signal=sig);h.go('/privacy-policy/#analytics');expect(p.locator('.counts-settings [role=status]')).to_contain_text('privacy signal');expect(p.locator('.counts-actions')).to_have_count(0);h.go('/about/');h.ready_ui();h.settle()
            p=h.context(js=False);h.go('/privacy-policy/#analytics');expect(p.get_by_role('button',name='Turn counts on')).to_be_disabled();expect(p.locator('.counts-settings')).to_contain_text('Optional analytics stay off');h.go('/about/');h.go('/terms-and-conditions/');h.settle()
            p=h.context();h.go('/privacy-policy/#analytics');h.ready_ui();p.get_by_role('button',name='Turn counts on').click();expect(p.get_by_role('button',name='Turn counts on')).to_have_attribute('aria-pressed','true');h.go('/terms-and-conditions/');h.ready_ui();h.settle();need(not r['attempts'] and not r['requests'] and not r['violations'] and store.observe('negative-controls-complete')==ZERO,'negative control failure');r['negativeControls']=True
            r['frozen']=CASES['consent'](h);h.settle();need(r['frozen']=={'offPersists':True,'optInStatus':204,'globalPrivacyControl':'no counts','doNotTrack':'no counts'} and r['postResponses']==[204] and len(r['attempts'])==1 and r['requests']==[{'stage':'on:/about/','method':'POST','path':API}] and {READER,SENDER}<=r['served'].get('on:/about/',{}).keys() and not r['violations'],'frozen result, request count or optional bytes mismatch')
        finally:close(h)
    store.observe('after-browser-shutdown');check();need('released' in r['browserLock'] and r['socketAudit']['noUpstream'] and r['socketAudit']['transferredBytes']==0 and not r['violations'],'lock/egress/late violation');return True
