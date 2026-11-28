"""Verify an offline Sites archive, boot it, then restore v94 on the same loopback URL."""
import argparse
import hashlib
import json
import os
import subprocess
import tarfile
import time
from pathlib import Path, PurePosixPath
from threading import Event, Thread
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, build_opener

ROOT = Path(__file__).resolve().parents[2]


def digest(stream):
    return hashlib.file_digest(stream, 'sha256').hexdigest()


def stage_archive(archive, stage):
    stage.mkdir(parents=True, exist_ok=True)
    expected = {p.relative_to(ROOT/'dist').as_posix(): p for p in (ROOT/'dist/client').rglob('*') if p.is_file()}
    expected.update({'.openai/'+p.relative_to(ROOT).as_posix(): p for p in (ROOT/'drizzle').rglob('*') if p.is_file()})
    expected['.openai/hosting.json'] = ROOT/'.openai/hosting.json'
    expected['server/index.js'] = ROOT/'dist/server/index.js'
    seen = set()
    with tarfile.open(archive, 'r|gz') as tar:
        for member in tar:
            name = member.name
            path = PurePosixPath(name)
            assert not path.is_absolute() and '..' not in path.parts and path.parts[0] in ('client','server','.openai')
            if member.isdir():
                continue
            assert member.isfile() and name not in seen and (name in expected or name=='server/wrangler.json'), name
            seen.add(name)
            dest = stage.joinpath(*path.parts)
            dest.parent.mkdir(parents=True, exist_ok=True)
            stream = tar.extractfile(member)
            if name == 'server/wrangler.json':
                contents = stream.read()
                config = json.loads(contents)
                assert config['name']=='nasyrtech' and config['vars']=={} and config['main']=='index.js'
                local = json.loads((ROOT/'dist/server/wrangler.json').read_text())
                assert config['assets']==local['assets'] and config['d1_databases'][0]['binding']=='DB'
                dest.write_bytes(contents)
                continue
            with expected[name].open('rb') as reviewed:
                assert digest(stream)==digest(reviewed), name
            if dest.exists():
                with dest.open('rb') as staged, expected[name].open('rb') as reviewed:
                    assert digest(staged)==digest(reviewed), name
            else:
                os.link(expected[name], dest)
    assert seen == set(expected)|{'server/wrangler.json'}
    with archive.open('rb') as stream:
        return {'archiveSha256':digest(stream), 'verifiedFiles':len(seen),
                'clientFiles':sum(p.startswith('client/') for p in seen)}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def boot(dist, port):
    with (dist/'client/index.html').open('rb') as stream:
        home = digest(stream)
    opener = build_opener(NoRedirect())
    origin = f'http://127.0.0.1:{port}'
    process = subprocess.Popen(['node', 'tests/astro/reference-preview.mjs', str(dist), str(port)],
                               cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    ready = Event()
    messages = []
    def read_output():
        for line in process.stdout:
            messages.append(line.decode(errors='replace').strip())
            if f'Ready at {origin} ' in messages[-1]:
                ready.set()
    monitor = Thread(target=read_output,daemon=True)
    monitor.start()
    try:
        deadline = time.monotonic()+30
        while time.monotonic()<deadline:
            if process.poll() is not None:
                raise RuntimeError(' '.join(messages)[-1800:])
            if not ready.wait(.25):
                continue
            try:
                with opener.open(origin+'/', timeout=2) as response:
                    assert response.status == 200 and digest(response)==home
                break
            except URLError:
                time.sleep(.25)
        else:
            raise TimeoutError('Worker did not serve its expected home page')
        checks = {}
        for path in ('/services/workflow-automation/','/first-workflow','/assistant-inbox','/assistant-inbox/',
                     '/api/assistant/admin/leads','/__release_missing__/','/api/assistant/config'):
            try:
                response = opener.open(origin+path, timeout=5)
            except HTTPError as error:
                response = error
            with response:
                checks[path] = {'status':response.status}
                if path=='/api/assistant/config':
                    config = json.load(response)
                    assert config['leadCapture'] and not any(config[k] for k in ('aiAvailable','emailConnected','calendarConnected'))
                elif path=='/assistant-inbox/':
                    assert 'noindex' in response.headers['X-Robots-Tag']
                    assert 'no-store' in response.headers['Cache-Control']
                elif response.status in (301,302,307,308):
                    checks[path]['location']=response.headers['Location']
        assert checks['/services/workflow-automation/']['status']==200 and checks['/__release_missing__/']['status']==404
        assert checks['/first-workflow']['status'] in (301,302,307,308)
        assert checks['/assistant-inbox']=={'status':308,'location':'/assistant-inbox/'}
        assert checks['/assistant-inbox/']['status']==200
        assert checks['/api/assistant/admin/leads']['status'] in (401,403)
        return {'homeSha256':home,'checks':checks}
    finally:
        # On Windows terminate this invocation and its child workerd processes only.
        if os.name=='nt' and process.poll() is None:
            subprocess.run(['taskkill','/PID',str(process.pid),'/T','/F'],capture_output=True,check=True)
        elif process.poll() is None:
            process.terminate()
        process.wait(timeout=12)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path,required=True)
    parser.add_argument('--reference',type=Path,required=True)
    parser.add_argument('--stage',type=Path,default=ROOT/'.astro-evidence/release-qa')
    parser.add_argument('--port',type=int,default=51993)
    parser.add_argument('--output',type=Path,default=ROOT/'.astro-evidence/rollback.json')
    args = parser.parse_args()
    assert 49152<=args.port<=65535
    result = stage_archive(args.archive,args.stage)
    baseline_config = json.loads((args.reference/'server/wrangler.json').read_bytes())
    release_config = json.loads((args.stage/'server/wrangler.json').read_bytes())
    required_fields = ('name','main','compatibility_date','compatibility_flags','assets','d1_databases',
                       'vars','no_bundle','observability','upload_source_maps')
    assert all(baseline_config[key]==release_config[key] for key in required_fields)
    result['checkedDeploymentSettings'] = list(required_fields)
    for label,dist in [('astro',args.stage),('restoredV94',args.reference)]:
        result[label] = boot(dist,args.port)
    assert result['astro']['checks']==result['restoredV94']['checks']
    result['port'] = args.port
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result,indent=2))
