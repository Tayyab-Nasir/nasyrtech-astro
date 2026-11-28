# Parent-only desktop gallery diagnostic

**High priority, still open.** The completed `33df7552-9d30-4369-80c0-6bdca1d5d938` run found 96,261 full-frame pixels above max-channel 16, with zero recorded field differences; the old and new original captures had zero pixels above 16. The new pair has 71,334 such pixels in the predeclared photo ROI; measured left/right edges are `(178,1078)` versus `(180,1081)` and the laptop bezel is at 672 versus 675. Neither existing run contains the required settled bracket. Do not count them as either of the two fresh pairs, dismiss the candidate difference as timing, or change the original trigger.

From `evidence/motion-release/resumed-release/photo`, using the existing Hermes Python environment:

```text
python -B test_photo_operator.py
python -B -u photo_operator.py --selection repair-6725852
```

The second command is **for the parent, after other visual jobs**. Both identified mounts must already exist; nothing starts or stops them. No URL, checkout, port, build or output override. A later named selection must already be in `side-by-side/repair_pin.py::PROFILES`, be a descendant of the resumed revision, and pass the full source/receipt/package/mounted-identity checks. An earlier profile is refused even if listed by argparse. The shared lock, permitted-GET route/response rules, socket audit, full reference seal and end identity rechecks are the existing guard’s, not a replacement.

The operator performs reference/candidate twice, on four fresh guarded 1440×900@1, mouse, normal-motion visits. It exits the real intro with Enter, visits the Work landmark, then executes the shared `steps.action(...,'service-selected',1440)` (actual sequence scroll, no forced selection). Four successive animation-frame observations lead into two PNGs; each PNG has its own immediately adjacent before/after observation. Actual local image response bytes must match the pinned package and original asset digest. No image registration, resampling, style injection, animation control or clock adjustment.

`runs/<UUID>/receipt.json` records locks/sockets, mount identities, delivered source and PNG hashes, browser boxes/styles, independently detected painted landmarks, and raw >16/mean RGB metrics. Each visit folder holds `pre.png` and `post.png` when the state can be sampled. Unstable state, differing within-visit photo pixels, ambiguous landmarks, modal/hover effects, or a painted edge more than 1 px from its own clip invalidates the pair. Retain both PNGs as diagnostics, not comparison evidence. A repeatable paint/DOM disagreement is an unresolved discrepancy to escalate, not a pass. No late selection of a prettier pair.

A material trigger remains **the same signed displacement ≥2 CSS px on the same edge/landmark in both pairs**, or **more than 1% of raw, unregistered photo ROI pixels** over max-channel 16 on both pairs with matching geometry/hover/zoom. ROI `[192,1067)×[85,558)`. A fixed four-row rail-color signature and a three-scanline laptop-bezel feature are measured separately in each PNG. Exit 0 = no material trigger, 1 = repeatable trigger, 2 = unmatched/inconsistent, 3 = refused/quarantined. None means UI approval. Offline controls do not replace the live run.
