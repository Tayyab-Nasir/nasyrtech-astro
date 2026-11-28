"""NT-ASTRO-1128. Windows Python 3.12+, stdlib only. Read-only; JSON to stdout.
Exit 2 = capacity HOLD; 0 = space estimate only (never permission to build);
1 = stale/unreadable input. Run with -I -B -S. No shell, npm, Git or network.
"""
import ctypes as c
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import stat
import sys
import time

M = 1 << 20
ROOT = Path('C:/Users/Asus/NasyrTech/Astro-Migration')
SITE = ROOT / 'motion-integration'
HAND = ROOT / 'evidence/motion-release/handoff-review/resumed-release/clean-handoff'
REV = '048d12980ee8e27a6464d7ff27761f911294d46f'
BUILD = '459d6acdbbcbbe07970eb115c1d200e87c613a09a615148f56784586a3faf3b3'
START = time.monotonic()


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def checked(p):
    for q in (*reversed(p.parents), p):
        s = q.lstat()
        require(not (s.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT), 'reparse point refused')
    return s


def small(p, cap):
    s = checked(p)
    require(stat.S_ISREG(s.st_mode) and 0 < s.st_size <= cap, 'input outside size/type bounds')
    with p.open('rb') as f:
        b = f.read(cap + 1)
    require(len(b) == s.st_size, 'input changed')
    return b


def volumes():
    k = c.windll.kernel32
    local = (2, 3, 6)  # removable, fixed, RAM; never probe a remote drive
    mounts, unmounted = [], 0
    for guid in os.listvolumes():
        if k.GetDriveTypeW(guid) not in local:
            continue
        paths = os.listmounts(guid)
        if not paths:
            unmounted += 1
            continue
        flags, sectors, bps, clusters, total_clusters = [c.c_uint32() for _ in range(5)]
        a, total, free = [c.c_uint64() for _ in range(3)]
        for ok in (k.GetVolumeInformationW(guid, None, 0, None, None, c.byref(flags), None, 0),
                   k.GetDiskFreeSpaceExW(guid, c.byref(a), c.byref(total), c.byref(free)),
                   k.GetDiskFreeSpaceW(guid, c.byref(sectors), c.byref(bps), c.byref(clusters), c.byref(total_clusters))):
            if not ok:
                raise OSError('local mounted volume metadata unavailable')
        mounts.append(dict(driveRoots=[s for s in paths if len(s) == 3 and s[1] == ':'],
                           directoryMounts=sum(len(s) != 3 for s in paths), readOnly=bool(flags.value & 0x80000),
                           availableToCaller=a.value, clusterBytes=sectors.value * bps.value))
    return mounts, unmounted


def ceil_unit(n, unit):
    return (n + unit - 1) // unit * unit


def release(cluster):
    dist = SITE / 'dist'
    rp = dist / 'server/local-preview.json'
    r = json.loads(small(rp, 32768))
    require((r['sourceRevision'], r['buildId'], r['sourceDirtyAtBuild']) == (REV, BUILD, False), 'wrong or dirty build receipt')
    artifact = {k:r[k] for k in ('clientTree','workerSha256','migrations','wranglerSha256')}
    require(hashlib.sha256(json.dumps(artifact, separators=(',', ':')).encode()).hexdigest() == BUILD, 'receipt digest mismatch')
    result = {}
    for name, path, tree in [('client', dist/'client', True), ('migrations', dist/'server/drizzle', True),
                              ('worker', dist/'server/index.js', False), ('config', dist/'server/wrangler.json', False),
                              ('receipt', rp, False)]:
        s = checked(path)
        stack = [(path, s, 0)]
        count = size = rounded = seen = 0
        while stack:
            p, s, depth = stack.pop()
            require(time.monotonic()-START < 30 and depth < 24 and not s.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT, 'release traversal guard')
            if stat.S_ISDIR(s.st_mode):
                require(tree and (name != 'migrations' or depth == 0), 'unexpected output directory')
                with os.scandir(p) as items:
                    for e in items:
                        seen += 1
                        require(seen <= 2500 and (not e.name.startswith('.') or (name == 'client' and depth == 0 and e.name == '.assetsignore' and e.is_file(follow_symlinks=False))), 'unexpected/oversize release tree')
                        stack.append((Path(e.path), e.stat(follow_symlinks=False), depth+1))
            else:
                require(stat.S_ISREG(s.st_mode) and (name != 'migrations' or p.suffix == '.sql'), 'unexpected output type')
                count += 1; size += s.st_size; rounded += ceil_unit(s.st_size, cluster)
        result[name] = dict(files=count, logicalBytes=size, clusterRoundedBytes=rounded)
    require(result['client']['files'] == r['clientTree']['count'] and result['migrations']['files'] == r['migrations']['count'], 'release count mismatch')
    return result


