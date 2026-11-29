# Cold mobile performance

The left value in each cell is Sites v94. The right value is the Astro release. Each is the median of five independent foreground Chrome visits.

| Page | Initial JS (KiB) | LCP (s) | CLS | TBT (ms) |
|---|---:|---:|---:|---:|
| Home | 499.0 → 379.6 | 4.24 → 3.04 | 0.0821 → 0.0118 | 3,466 → 2,975 |
| Workflow automation | 352.2 → 31.2 | 5.67 → 3.30 | 0.0714 → 0.0714 | 1,987 → 958 |
| Pricing | 352.2 → 208.5 | 3.07 → 2.08 | 0.0714 → 0.0714 | 784 → 307 |
| Contact | 352.2 → 42.2 | 3.01 → 2.26 | 0.0000 → 0.0000 | 1,099 → 556 |
| CDRC case study | 352.2 → 158.1 | 4.95 → 2.74 | 0.0714 → 0.0714 | 978 → 383 |
| Toronto service area | 352.2 → 26.5 | 3.21 → 2.80 | 0.0714 → 0.0714 | 609 → 161 |

Homepage HTML and initial JavaScript changed from 526.6 to 406.1 KiB. Counting every transferred resource, the homepage changed from 1453.6 to 1400.4 KiB. The interactive opening reached its ready canvas on all five visits to each build. Astro had lower TBT in three of five matched homepage rounds and in every workflow and contact round.

## Transferred bytes

Sizes use the Lighthouse network log. Initial JavaScript sums transferred script responses. The last column also includes styles, fonts, images, the studio lighting texture, media requests and the document. It measures resources requested during the observation window.

| Page | HTML (KiB) | HTML + initial JS (KiB) | All transferred resources (KiB) |
|---|---:|---:|---:|
| Home | 27.6 → 26.5 | 526.6 → 406.1 | 1453.6 → 1400.4 |
| Workflow automation | 17.2 → 20.8 | 369.3 → 52.0 | 792.5 → 475.2 |
| Pricing | 29.5 → 70.4 | 381.7 → 278.9 | 564.0 → 461.3 |
| Contact | 12.3 → 16.9 | 364.5 → 59.1 | 727.4 → 422.1 |
| CDRC case study | 11.3 → 10.6 | 363.4 → 168.7 | 807.1 → 612.4 |
| Toronto service area | 11.8 → 10.7 | 363.9 → 37.3 | 601.1 → 274.5 |

## Conditions

The first Astro delivery used a nine-second observation window in an earlier Windows session. Its v94/Astro TBT medians were 1,468/1,574 ms on home, 812/1,064 ms on workflow automation and 321/391 ms on contact. The table above compares both builds again under the current fifteen-second protocol. The two reports have different host loads and observation windows. [Earlier measurements](../astro-v94/PERFORMANCE.md)

Lighthouse 13.6.0, Chrome 158.0.0.0, 412 × 823 CSS pixels, device scale 1.75. Both optimized packages ran through their original Worker-first routing on this Windows machine. Each visit used a fresh Chrome process, cold browser storage, foreground focus, normal motion and the same DevTools network and CPU throttling. The test kept observing for 15 seconds after load and alternated build order between rounds.

The CPU slowdown multiplier was 4×. Configured request latency was 562.5 ms, download 1,474.56 kbit/s and upload 675 kbit/s. External hosts were blocked on both sides. The public site and third-party providers did not receive the benchmark traffic.

One initial v94 homepage collection using a nine-second observation returned LCP and CLS without a numeric TBT. That trace is excluded. The table uses the same fifteen-second observation for every scored visit. All 60 visits returned numeric results under the longer protocol. Measurable slow visits remain in the five-run sets.

## Sample ranges

These local lab measurements include variation in host scheduling, layout, video and WebGL. The min–max ranges show its effect. Each of the 60 visits, including the canvas observation, configuration and warnings, is in the [measurement data](performance.json).

| Page | v94 TBT (ms) | Astro TBT (ms) | v94 LCP (s) | Astro LCP (s) |
|---|---:|---:|---:|---:|
| Home | 2,031–4,743 | 2,271–3,760 | 3.85–5.16 | 2.72–3.35 |
| Workflow automation | 1,125–2,300 | 550–1,343 | 5.27–5.90 | 3.27–3.55 |
| Pricing | 476–2,183 | 185–570 | 2.85–3.29 | 2.03–2.24 |
| Contact | 569–1,378 | 422–578 | 2.81–3.38 | 2.05–2.34 |
| CDRC case study | 690–3,455 | 50–2,575 | 4.86–5.13 | 2.67–4.12 |
| Toronto service area | 460–3,791 | 120–384 | 2.88–5.66 | 2.76–3.17 |
