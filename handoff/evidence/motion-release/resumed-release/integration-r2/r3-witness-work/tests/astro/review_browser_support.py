"""Local-only fixture helpers. The shared lock is coordination, never a data input."""
import os, time
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
CHROME_ARGS = ['--disable-background-networking','--disable-sync','--no-first-run','--no-proxy-server',
               '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost']

def origin(port):
    if not 49152 <= port <= 65535:
        raise ValueError('Isolated review requires a high loopback port (49152–65535).')
    return f'http://127.0.0.1:{port}'

@contextmanager
def browser_lock(path, timeout=180):
    # Existing R2 lock: first byte, exclusive, do not modify or truncate it.
    with Path(path).open('r+b') as lock:
        if os.name=='nt':
            import msvcrt
            acquire=lambda: msvcrt.locking(lock.fileno(),msvcrt.LK_NBLCK,1)
            release=lambda: msvcrt.locking(lock.fileno(),msvcrt.LK_UNLCK,1)
        else:
            import fcntl
            acquire=lambda: fcntl.lockf(lock,fcntl.LOCK_EX|fcntl.LOCK_NB,1)
            release=lambda: fcntl.lockf(lock,fcntl.LOCK_UN,1)
        deadline=time.monotonic()+timeout
        while True:
            try: lock.seek(0); acquire(); break
            except OSError:
                if time.monotonic()>=deadline:raise TimeoutError('Shared browser lab is busy')
                time.sleep(.25)
        print('Exclusive browser lab lock acquired',flush=True)
        try:yield
        finally:lock.seek(0);release()

async def guard(ctx, base, blocked, before=None):
    async def route(req):
        url=urlsplit(req.request.url)
        if url.scheme+'://'+url.netloc!=base:
            blocked.append({'method':req.request.method,'host':url.hostname});return await req.abort()
        if before and await before(req):return
        if req.request.method not in ('GET','HEAD'):
            blocked.append({'method':req.request.method,'path':url.path});return await req.abort()
        await req.continue_()
    await ctx.route('**/*',route)
    await ctx.route_web_socket('**/*',lambda ws:ws.close())
