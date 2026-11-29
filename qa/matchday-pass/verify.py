# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.58.0", "beautifulsoup4==4.14.3", "pillow==12.1.1"]
# ///
"""Run against the loopback review server. No write request is forwarded."""
import argparse
import json
import sys
import time
import traceback
from contextlib import contextmanager
from datetime import datetime, timezone
from importlib.metadata import version
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image
from playwright.sync_api import expect, sync_playwright

# Keep local test imports from writing cache files into the review checkout.
sys.dont_write_bytecode = True
from demo_checks import demo_checks  # noqa: E402
from immersive_checks import immersive_checks  # noqa: E402
from site_checks import site_checks  # noqa: E402


class Review:
    def __init__(self, browser, base, axe, artifacts):
        self.browser = browser
        self.base = base
        self.axe = axe
        self.artifacts = artifacts
        self.saved = []

    def capture(self, page, name):
        """Keep the browser viewport as seen by a supporter. No DOM changes or masks."""
        if self.artifacts is None:
            return None
        self.artifacts.mkdir(parents=True, exist_ok=True)
        path = self.artifacts / (name + ".webp")
        image = Image.open(BytesIO(page.screenshot(timeout=30000))).convert("RGB")
        image.save(path, "WEBP", quality=88, method=4)
        root = Path(__file__).resolve().parents[2]
        absolute = path.resolve()
        label = absolute.relative_to(root).as_posix() if absolute.is_relative_to(root) else str(absolute)
        self.saved.append({"file": label, "size": list(image.size)})
        return label

    @contextmanager
    def visit(self, *, phone=False, reduced=False, javascript=True, demo=False,
              block_art=False, mock_enquiry=False, width=None, height=None, block_graphics=False,
              block_film=False, observe_model=False):
        size = {"width": width or (390 if phone else 1440), "height": height or (844 if phone else 900)}
        context = self.browser.new_context(
            viewport=size, has_touch=phone, is_mobile=phone, device_scale_factor=1,
            reduced_motion="reduce" if reduced else "no-preference",
            java_script_enabled=javascript, locale="en-GB", timezone_id="Europe/London",
            service_workers="block",
        )
        context.set_default_timeout(20000)
        if block_graphics:
            context.add_init_script("""(() => {
              const original = HTMLCanvasElement.prototype.getContext;
              HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
                return /webgl/i.test(type) ? null : original.call(this, type, ...rest);
              };
            })()""")
        if observe_model:
            # Observe the actual GPU calls issued by the application. The test never creates geometry.
            context.add_init_script("""(() => {
              const totals = window.__matchdayObservedDraws = {draws:0, triangles:0, largestInstanceBatch:0};
              const proto = window.WebGL2RenderingContext?.prototype;
              if (!proto) return;
              for (const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
                const original = proto[name];
                proto[name] = function(...args) {
                  const instances = name.endsWith('Instanced') ? args[args.length-1] : 1;
                  const count = args[name.includes('Elements') ? 1 : 2];
                  totals.draws++;
                  totals.largestInstanceBatch = Math.max(totals.largestInstanceBatch, instances);
                  if (args[0] === this.TRIANGLES) totals.triangles += Math.floor(count/3)*instances;
                  return original.apply(this,args);
                };
              }
            })()""")
        record = {"requests": [], "blocked_art": [], "blocked_film": [], "errors": [], "failed_responses": [],
                  "blocked": [], "intercepted_forms": [], "sockets": []}
        base_origin = urlsplit(self.base).netloc
        reference = "NT-00000000-0000-4000-8000-000000000001"

        def route_request(route):
            req = route.request
            url = urlsplit(req.url)
            if url.netloc != base_origin or url.scheme != 'http':
                record["blocked"].append(f"{req.method} {url.netloc}{url.path}")
                return route.abort()
            record["requests"].append([req.method, url.path])
            if mock_enquiry and req.method == "POST" and url.path == "/api/assistant/leads":
                data = req.post_data_json
                record["intercepted_forms"].append({
                    "offering": data["offering"], "consent": data["consent"],
                    "emailConsent": data["emailConsent"], "calendarConsent": data["calendarConsent"],
                    "messageIncluded": "Synthetic matchday review" in data["brief"],
                })
                return route.fulfill(status=201, json={"reference": reference, "status": "received",
                                                       "message": "Synthetic test receipt."})
            if req.method not in {"GET", "HEAD"} or (demo and url.path.startswith("/api/")):
                record["blocked"].append(f"{req.method} {url.path}")
                return route.abort()
            if block_art and url.path.startswith(("/labs/matchday-pass/art/", "/labs/matchday-pass/materials/")):
                record["blocked_art"].append(url.path)
                return route.abort()
            if block_film and url.path.endswith(("/walkout-wide.mp4", "/walkout-tall.mp4")):
                record["blocked_film"].append(url.path)
                return route.abort()
            return route.continue_()

        def block_socket(ws):
            record["sockets"].append(urlsplit(ws.url).path)
            ws.close()

        context.route("**/*", route_request)
        context.route_web_socket("**/*", block_socket)
        page = context.new_page()
        page.on("pageerror", lambda err: record["errors"].append(str(err)))
        page.on("response", lambda resp: record["failed_responses"].append(
            [resp.status, urlsplit(resp.url).path]) if resp.status >= 400 else None)
        try:
            yield page, record
            assert not record["errors"], record["errors"]
            if demo:
                assert not record["blocked"] and not record["sockets"], record
                assert not record["failed_responses"], record["failed_responses"]
                storage = page.evaluate("() => [localStorage.length, sessionStorage.length]") if javascript else [0, 0]
                assert storage == [0, 0] and not context.cookies(), "Demo persisted browser data"
        finally:
            context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:49173")
    parser.add_argument("--suite", choices=["demo", "immersive", "site", "all"], default="all")
    parser.add_argument("--match", help="Only run checks whose name contains this text")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--artifacts", type=Path, help="Write real browser screenshots and a continuous scroll recording here")
    parser.add_argument("--axe", type=Path, help="Path to a local axe-core axe.min.js for demo WCAG A/AA checks")
    parser.add_argument("--channel", help="Optional installed Chromium channel such as chrome or msedge")
    args = parser.parse_args()
    base = args.base.rstrip("/")
    url = urlsplit(base)
    if url.scheme != "http" or url.hostname not in {"127.0.0.1", "::1"} or not url.port or url.path or url.query or url.fragment or url.username:
        parser.error("--base must be a numeric HTTP loopback origin with an explicit port")
    if args.axe and not args.axe.is_file():
        parser.error("--axe must be a local axe.min.js file")
    suites = {"immersive": immersive_checks, "demo": demo_checks, "site": site_checks}
    selected = suites.values() if args.suite == "all" else [suites[args.suite]]
    results = []
    with sync_playwright() as playwright:
        launch_args = [] if args.channel else ["--enable-unsafe-swiftshader"]
        browser = playwright.chromium.launch(channel=args.channel, args=launch_args)
        report = {"testedAtUTC": datetime.now(timezone.utc).isoformat(), "base": base,
                  "playwright": version("playwright"), "chromium": browser.version, "browserChannel": args.channel or "bundled",
                  "suite": args.suite, "checks": results}
        expect.set_options(timeout=10000)
        review = Review(browser, base, args.axe, args.artifacts)
        for suite in selected:
            for name, verify in suite(review):
                if args.match and args.match.lower() not in name.lower():
                    continue
                started = time.monotonic()
                try:
                    details = verify()
                    result = {"name": name, "status": "passed", "evidence": details}
                except Exception as error:
                    result = {"name": name, "status": "failed", "error": str(error) or type(error).__name__}
                    traceback.print_exc()
                result["seconds"] = round(time.monotonic() - started, 2)
                results.append(result)
                print(f"{result['status']:6} {name}", flush=True)
        browser.close()
        report["browserCaptures"] = review.saved
    if not results:
        parser.error("No checks matched")
    report["passed"] = sum(result["status"] == "passed" for result in results)
    report["failed"] = len(results) - report["passed"]
    if args.output:
        args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{report['passed']} passed, {report['failed']} failed.")
    return 1 if report["failed"] else 0


if __name__ == "__main__":
    sys.exit(main())
