"""Passive, per-target Chromium Network session. No target suspension or URL body API."""
import asyncio
import base64
import json


class NativeBodyChannel:
    def __init__(self, cd, existing, context):
        self.cd, self.existing, self.context = cd, existing, context
        self.target = self.session = self.task = None
        self.ambiguous = False
        self.n = 0
        self.pending, self.documents, self.wire = {}, [], []
        cd.on('Target.targetCreated', self.created)
        cd.on('Target.receivedMessageFromTarget', self.message)

    def created(self, event):
        t = event['targetInfo']; tid = t['targetId']
        if t.get('type') != 'page' or tid in self.existing or t.get('browserContextId') != self.context: return
        if self.target is not None:
            self.ambiguous = True
            return
        self.target = tid
        self.task = asyncio.create_task(self.attach())

    async def attach(self):
        # Manual legacy envelope is intentional: CDPSession.send has no flattened
        # sessionId argument. Neither discovery nor attachToTarget pauses a target.
        self.session = (await self.cd.send('Target.attachToTarget', {'targetId':self.target, 'flatten':False}))['sessionId']
        await self.call('Network.enable', {})

    async def call(self, method, params):
        self.n += 1; ident = self.n
        future = self.pending[ident] = asyncio.get_running_loop().create_future()
        try:
            await self.cd.send('Target.sendMessageToTarget', {'sessionId':self.session, 'message':json.dumps({'id':ident,'method':method,'params':params})})
            reply = await asyncio.wait_for(future, 3)
            if 'error' in reply: raise RuntimeError(reply['error'].get('message','CDP error'))
            return reply['result']
        finally: self.pending.pop(ident, None)

    def message(self, event):
        if not self.session or event.get('sessionId') != self.session: return
        if event.get('targetId', self.target) != self.target:
            self.ambiguous = True
            return
        m = json.loads(event['message'])
        if 'id' in m:
            f = self.pending.get(m['id'])
            if f is not None and not f.done(): f.set_result(m)
            return
        name, p = m['method'], m.get('params', {})
        if name == 'Network.responseReceivedExtraInfo':
            self.wire.append((p.get('requestId'),p.get('statusCode')))
        elif p.get('type') == 'Document' and name in ('Network.requestWillBeSent','Network.responseReceived'):
            response = name == 'Network.responseReceived'; data = p.get('response' if response else 'request', {})
            direct = (data.get('status') == 200 and data.get('mimeType') == 'text/html' and not any(data.get(k) for k in ('fromDiskCache','fromServiceWorker','fromPrefetchCache'))) if response else (data.get('method') == 'GET' and 'redirectResponse' not in p)
            self.documents.append((response,p.get('frameId'),p.get('loaderId'),p.get('requestId'),data.get('url'),direct))

    def check(self, proof, url):
        frame, loader, rid = (proof[k] for k in ('frameId','loaderId','requestId'))
        assert self.target == frame and self.session and not self.ambiguous, 'UNVERIFIED: ambiguous native target/session'
        rows = [r for r in self.documents if r[1] in (frame,None) or r[3]==rid]
        assert rows == [(response,frame,loader,rid,url,True) for response in (False, True)], 'UNVERIFIED: missing, redirected or conflicting raw document request/response ID'
        assert [status for req,status in self.wire if req==rid] == [200], 'UNVERIFIED: missing/ambiguous wire status or non-200 (including 304)'

    async def read(self, proof, url):
        try:
            assert self.task is not None, 'no passive popup attachment'
            await asyncio.wait_for(self.task, 4)
            self.check(proof, url)
            result = await self.call('Network.getResponseBody', {'requestId':proof['requestId']})
            assert type(result.get('base64Encoded')) is bool and isinstance(result.get('body'),str) and result['body'], 'empty or absent body'
            # Text can have been decoded/substituted by Chrome. Do not recreate
            # purported original bytes by re-encoding it.
            assert result['base64Encoded'], 'only decoded text available, not original bytes'
            body = base64.b64decode(result['body'],validate=True)
            self.check(proof, url)
            return body
        except Exception as ex:
            raise AssertionError('UNVERIFIED: first native response body unavailable: '+str(ex)) from ex

    async def close(self):
        if self.task is not None:
            if not self.task.done(): self.task.cancel()
            await asyncio.gather(self.task,return_exceptions=True)
        await self.cd.detach()
