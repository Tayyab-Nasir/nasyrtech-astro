# NT-ASTRO-1128 · ASTRA-R2 · URL, SEO and asset parity

Original baseline **PASS**; Astro candidate **BLOCKED / NOT TESTED**. No production requests or changes. Original `dist/client` at `489e9e5a6b215e46681e12291896b157466498cf`; packaged Worker `127.0.0.1:4870`. Fresh frozen evidence: `2026-11-28T03:51:27.562873+00:00` UTC offset included. Clean re-comparison: `2026-11-28T04:02:02.055210+00:00`. Seal SHA-256: `b137425a9ae9c974fa3e57ecfcb7f7f1901b064fe7eb4507f0b6699e4fb9c808`.

| Check | Outcome |
|---|---|
| Canonicals | 177/177 returned 200 and matched source/preflight hashes. 12 top-level, 92 services, 41 service areas, 24 case studies, 8 resources. |
| Portable public build | 767 files / 191,676,554 bytes: 178 HTML including the real 404, 589 non-HTML. Clean pass: 0 missing, 0 extra, 0 changed non-HTML, 0 changed HTML. |
| Packaged HTTP | 1,164 checks per pass: 765 × 200, 354 × 307, 42 × 308, 3 × 404; 396 redirects checked without following. Public entity bodies hashed; protected inbox document HEAD only, no API or records. |
| Discovery | Main sitemap 177; services 93; service areas 42. Exact expected URL membership, robots references, disk/wire/preflight hashes. |
| SEO and schema | Canonical title, description, canonical, robots presence/absence, OG/Twitter captured. All 177 include core OG fields and Twitter card; 53 additionally have explicit Twitter title/description/image. No canonical URL had `noindex`. 626 JSON-LD blocks on canonicals + 1 on 404. Across all documents: 531 head, 96 body. No invalid JSON. |
| Copy and links | 8,229 animated word groups: accessible text and both glyph rows match; 12,353 link occurrences including 404, 1,818 containing query, 2,758 containing fragment, 865 both. Zero unrecognized internal paths or unresolved static fragments. |
| Media and provenance | 369 image files, 28 video/caption files, 8 font files, 7 downloads, 151 built rights sidecars. 328 internal asset reference paths resolve. 208 rights/design provenance hashes; 196 non-implementation rights/design files gated. 84 CSS crop-related declarations/rule records in the review index. |
| Credits | All 24 case-study credit labels/disclosures indexed, including 9 original concepts, 2 original automation concepts, 1 in-house identity, 6 client projects and 6 client animations. All 178 public HTML fixtures retain the linked Skiper UI credit. |
| True 404 | `/__nasyrtech-migration-nonexistent-page__/` returned 404, `noindex,follow`, exact `404.html` bytes; not a 200 home fallback. Other 404s were private serving configuration files intentionally not served. |

**Negative control:** Only independent temporary copies of the public home HTML and scorecard CSV were changed. The real CLI returned **1**, detecting **14 differences** (accessible heading, visible first roller row, attribution, download and wire/disk hashes). The temp fixture was removed. All 767 build hashes, 1403 source receipts, 208 rights receipts, the sealed snapshots and the preflight ledger stayed unchanged. The source worktree remained clean. All 377 pre-existing parity evidence files also matched their before hashes. The **subsequent clean self-compare returned 0 with 0 differences**. 10 unit tests also passed, including individual field mutations.

**Interpretation:** The visual projection is initial prerendered source copy, not a live CSS/viewport assertion. Homepage visible H1: “Big ideas. Built to matter.” Accessible name: “Big ideas. Built to matter, inspire, connect and perform.” Verbatim unnormalized body text, accessible reading copy, hidden variants, SR text, both roll rows and visible headings are separately retained. Empty alt text existed on 182 image occurrences; 0 image elements lacked the attribute. These are source observations, not content repairs. Full-document schema counts exceed the head-only preflight on pages containing body JSON-LD; original body bytes matched. Apex/custom-domain redirect evidence is historical preflight only; no production recrawl. No JS/hydration, computed visuals, forms, real customer data, third-party links or external contexts were exercised by this auditor.

**Next candidate command** (after building `site/dist/client` and serving the packaged candidate at 4871):

```sh
python3 -B "C:/Users/Asus/NasyrTech/Astro-Migration/evidence/astra-r2/parity/verify.py" compare --dist "C:/Users/Asus/NasyrTech/Astro-Migration/site/dist/client" --port 4871 --report candidate.json
```

Current candidate probe: no build and no listener; exit 2, not a pass. Verifier exit 0 = exact audited contracts, 1 = differences, 2 = blocked. Non-HTML byte/path differences, including deliberate framework bundle changes, are surfaced rather than silently waived; any approved migration-specific bundle exception must be reviewed separately.

**Evidence:** `reports/run-summary.json` is the machine handoff; `reports/qualification.json` has field coverage and sitemap memberships. `reports/golden-self-compare.json`, `reports/known-failure.json`, `reports/negative-control-result.json`, `reports/source-integrity.json`, and `reports/read-only-lead-integrity.json` are the primary receipts. `README.md` explains the snapshot format, remaining boundaries and reproducible commands.
