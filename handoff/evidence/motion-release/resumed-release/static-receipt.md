# NT-ASTRO-1128 — static publication receipt

**BLOCKED — no full parity or release approval.** On November 28, 2026, `accept.py` exited 2 before its HTTP sweep: `pricing fragment URL or content substitution`. All 84 expected pricing filenames exist (none missing or unexpected); the bytes differ in all 84. The 575/575 protected filenames and file digests did match the sealed original on disk.

## Identity and official evidence

- Candidate origin: `http://127.0.0.1:52986`. Matching review: `motion-integration/.astro-local/799f330c-8764-44cc-bcf3-32e3fe89ae25/review.json`; immutable package: the adjacent `package/`.
- Clean source: `6725852be1d5f5a761d16ecd5f57b5129a60dfad`; verified build: `9db46498b1cf20c1b8fb6ff7db4ccc45c1f44a932dd0aa8eb61f39f6781c7b5f`. Client: 949 files, tree SHA-256 `b51e0d8e8f6195aca9b84806e4b4884c418e58806972569d1d17734671874bde`.
- Original reference: revision `92e33375410cece68bb5a7cb776e7bf1292bd0d8`, sealed package `71342642cb8070fcd05d68758d01ce10afdc200da5a51488e48fbe4d34553ab5`. The original was read from its verified local seal, not fetched anew.
- Official run: `evidence/motion-release/publication/runs/final-20261128T122012145617Z/`. Its only files are `blocked.json` (SHA-256 `3d9011b268cfa84a16a73dfcfc4fef8473eb4784088ff735fe1d7662f6b43450`) and `protected-assets.json` (`06996997a72b6d98919708ec87e25ec392dfeefb3dc1e0671854dfbffa0ce606`). `accept.py --verify` on that exact directory also exited 2: the abort produced no `SHA256SUMS.json`. There is no official HTTP receipt or sealed pass.
- Pricing filename/content-map SHA-256: pinned `a9da585d1487237cc9d175852f8c123aa6f16b2b3cbb29d1c27a4c2e114211c0`; candidate `f438a45b0b01a5ea673db7483049f0b8c11a49a496567e8a6a8ccbdd43d9b75e`. In all 84 fragments, removing exactly one added `data-pricing-path` attribute in memory reproduced the pinned file byte-for-byte. All 84 attributes reference the corresponding service's `/pricing/` path and `#packages` anchor; the existing href lists matched in 84/84. No files were altered by this diagnostic, and it does not waive the byte contract.

## Supplemental checks — not an official gate pass

191 static GETs were sent only to `127.0.0.1:52986` through the existing verifier's fixed request spec and wire reader. No redirects followed. The same loopback `workerd.exe` PID 32556 and exact package mount were verified before and after both sweeps.

| Check | Observed result |
| --- | --- |
| Canonical pages | 178/178 HTTP 200, HTML MIME and bytes matching the pinned candidate. SHA-256 of sorted path→HTTP body-digest map: `977b25f34e713459e7c204f51fb186f31e7d5420d0bd32e9ce9250dcea66b626`. |
| True 404 | 9/9 designated missing paths/error cases returned HTTP 404 and the candidate’s standalone `404.html` (`3e68fa57de92d4b62534c724eb0e128d525db4bfdf85b241b5549758e869f7a6`, 61,780 bytes). Homepage returned 200 and a distinct hash (`d418dd0425cd4d4604e838494ed13c1719ebf10cd91de4a27eda58c85914701b`). |
| `/sitemap.xml` | HTTP 200; 178 unique entries, identical order and bytes to the original; SHA-256 `f80aa8b9ff613b3f55118c7ebf2297beb38ae8e8416f88702262282ccc86fe35`. |
| `/services-sitemap.xml` | HTTP 200; 93 unique entries, identical order and bytes; SHA-256 `04780c6b3b0c5710460e6bef3802f7227885da61f8b6648b796e4b1f60f60eea`. |
| `/service-areas-sitemap.xml` | HTTP 200; 42 unique entries, identical order and bytes; SHA-256 `7222ff7126f3137311c67ff14814061666e8e4c6b98548aaa33bcc72cba33416`. |
| `/robots.txt` | HTTP 200; all three sitemap declarations verified and bytes identical to the original; SHA-256 `32e5dd6d2770e1fb565f667f8dd5422e01e1ea613129452f326e82e480d6fe68`. |
| Offline document comparison | All 179 documents (178 canonicals plus 404) matched the sealed reference across 23 semantic fields, with zero extra-gate differences, independent SEO errors, missing referenced local assets, unresolved pages or fragments. Raw HTML was byte-identical on 0/179; loading hints changed on 179/179. These are not performance measurements. |

The official gate sent **0 requests**. Its full request plan is 998 GET + 356 HEAD; no HEAD was sent under the operator's GET-only limit. These limited checks do not establish redirect, whole-site HTTP, UI, motion, interaction or performance approval. To rerun the full unchanged gate, the owner must first resolve the pricing byte-pin mismatch and authorize the verifier’s static HEAD requests. No source, fixtures, services or deployment changed; cost $0.
