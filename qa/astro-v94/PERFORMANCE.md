# Cold mobile performance

Each cell shows the median for Sites v94 followed by the median for Astro. Each side had five fresh Chrome profiles per route. Both optimized releases used the original Worker and isolated local bindings.

| Page | External JS (KiB) | LCP (s) | CLS | TBT (ms) |
|---|---:|---:|---:|---:|
| Home | 499.0 → 494.4 | 3.49 → 2.56 | 0.0108 → 0.0118 | 1468 → 1574 |
| Workflow automation | 352.2 → 218.5 | 5.83 → 3.26 | 0.0000 → 0.0000 | 812 → 1064 |
| Pricing | 352.2 → 213.3 | 2.76 → 2.10 | 0.0000 → 0.0000 | 369 → 309 |
| Contact | 352.2 → 217.9 | 2.68 → 2.03 | 0.0000 → 0.0000 | 321 → 391 |
| CDRC case study | 352.2 → 214.2 | 4.93 → 2.68 | 0.0000 → 0.0000 | 508 → 408 |
| Toronto service area | 352.2 → 158.1 | 2.79 → 2.66 | 0.0009 → 0.0000 | 369 → 236 |

## Document overhead

The browser delivers inline bootstrap code and serialized island data as part of the HTML response. The combined column sums actual document and script transfers within each visit before taking the median.

| Page | HTML (KiB) | HTML and external JS (KiB) | Change in combined transfer |
|---|---:|---:|---:|
| Home | 27.6 → 35.7 | 526.6 → 530.1 | +0.7% |
| Workflow automation | 17.2 → 23.9 | 369.3 → 242.4 | -34.4% |
| Pricing | 29.5 → 70.8 | 381.7 → 284.1 | -25.6% |
| Contact | 12.3 → 24.5 | 364.5 → 242.4 | -33.5% |
| CDRC case study | 11.3 → 12.0 | 363.4 → 226.2 | -37.8% |
| Toronto service area | 11.8 → 11.7 | 363.9 → 169.9 | -53.3% |

## Variability

The ranges below are the smallest and largest observed value across the five visits. Blocking time is particularly sensitive to CPU scheduling and first-visit animation.

| Page | v94 LCP (s) | Astro LCP (s) | v94 TBT (ms) | Astro TBT (ms) |
|---|---:|---:|---:|---:|
| Home | 3.41–3.49 | 2.48–3.24 | 1443–1682 | 1439–3623 |
| Workflow automation | 5.78–5.87 | 3.24–3.27 | 757–953 | 655–1242 |
| Pricing | 2.74–2.79 | 2.07–2.11 | 348–504 | 250–404 |
| Contact | 2.66–2.83 | 2.02–2.06 | 294–411 | 209–444 |
| CDRC case study | 4.70–4.98 | 2.57–2.77 | 496–539 | 248–423 |
| Toronto service area | 2.77–2.81 | 2.64–2.69 | 344–451 | 224–295 |

## Measurement conditions

Lighthouse 13.6.0 used Chrome 158 on Windows, a 412 × 823 emulated mobile viewport, device scale factor 1.75 and a 4× CPU slowdown. Applied DevTools throttling used 562.5 ms request latency, 1,474.56 kbit/s download and 675 kbit/s upload. Each visit ran in the foreground with motion enabled and observed at least nine seconds after load and first contentful paint. Both homepages loaded the original brand scene and Three.js on the first visit.

The run order alternated between releases each round. JavaScript size is the transferred size of successful script responses, including HTTP overhead. Measurements use loopback hosting, so CDN latency and real visitor device conditions are outside this comparison. LCP measures the largest contentful paint, CLS measures layout shift and TBT measures total blocking time.

Lighthouse reported zero run warnings in the 60 recorded visits.

The route paths, browser settings, document hashes, individual samples, medians and ranges are in the [raw measurement file](performance.json). The [benchmark runner](../../tests/astro/benchmark.mjs) reproduces the protocol.
