"""R5 QA decision. No driver, browser entry point, admission, disk writer or network transport."""
import asyncio
from dataclasses import dataclass
from hashlib import sha256
from stream_diagnostic import Channel as R4Channel
from offline_controls import Transport

STAGES = ('navigation', 'commit', 'request', 'response', 'finish')

class Channel(R4Channel):
    def __init__(self, transport, *args):
        if not isinstance(transport, Transport):
            raise TypeError('in-memory worksheet transport required')
        super().__init__(transport, *args)
        self.trace_counts = {}; self.nav_bytes = self.trace_bytes = None
        self.expected = self.observe_again = None
        self.reads = 0; self.sealed = False

    def created(self, event):
        if not self.sealed: super().created(event)

    def message(self, event):
        # Foreign sessions never contribute bytes, multiplicity, or journal pressure.
        if self.sealed or not self.session or event.get('sessionId') != self.session: return
        super().message(event)
        if self.rid:
            for stage in ('wire', 'finish'):
                if len(self.ledger.get((stage, self.rid), ())) > 1: self.fail(stage + '_conflict')

    def trace_stage(self, label, count):
        stage = {'navigation start':'navigation','root commit':'commit','document request':'request',
                 'document response':'response','completed document body':'finish'}[label]
        self.trace_counts[stage] = min(count, 2)  # 2 means two or more
        if count != 1: self.fail('trace_' + stage + ('_absent' if not count else '_conflict'))

    def stream_body(self):
        if self.prefix is None: self.fail('binary_prefix_absent')
        elif len(self.prefix) != self.nodata: self.fail('prefix_length_conflict')
        body = (self.prefix or b'') + self.parts
        if len(body) != self.size or self.size > self.CAP: self.fail('binary_incomplete')
        return body

    async def read(self, proof, url):
        self.reads += 1
        for task, reason in ((self.task, 'attach_or_enable_failed'), (self.worker, 'stream_unavailable')):
            if task:
                try: await asyncio.wait_for(task, 4)
                except Exception: self.fail(reason)
        self.check(proof, url); body = self.stream_body(); self.check(proof, url)
        return body  # observations only; never compute or publish a pre-close digest

@dataclass(frozen=True)
class Decision:
    state: str
    digest: str | None
    reasons: tuple
    counts: tuple
    trace: tuple
    sizes: tuple
    closed: bool
    reads: int

    def document(self):
        # Only numeric observations and fixed stage/reason names cross this boundary.
        return dict(state=self.state, sha256=self.digest, verified=self.state=='VERIFIED',
                    diagnostic=dict(bodySha256=self.digest, reasons=list(self.reasons),
                                    counts=dict(self.counts), trace=dict(self.trace), sizes=dict(self.sizes),
                                    observationClosed=self.closed, readAttempts=self.reads))

async def finalize(c, row, errors):
    """One owner of closure and decision for successful, partial and failed worksheet paths."""
    if c.sealed: raise RuntimeError('already finalized')
    try: await c.close()  # ingress stays live through detach acknowledgement
    except Exception: c.fail('detach_failed')
    else: c.closed = True
    c.sealed = True  # no await from here until the detached snapshot has been projected
    if errors: c.fail('worksheet_errors')
    if c.observe_again is None: c.fail('observation_incomplete')
    else:
        try: c.observe_again()
        except Exception: c.fail('late_navigation_conflict')
    rid = c.proof.get('requestId') or c.rid
    counts = {k:len(c.ledger.get((k,rid), ())) for k in ('request','response','wire','finish','data')}
    for stage in ('request','response','wire','finish'):
        n = counts[stage]
        if n != 1: c.fail(stage + ('_absent' if not n else '_conflict'))
    if not c.proof: c.fail('trace_identity_unbound')
    else:
        try: c.check(c.proof, c.authorized)  # re-run real raw metadata/identity reconciliation AFTER close
        except AssertionError: pass  # R4.check records the exact reason before raising
    for k in ('target','attachSent','enableSent','networkEnabled','streamSent','streamReply'):
        counts[k] = c.counts[k]
        if counts[k] != 1: c.fail(k + ('_absent' if not counts[k] else '_conflict'))
    if any(c.trace_counts.get(s) != 1 for s in STAGES): c.fail('trace_incomplete')
    body = c.stream_body()
    sizes = dict(navigation=c.nav_bytes, trace=c.trace_bytes, stream=len(body), declared=c.size,
                 prefix=None if c.prefix is None else len(c.prefix), suffix=len(c.parts))
    independent = (c.nav_bytes, c.trace_bytes, len(body), c.size)
    if not all(type(n) is int and 0 <= n <= c.CAP for n in independent) or len(set(independent)) != 1:
        c.fail('observed_lengths_inconsistent')
    if c.reads != 1 or not isinstance(c.expected, bytes): c.fail('read_not_established')
    reasons = tuple(sorted(c.reasons)); digest = None
    if reasons: state = 'UNVERIFIED'
    else:
        digest = sha256(body).hexdigest()
        state = 'VERIFIED' if body == c.expected else 'MISMATCH'
        if state == 'MISMATCH': reasons = ('package_bytes_differ',)
    decision = Decision(state, digest, reasons, tuple(counts.items()),
                        tuple((k,c.trace_counts.get(k)) for k in STAGES), tuple(sizes.items()), c.closed, c.reads)
    row['documents']['contact'] = decision.document()
    row['ok'] = state == 'VERIFIED'
    row['error'] = '' if state == 'VERIFIED' else 'see structured diagnostic'

def project(mode, result, frozen):
    # Consume the finalized document; do not consult R4's provisional ok, IDs or body receipt.
    d = result.get('documents',{}).get('contact',{}); diag=d.get('diagnostic',{})
    state=d.get('state','UNVERIFIED'); digest=d.get('sha256')
    verified = (state=='VERIFIED' and d.get('verified') is True and diag.get('observationClosed') is True
                and diag.get('reasons')==[] and digest==diag.get('bodySha256')==frozen)
    return dict(case=mode,state=state,sha256=digest,diagnostic=diag,firstResponseVerified=verified,
                sourceVerified=result.get('documents',{}).get('source',{}).get('verified') is True,
                noteEditObserved=result.get('handoff',{}).get('editedNoteRetained') is True,
                gestureRunnerOK=verified,firstDocument={},error='' if verified else 'see structured diagnostic')
