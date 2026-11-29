# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.58.0"]
# ///
"""Measure presented scroll-film frames during a repeatable local wheel journey."""
import argparse
import json
import statistics
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


OBSERVER = """(() => {
  window.__scrollFrames = [];
  window.__scrollMeasure = false;
  const observed = new WeakSet();
  const watch = video => {
    if (!(video instanceof HTMLVideoElement) || !video.matches('[data-walk-film]') || observed.has(video)) return;
    observed.add(video);
    const frame = (now, metadata) => {
      if (window.__scrollMeasure) {
        const runway = document.querySelector('[data-ground-runway]');
        window.__scrollFrames.push({at:now, media:metadata.mediaTime,
          travel:Number(runway.style.getPropertyValue('--travel')),
          scene:document.querySelector('[data-ground-viewport]').dataset.scene});
      }
      video.requestVideoFrameCallback(frame);
    };
    video.requestVideoFrameCallback(frame);
  };
  document.addEventListener('loadstart', event => watch(event.target), true);
  document.addEventListener('loadedmetadata', event => watch(event.target), true);
})()"""


def percentile(values, percent):
    values = sorted(values)
    return values[round((len(values) - 1) * percent)] if values else None


def measure(browser, base, phone, end):
    context = browser.new_context(viewport={'width': 390 if phone else 1280, 'height': 844 if phone else 720},
                                  has_touch=phone, is_mobile=phone, device_scale_factor=1,
                                  reduced_motion='no-preference')
    context.add_init_script(OBSERVER)
    page = context.new_page()
    page.goto(base + '/labs/matchday-pass/?motion=full')
    page.wait_for_function("document.querySelector('[data-ground-viewport]')?.dataset.film === 'visible'", timeout=45000)
    page.wait_for_function("document.querySelector('[data-venue-camera]')?.dataset.materials === 'ready'", timeout=45000)
    distance = page.locator('[data-ground-runway]').evaluate("el => el.querySelector('#ground').offsetTop")
    page.mouse.move(180 if phone else 650, 400)
    page.evaluate('window.__scrollFrames = []; window.__scrollMeasure = true')
    for _ in range(70):
        page.mouse.wheel(0, distance * end / 70)
        page.wait_for_timeout(45)
    page.evaluate('window.__scrollMeasure = false')
    frames = page.evaluate('window.__scrollFrames')
    context.close()
    distinct = [frame for i, frame in enumerate(frames) if i == 0 or frame['media'] != frames[i - 1]['media']]
    intervals = [b['at'] - a['at'] for a, b in zip(distinct, distinct[1:])]
    jumps = [abs(b['media'] - a['media']) for a, b in zip(distinct, distinct[1:])]
    if len(distinct) < 15:
        raise AssertionError(f'Too few decoded frames during scroll: {len(distinct)}')
    return {'viewport': 'phone' if phone else 'desktop', 'requestedProgress': end, 'presentedDistinctFrames': len(distinct),
            'elapsedMs': round(distinct[-1]['at'] - distinct[0]['at']),
            'medianPresentationIntervalMs': round(statistics.median(intervals), 1),
            'p90PresentationIntervalMs': round(percentile(intervals, .90), 1),
            'largestMediaJumpMs': round(max(jumps) * 1000, 1),
            'p90MediaJumpMs': round(percentile(jumps, .90) * 1000, 1)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:52985')
    parser.add_argument('--end', type=float, default=.82, help='Final scroll fraction (0 < end < 1)')
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    target = urlsplit(args.base)
    if target.scheme != 'http' or target.hostname not in {'127.0.0.1', '::1'} or not target.port or target.path:
        parser.error('--base must be a loopback origin with a port')
    if not 0 < args.end < 1:
        parser.error('--end must be between 0 and 1')
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel='chrome')
        report = {'chrome': browser.version, 'journeys': [measure(browser, args.base, False, args.end), measure(browser, args.base, True, args.end)]}
        browser.close()
    if args.output:
        args.output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
