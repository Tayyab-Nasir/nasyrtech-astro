# Reproduce the ASTRA-R2 parity receipt

Start with **`REPORT.md`** for findings and **`reports/run-summary.json`** for machine-readable outcomes. This directory contains auditor tooling and evidence, not an Astro application. Do not deploy it.

`python3 -B verify_delivery.py` verifies the SHA-256 handoff manifest without writing or fetching anything. Its manifest pins the shipped reports, scripts and individual page snapshots. `reports/fresh-capture.json` ties the first, non-overwriting capture commands to their original output files; the separately timestamped `reports/command-log.json` is the final qualification/replay of that new receipt, not an import of any earlier parity report.

## Commands (Python 3.10+ stdlib; verified with the recorded interpreter)

From this directory, with the original packaged local Worker already listening on `127.0.0.1:4870`:

```sh
python3 -B verify.py self-test
python3 -B run_audit.py
```

`run_audit.py` verifies the existing sealed receipt, rebuilds public field inventories, runs the actual verifier against safe independent mutated files, then compares the unchanged original with the frozen golden. Each command, timestamp, stdout/stderr and exit code is written to `reports/command-log.json`. The expected negative *verifier* exits 1; the *negative-control harness* exits 0 only when the required signals were found and originals are intact. There is no automatic acceptance from comparing the original to itself.

To rebuild an independent baseline without deleting or changing the delivered golden, choose a **new** lowercase label:

```sh
python3 -B fresh_run.py --label independent-review-01
```

Only the audit scripts are copied to `reruns/<label>/`. The child independently freezes the original checkout and compiled file hashes, validates against the earlier **preflight ledger**, captures HTTP and semantic snapshots, seals them, and runs both controls. An existing label is refused. `python3 -B fresh_run.py --smoke` tests that launcher and its isolated guards without another HTTP pass. The original `golden/` refuses replacement. Replays refresh their own reports; shipped file checksums refer to the handoff at delivery time.

When the actual packaged candidate is listening, from any working directory:

```sh
python3 -B "C:/Users/Asus/NasyrTech/Astro-Migration/evidence/astra-r2/parity/verify.py" compare --dist "C:/Users/Asus/NasyrTech/Astro-Migration/site/dist/client" --port 4871 --report candidate.json
```

`compare` defaults also point to exactly that candidate folder/port. Exit 0 = exact audited contract, 1 = mismatch, 2 = missing/invalid prerequisites. Baseline/action outputs stay here; original port, candidate port, output basenames and writable root are restricted. Non-HTML differences are strict forensic findings, not a demand to carry obsolete React bundles into Astro: approve and document legitimate implementation-only differences separately from immutable public media, fonts, downloads and credit obligations. No auto-waiver exists.

## What the evidence contains

- `golden/freeze.json`, `build-files.json`, `source-files.json`: pinned clean Git commit, production-preflight SHA reconciliation, sizes and SHA-256 of every public compiled artifact, plus the editable public-source receipts. `golden/seal.json` anchors the metadata and the 178 per-page snapshot checksums in `golden/pages-index.json`. SHA seals detect changes; they are not digital signatures.
- `golden/pages/**/*.json.gz`: UTF-8 JSON, gzip-compressed. Keys include `title`, `meta`, `canonical`, parsed `jsonld`, `copy` (accessible reading order), `visible_copy` (initial visible source text), `verbatim_body_text` (decoded body text, including decorative/SR text, without whitespace normalization), `animated_words` (SR/first/second rows), heading/link/control labels, raw href/query/hash, media attrs/crops and credit blocks. Raw HTML byte hashes are separate. This is public SSR source, not an interaction or screenshot test.
- `golden/runtime.json`: method, expected status/Location and all loopback observations. No redirect follows/JS/API/cookies/POST; no external network. The inbox shell is HEAD-only. Its published JS/CSS and the opaque public verification file are hashed, never archived as bodies. One HTTP request in flight with a pause between requests; one below-normal-priority markup process.
- `golden/discovery.json`, `golden/styles.json`: sitemap entries including last-modified presence, robots, CSS/crop rules and CSS asset refs. Exact bytes also pinned.
- `golden/rights-index.json`, `golden/rights.zip`: all recorded rights/design/provenance paths are SHA-indexed. Zip is restricted to six screened documents: design specification, Archivo/Caveat licenses, public Archivo/Vengeance notices and Vite plugin license. Catalogs/source/URL sidecars are **hash-only**, not copied to the archive. The separate candidate source-root check gates licenses/design/provenance documents; the implementation source files are retained as provenance hashes, not required to stay React.
- `inventory/route-summary.csv`, `seo-social-copy.json`: SEO fields (including deliberately absent ones), all OG/Twitter values and block/copy hashes per route; source H1 visual and accessible names. The whole-document checker includes both `<head>` and `<body>` schema.
- `inventory/links.jsonl`, `unresolved-fragments.json`, `asset-references.json`, `credit-labels.json`, `font-download-license-design.json`, `redirect-aliases.json`: ordinal link inventory with raw query and fragment, resolved target checks, local media and font hashes, credit disclosures, and exact redirect locations. External links are inventoried, not followed.
- `reports/known-failure.json` contains intentional differences, **not** defects in the original. `reports/source-integrity.json` and `read-only-lead-integrity.json` give before/after evidence. Earlier parity outputs are not used to populate new results; only selected source code was adapted. `reports/candidate-status.json` records the actual blocked candidate check.
- `reports/privacy-scope.json` records the permitted methods, zero-body protected-document HEADs and the secret-marker scan over decompressed public page snapshots, allowed archive members and machine-readable reports. No inbox or database records were read or stored.

The compact Schema.org JSON-LD gate compares data, not serialization: object member order, block/group ordering, anonymous top-level `@graph` wrappers and unordered RDF value collections are normalized. Typed literal differences and explicit `@list` order are not waived. External contexts are never fetched; this is not a general RDF dataset isomorphism engine. Hydration, real user actions, viewport-specific CSS and pixel/performance measurements belong to the separate lab/journey evidence. The custom-domain apex redirect comes from `preflight/production-source-receipt.json`; only loopback route aliases were exercised afresh.
