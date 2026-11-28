# NT-ASTRO-1128 · Original React/Vite reference, separate-site QA

**Visitor endpoint:** `http://127.0.0.1:4873/` · **Handed-off session:** `proc_d8b840db68b3` (see `handoff.json`). The native Cloudflare Assets router and the original built Worker serve the content-addressed package below. No Vite dev server, proxy to the published site, or sibling checkout's `dist` is involved. No Astro implementation, public deployment, browser run, or performance result is part of this delivery.

## Exact identities

| Item | Identity |
|---|---|
| Independent source | `C:\Users\Asus\NasyrTech\Astro-Migration\reference\92e3337` |
| Source commit / tree | `92e33375410cece68bb5a7cb776e7bf1292bd0d8` / `aa19a711a5ab14a130700342360126bb138d6398` (1,551 tracked paths; upstream Git object tree agrees; clean, no remotes) |
| Lock Git blob / SHA-256 | `8f3aa69ec80aa3ff256ae8a355cb03c70aed497e` / `168512771b8bdc51b54ebfd91e7be435af8e5b0a0c1c78f942d8af1b3264654a` |
| **Release package SHA-256** | **`71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5`** |
| Stash (relative to independent source) | `.sites-runtime\reference-qa\stash\71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5\dist` |
| Homepage decoded visitor SHA-256 | `e3c50da75bdacbeb201c356e61f8e1edd4b0fa26483e8dd299984f81459158aa` |
| Entry JS | `/assets/index-MktSy_r5.js`, local SHA-256 `9a7916461e0c7b8e602aec05bbd1ea3dc781425039f34abc9df927098125aa9b` |
| Stylesheet | `/assets/index-DCHmJTcb.css`, SHA-256 `c674b15c84ce5bc14816d17343769b0b9a91b26ed534c847e2d9d9dff8be2eb3` |

`package.json` here is the **QA receipt**, not the application's npm manifest. `package-files.json` covers all **802 files / 192,872,197 bytes**, including 770 client files and the server. The package digest hashes sorted path-digest, size and content-digest records (full recipe in `package.json`). All packaged files are OS-read-only; no reparse links to an external asset/config directory are allowed. This is tamper-evident local storage, not a claim that an administrator cannot change files. Always verify the seal before a benchmark.

## What was actually compared

| Check | Result | Scope |
|---|---:|---|
| Canonical visitor GETs | **178/178 HTTP 200, byte-identical to sealed source-build HTML, expected production canonical** | Actual loopback endpoint. 12 top-level, 92 services, 41 regions, 24 case studies, 9 resources. The packaged manifest and retained current public sitemap have the same route set. |
| Retained current public HTML | **98/98 match after removing precisely one terminal Cloudflare edge script; 0 raw HTML matches, 0 material mismatches** | Direct public observations already made November 28, 2026, 05:40–05:43 UTC. Only the ray (twice) and timestamp vary in the pinned script template. No whitespace, line endings, verification metadata, markup or bundle URLs normalized. |
| Remaining current public HTML | **80/178 not directly read back** | None is labeled present-day live byte parity. All 80 are byte-identical to their earlier production-verified HTML after substituting only exact entry/preload bundle URLs back to their prior names in memory. This is historical corroboration, not a current live fetch. |
| Robots + sitemaps | **4/4 byte-exact** against retained current production responses | `/robots.txt`; sitemap 178 entries; services 93; service areas 42. Subset sitemaps contain their directory entries and are not added to the canonical total. |
| Compiled assets | **23/23** visitor bytes equal sealed files | All 13 JS, 3 CSS and 7 WOFF2 files. Current public documents identify the bundle filenames; this run did **not** fetch current public JS/CSS/font bodies. The entry CSS also matches a prior production byte receipt. |
| Media and public downloads | **20/20** visitor bytes equal the sealed files | 18 also equal their unchanged frozen R2 file hashes. The other two, the newly published sports-club cover and workbook, equal the recorded **current** production byte hashes in `preflight/editorial-delta-red-before-adoption.json`. No new media fetch from production. |
| Other visitor checks | **226/226** ordinary local responses match disk, plus original Worker **308** and sealed **404** | 178 HTML, 4 SEO, 23 compiled assets, 20 media/downloads and the generated route manifest. The Worker-only `/game-brief/` alias was not followed. |

