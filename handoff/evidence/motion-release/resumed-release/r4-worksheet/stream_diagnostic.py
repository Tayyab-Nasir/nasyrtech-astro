"""QA-only passive CDP observer. No launch, navigation, route or generic body API."""
import asyncio, base64, collections, hashlib, json
from native_popup_channel import NativeBodyChannel

class Channel(NativeBodyChannel):
    CAP=512*1024
    def __init__(self,*args):
        self.seq=0; self.events=[];self.counts=collections.Counter();self.reasons=set();self.ack=None;self.rid=None;self.worker=None;self.issued=False;self.digest=None;self.proof={};self.prefix=None;self.parts=bytearray();self.nodata=0;self.size=0;self.seen_binary=False;self.closed=False;self.authorized=None;self.expected_size=None;self.ids={}; self.ledger=collections.defaultdict(list)
        super().__init__(*args)
    def note(self,kind,**fields):
        self.seq+=1;self.counts[kind]+=1
        if len(self.events)>=2200:self.fail('journal_overflow');return
        self.events.append({'order':self.seq,'kind':kind,**fields})
    def fail(self,why):self.reasons.add(why);self.digest=None
    @staticmethod
    def safe(v):return hashlib.sha256(v.encode()).hexdigest()[:24] if isinstance(v,str) and v else None
    def created(self,e):
        t=e['targetInfo'];tid=t.get('targetId')
        if t.get('type')=='page' and tid not in self.existing and t.get('browserContextId')==self.context:
            self.note('target',target=self.safe(tid),context=self.safe(self.context));
            if self.target is not None:self.fail('target_conflict')
        super().created(e)
    async def attach(self):
        self.note('attachSent');
        try:await super().attach()
        except Exception:self.fail('attach_or_enable_failed');raise
    async def call(self,k,p):
        if k=='Network.enable':self.note('enableSent',session=self.safe(self.session));self.enable_id=self.n+1
        elif k=='Network.streamResourceContent':
            if p!={'requestId':self.rid} or not self.rid or self.reasons or self.ledger.get(('finish',self.rid)):raise RuntimeError('stream not in flight')
            self.issued=True;self.stream_id=self.n+1;self.note('streamSent',request=self.safe(self.rid))
        else:raise RuntimeError('command not permitted')
        return await super().call(k,p)
    def message(self,e):
        if e.get('sessionId')!=self.session or not self.session:
            self.note('otherSession',session=self.safe(e.get('sessionId')));return
        if e.get('targetId',self.target)!=self.target:self.fail('session_target_conflict');self.note('wrongTarget');return
        try:self._message(e)
        except Exception:self.fail('malformed_event')
    def _message(self,e):
        m=json.loads(e['message']);i=m.get('id');p=m.get('params',{});name=m.get('method','');rid=p.get('requestId');frame=p.get('frameId');loader=p.get('loaderId')
        if i is not None:
            if i==getattr(self,'enable_id',None):
                if 'result' in m and 'error' not in m:self.note('networkEnabled',session=self.safe(self.session));self.ack=self.seq
                else:self.fail('enable_failed')
            if i==getattr(self,'stream_id',None):
                self.note('streamReply',ok='result' in m); self.prefix=self.binary(m.get('result',{}).get('bufferedData')) if 'result' in m else None
                if self.prefix is None:self.fail('stream_unavailable')
            return super().message(e)
        short={'Network.requestWillBeSent':'request','Network.responseReceived':'response','Network.responseReceivedExtraInfo':'wire','Network.loadingFinished':'finish','Network.loadingFailed':'failed','Network.requestServedFromCache':'cache','Network.dataReceived':'data'}.get(name)
        if not short:return
        doc=short in ('request','response'); meta=p.get('request' if short=='request' else 'response',{})
        if doc and p.get('type')!='Document':return
        # For an unobserved first request the trace can still identify wire/finish rows later.
        if len(self.events)>=2200:self.fail('journal_overflow');return
        data={'request':self.safe(rid)}
        if doc:data.update(frame=self.safe(frame),loader=self.safe(loader),expectedURL=meta.get('url')==self.authorized,status=meta.get('status') if type(meta.get('status')) in (int,float) else None,redirect='redirectResponse' in p)
        if short=='wire':data['status']=p.get('statusCode') if type(p.get('statusCode')) is int else None
        if short=='data':data.update(binary='data' in p,length=p.get('dataLength') if type(p.get('dataLength')) is int else None)
        self.note(short,**data);self.ledger[short,rid].append(self.seq)
        if doc or short=='wire':super().message(e)
        if doc and (frame in (self.target,None) or rid==self.rid):
            raw=[r for r in self.documents if r[1] in (self.target,None) or r[3]==rid]; req=[r for r in raw if not r[0]];resp=[r for r in raw if r[0]]
            if len(req)>1:self.fail('request_conflict')
            if len(resp)>1:self.fail('response_conflict')
            if not rid or frame!=self.target or rid!=loader:self.fail('document_identity_conflict')
            if not self.ack:self.fail('document_before_enable_ack')
            if not raw[-1][-1] or meta.get('url')!=self.authorized:self.fail('not_direct_expected_document')
            if short=='request' and len(req)==1:self.rid=rid
            if short=='response':
                if self.rid!=rid or not req:self.fail('response_without_matching_prior_request')
                if not self.reasons and self.worker is None:self.worker=asyncio.create_task(self.stream())
        if rid!=self.rid or not rid:return
        if short in ('cache','failed'):self.fail(short)
        if short=='wire' and p.get('statusCode')!=200:self.fail('wire_not_200')
        if short=='finish' and (not self.issued or self.prefix is None):self.fail('finish_before_stream_confirmation')
        if short=='request' and self.ledger.get(('data',rid)):self.fail('data_before_request')
        if short=='data':
            if self.ledger.get(('finish',rid)):self.fail('data_after_finish')
            n=p.get('dataLength');
            if type(n) is not int or not 0<=n<=self.CAP:self.fail('invalid_chunk_length');return
            self.size+=n
            if self.size>self.CAP:self.fail('body_over_cap');return
            if 'data' not in p:
                if self.seen_binary or self.prefix is not None:self.fail('missing_binary_suffix')
                self.nodata+=n
            else:
                if not self.issued:self.fail('unsolicited_binary')
                b=self.binary(p['data']); self.seen_binary=True
                if b is None or len(b)!=n:self.fail('invalid_binary_chunk');return
                self.parts.extend(b)
    def binary(self,s):
        if not isinstance(s,str) or len(s)>4*((self.CAP+2)//3):return None
        try:return base64.b64decode(s,validate=True)
        except ValueError:return None
    async def stream(self):
        try:await self.call('Network.streamResourceContent',{'requestId':self.rid})
        except Exception:self.fail('stream_unavailable')
    def check(self,proof,url):
        self.proof=dict(proof); f,l,r=[proof.get(k) for k in ('frameId','loaderId','requestId')]
        if not self.target:self.fail('target_absent')
        if not self.session:self.fail('session_absent')
        if not self.ack:self.fail('enable_ack_absent')
        if self.ambiguous or self.target!=f or not r or l!=r:self.fail('trace_identity_conflict')
        for name in ('request','response','wire','finish'):
            rows=self.ledger.get((name,r),[])
            if not rows:self.fail(name+'_absent')
            if len(rows)>1:self.fail(name+'_conflict')
        if self.ledger.get(('cache',r)) or self.ledger.get(('failed',r)):self.fail('not_fresh_complete')
        if self.rid and self.rid!=r:self.fail('request_conflict')
        if self.authorized!=url:self.fail('destination_conflict')
        if not self.reasons:
            try:super().check(proof,url)
            except AssertionError:self.fail('raw_metadata_conflict')
        if self.reasons:raise AssertionError('UNVERIFIED: '+','.join(sorted(self.reasons)))
    async def read(self,proof,url):
        if self.task:
            try:await asyncio.wait_for(self.task,4)
            except Exception:self.fail('attach_or_enable_failed')
        if self.worker:
            try:await asyncio.wait_for(self.worker,4)
            except Exception:self.fail('stream_unavailable')
        self.check(proof,url)
        if self.prefix is None:self.fail('binary_prefix_absent')
        elif len(self.prefix)!=self.nodata:self.fail('prefix_length_conflict')
        body=(self.prefix or b'')+self.parts
        if not body or len(body)!=self.size or self.size!=self.expected_size:self.fail('binary_incomplete')
        self.check(proof,url);self.digest=hashlib.sha256(body).hexdigest();return body
    def snapshot(self):
        return {'counts':{**dict.fromkeys(('target','attachSent','enableSent','networkEnabled','request','response','wire','streamSent','streamReply','data','finish'),0),**self.counts},'events':self.events,'target':self.safe(self.target),'session':self.safe(self.session),'sampledFrameLoader':[self.safe(x) for x in getattr(self,'observedIdentity',())],'trace':{k:self.safe(self.proof.get(k)) for k in ('frameId','loaderId','requestId')},'reasons':sorted(self.reasons),'bodySha256':self.digest,'prefixBytes':None if self.prefix is None else len(self.prefix),'suffixBytes':len(self.parts),'dataLengthSum':self.size,'readyVsFirstObserved':'before' if self.ack and self.rid and self.ack<self.ledger['request',self.rid][0] else 'after' if self.ack and self.rid else 'unknown'}
    async def close(self):
        if self.worker and not self.worker.done():self.worker.cancel();await asyncio.gather(self.worker,return_exceptions=True)
        await super().close()