def run():
    require(os.name == 'nt' and hasattr(os, 'listvolumes'), 'requires Windows Python 3.12+')
    mounts, unmounted = volumes()
    cv, = (m for m in mounts if 'C:\\' in m['driveRoots'])
    require(not cv['readOnly'] and cv['clusterBytes'] > 0, 'C: not eligible')
    g = json.loads(small(HAND/'install-gate.json', 192*1024))
    ix = json.loads(small(HAND/'cache-index-proof.json', 16384))
    lock = small(SITE/'package-lock.json', 2*M).replace(b'\r\n', b'\n')
    require(hashlib.sha256(lock).hexdigest() == g['lockSha256'], 'receipt not applicable to current canonical lock')
    sample = g['sample']; dep = sum(x['regularFilePayloadBytes'] for x in sample)
    required = sum(x['regularFilePayloadBytes'] for x in sample if not x['optional'])
    require(dep == g['sampledWindowsTarRegularPayloadBytes'] and required == g['sampledNonoptionalTarRegularPayloadBytes'] and
            len({x['lockedPath'] for x in sample}) == len(sample) == ix['eligible'] == g['eligibleLockEntries'] == 671 and
            len(ix['exceptions']) + ix['matching'] == ix['eligible'] and not g['missingContentEntries'], 'receipt totals mismatch')
    parts = release(cv['clusterBytes'])
    output = sum(v['logicalBytes'] for v in parts.values()); alloc = sum(v['clusterRoundedBytes'] for v in parts.values())
    base = g['logicalBytesOwnedAtPreflight']; cap = g['maxExtraStorageBytes']; floor = g['minimumFreeBytes']; free = cv['availableToCaller']
    require((cap, floor) == (850*M, 1280*M), 'quota policy mismatch')
    disk = max(0, free-floor); quota = max(0, cap-base)
    largest2 = sum(sorted((x['regularFilePayloadBytes'] for x in sample), reverse=True)[:2])
    # Conservative engineering allowances, NOT measured npm high water. No cache copy.
    slack = ceil_unit((dep+3)//4, M)  # small files, dirs, shims and lifecycle artifacts
    scratch = ceil_unit(max(alloc, largest2), M)  # largest two native packages OR an extra staging output
    advance = 32*M  # git update/evidence allowance; verify real growth before installation
    peak = dep + alloc + slack + scratch + advance
    # Round the overall grant upwards; never subtract existing checkout from free space twice.
    grant = ceil_unit(base+peak, 64*M)
    return dict(utc=dt.datetime.now(dt.timezone.utc).isoformat(), target=REV, receiptBuildId=BUILD,
                volumes=mounts, otherLocalVolumesWithoutMountPath=unmounted,
                correctedLockCanonicalSha256=g['lockSha256'], cacheIndexMatched=ix['matching'],cacheIndexEligible=ix['eligible'],
                priorOwnedCharge=base, currentCap=cap, reserve=floor, capRemainingAtPriorGate=quota,
                usableAboveReserveNow=disk, effectiveAtMost=min(disk, quota), minimumNonoptionalTar=required, defaultTar=dep,
                outputParts=parts, outputLogical=output, outputClusterRounded=alloc,
                defaultPlusIsolatedOutputLogical=dep+output, twoLargestTar=largest2,
                allocationAndLifecycleAllowance=slack, temporaryAllowance=scratch, revisionAndEvidenceAllowance=advance,
                newWritesPlanningPeak=peak, totalIncludingPriorCharge=base+peak, suggestedTotalGrant=grant,
                increaseOver850=grant-cap, newWritesAtRoundedGrant=grant-base,
                targetFreeWithExistingCheckout=floor+grant-base, extraFreeNeededNow=max(0, floor+grant-base-free),
                decision='HOLD' if base+peak>cap or peak>disk else 'SPACE_ONLY_REVIEW')


if __name__ == '__main__':
    try:
        data = run(); print(json.dumps(data, indent=2)); sys.exit(2 if data['decision']=='HOLD' else 0)
    except (OSError, ValueError, KeyError, TypeError, RuntimeError) as e:
        print('HOLD: incomplete or stale measurement:', e, file=sys.stderr); sys.exit(1)