The homepage's protected verification values match the previously observed public homepage; the receipt exposes no values. No cookies, response/request-header dumps, raw public HTML, or provider credentials are in the evidence. The earlier 77-document exploratory capture is retained separately; it is a subset of the 98 and is not added to those counts. Public collection stopped on the founder's instruction. All replay entry points are loopback-only; no further live readback is needed for this handoff.

**Change from historical R2, not an Astro change:** one canonical was added (`/resources/sports-club-website-redesign/`), none removed. Of the prior 177 canonicals, 176 hash back to the prior production-verified page after only exact script/link URL substitution; `/resources/` has the expected editorial listing change. Ten hashed JS filenames changed, including the entry and page chunks. The old and new packages share 577 client files at exactly the same path and SHA-256. Do not use R2's `:4870` or old measurements as this package's identity. No previously frozen evidence was modified.

## Build provenance and isolation

- Built the original pinned npm `build` pipeline: both TypeScript checks, Vite production client and Worker build, tracked prerender, tracked secret gate (exit 0). It produced 178 prerendered pages plus a unique 404. The Worker/asset/D1 configuration and hosting metadata were present in tracked source; **no build stubs or borrowed release/config/variable files were needed**.
- Reused the exact-lock dependency provider read-only, as requested: private `node_modules` root with only package junctions, private mutable caches. All 440 installed package versions/integrities agree with the lock; all 440 cached npm archives were rehashed against their registry SRI **offline**, without a second install. Eighteen installed critical compiler/runtime files match members of those verified archives. Node v24.18.0, Vite 7.3.7, Wrangler 4.154.0; actual Wrangler-nested Miniflare `5.20261023.1-beta` and workerd `1.20261023.1`. `source-dependencies.json` and `dependency-integrity.json` distinguish the root and Wrangler-nested versions. Restart refuses lock/runtime fingerprint drift.
- A fresh Windows checkout converted seven unchanged plaintext downloads/captions to CRLF. Only those seven were staged from their **tracked Git blobs** with the unique line-ending representation that reproduces each frozen release SHA-256. One VTT retains CRLF on its first two lines. This altered no tracked source, HTML, bundle, SEO or media binary. Inputs and two-revision blob IDs are in `packaging-inputs.json`; the preliminary pure-checkout seal is retained in `build-attempts/`, not served. Unchanged files are hardlinked **between these two read-only private stashes** to avoid a second large copy; neither points into another checkout.
- The listener uses the actual packaged JS modules and the Wrangler-derived Assets binding, worker-first routes, and `404-page` handler. Only ASSETS and an isolated D1 are bound; the D1 identifier is the tracked local placeholder. All 11 tracked SQL migrations applied in the private `reference\92e3337\.sites-runtime\reference-qa\d1-state`. Local read-only SQLite and the binding agree; leads, sessions, bookings, notifications, and site counts were all zero at verification. Worker outbound is denied, Node network is loopback-only, control-plane metadata/telemetry disabled, tool home private, environment allowlisted. No nonpublic production/customer records or credentials were read. This is a source-faithful visitor reference, not a live-provider behavior test.

## Restart or verify (Windows PowerShell)

```powershell
Set-Location 'C:\Users\Asus\NasyrTech\Astro-Migration\evidence\current-reference'
.\reference.cmd seal     # offline: complete package and pinned toolchain
.\reference.cmd start    # foreground; only if this reference is stopped
# In a separate terminal in the same directory:
.\reference.cmd check    # local GETs, compares to saved receipts; no public calls
```

`start` deliberately refuses an occupied `:4873`, never kills a process, never falls back to another port and never rebuilds. A successful foreground launch prints `READY http://127.0.0.1:4873`. Stop only this foreground launcher with Ctrl+C (or only the handed-off Hermes process); never touch `:4870`/`:4871`. `negative-controls.json` records verified refusal without replacement. `restart-identity.json` records an actual stop/start and the matching visitor hashes on the new native listener. No public registry, Git remote, deployment, or public connection is required to restart. The parent should block browser non-loopback requests, analytics/API paths and mutating methods when doing separate future visual/performance work; none was run here.

**Receipts:** `identity.json`, `visitor-requests.jsonl`, `historical-triangulation.json`, `live.jsonl` (closed capture), `package.json`, `package-files.json`, `runtime.json` (last successful startup), `restart-identity.json`, `dependency-integrity.json`, `packaging-inputs.json`, `evidence-seal.json`. Use `python -B seal_evidence.py --check` for the fixed evidence seal. Operational last-start and last-port-preflight files intentionally change on future restarts and are excluded from that evidence seal.
