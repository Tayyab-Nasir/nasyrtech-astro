"""Local input/output boundaries and frozen ASTRA-R2 identifiers; no network I/O."""
import hashlib
import json
import os
import re
from pathlib import Path, PurePosixPath
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent
R2 = ROOT.parent / 'astra-r2'
LAB = R2 / 'lab' / 'original'
PAR = R2 / 'parity'
PIN = '489e9e5a6b215e46681e12291896b157466498cf'
SEAL = 'b137425a9ae9c974fa3e57ecfcb7f7f1901b064fe7eb4507f0b6699e4fb9c808'
CSV_HASH = '876f8d2fe45d3986bcb9c84514f0a7e3bc74c6708e99d8336b854542f9ede726'
ROUTES = {'home':'/', 'workflow':'/services/workflow-automation/', 'pricing':'/pricing/', 'contact':'/contact/', 'cdrc':'/case-studies/cdrc/', 'toronto':'/service-areas/toronto/'}


def local(p):
    if str(p).startswith(('//', '\\\\')) or '://' in str(p):
        raise ValueError('A local filesystem path is required')
    resolved = Path(p).resolve()
    if str(resolved).startswith(('//', '\\\\')):
        raise ValueError('Network filesystem paths are not supported')
    return resolved


def output(p, inputs=()):
    p = local(p)
    if ROOT not in p.parents or any(p == r or r in p.parents for r in map(local, inputs)):
        raise ValueError('Output must be a new folder below review-tools and outside inputs')
    p.mkdir(parents=True, exist_ok=False)
    return p


def sha(p):
    h = hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda: f.read(1048576), b''):
            h.update(b)
    return h.hexdigest()


def readj(p):
    return json.loads(p.read_bytes())


def writej(p, obj):
    p.write_text(json.dumps(obj, indent=2, ensure_ascii=False, sort_keys=True, allow_nan=False)+'\n', encoding='utf-8')


def relative_name(s):
    if not isinstance(s, str) or not s or '\\' in s or ':' in s or '\x00' in s or s.startswith('/') or any(i in ('', '.', '..') for i in s.split('/')):
        raise ValueError('Unsafe or ambiguous relative filename: '+repr(s))
    return s


def inside(root, rel):
    p = root.joinpath(*PurePosixPath(relative_name(rel)).parts).resolve()
    if root not in p.parents:
        raise ValueError('Input escapes its declared root: '+rel)
    return p


def href(p, folder):
    try:
        return quote(Path(os.path.relpath(p, folder)).as_posix(), safe='/-.~')
    except ValueError:  # Different Windows drives.
        return p.as_uri()


def ishash(value):
    return isinstance(value, str) and bool(re.fullmatch('[a-f0-9]{64}', value))
