# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.58.0"]
# ///
"""Check the pinned exterior flight, native scrolling, and boarding shortcuts."""
import argparse
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--base", required=True)
parser.add_argument("--output", type=Path)
args = parser.parse_args()
url = args.base.rstrip("/") + "/labs/emirates-seat-experience/"
if args.output:
    args.output.mkdir(parents=True, exist_ok=True)


def scroll_to(page, travel, fraction):
    page.evaluate("y => scrollTo(0, y)", travel * fraction)
    page.wait_for_function(
        "p => Math.abs(Number(document.querySelector('#stage').dataset.progress) - p) < .003",
        arg=fraction,
    )


def swipe_up(page):
    cdp = page.context.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 170, "y": 550}]})
    for i in range(1, 11):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 170, "y": 550-i*22}]})
        page.wait_for_timeout(30)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    cdp.detach()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    for width, height, touch in ((1440, 900, False), (390, 844, True)):
        context = browser.new_context(viewport={"width": width, "height": height}, has_touch=touch,
                                      is_mobile=touch, device_scale_factor=1, reduced_motion="no-preference")
        page = context.new_page()
        page.set_default_timeout(45000)
        page.goto(url + "?motion=full")
        stage = page.locator("#stage")
        expect(stage).to_have_attribute("data-mode", "intro")
        travel = page.evaluate("document.querySelector('#journey').offsetHeight - document.querySelector('#stage').offsetHeight")
        assert travel / height >= (4 if touch else 4.5), (width, travel)
        if touch:
            swipe_up(page)
        else:
            page.mouse.wheel(0, height//2)
        page.wait_for_function("scrollY > 100 && Number(document.querySelector('#stage').dataset.progress) > .025")
        expect(page.locator("#console")).to_be_hidden()

        # The same film must track forward AND backward scroll, including
        # the stretch where panels lift away from the pressure shell.
        for progress in (.52, .79, .35):
            scroll_to(page, travel, progress)
            page.wait_for_function("""p => {
                const video=document.querySelector('#boarding-film video');
                return video.duration > 6 && !video.seeking && Math.abs(video.currentTime/video.duration-p)<.025
            }""", arg=progress)
            expect(page.locator("#boarding-phase")).to_have_text("Opening the upper deck")
            assert page.locator("#stage").bounding_box()["y"] == 0
            if args.output and progress == .52:
                page.screenshot(path=args.output / f"boarding-{width}-cutaway.jpg", quality=88)

        scroll_to(page, travel, .93)
        expect(page.locator("#console")).to_be_hidden()
        expect(page.locator("#boarding-phase")).to_have_text("Upper deck revealed")
        scroll_to(page, travel, .97)
        expect(stage).to_have_attribute("data-mode", "overview")
        expect(page.get_by_role("heading", name="Choose a cabin")).to_be_visible()

        scroll_to(page, travel, .40)
        shortcut = page.get_by_role("link", name="Skip to cabins")
        started = time.monotonic()
        shortcut.tap() if touch else shortcut.click()
        expect(stage).to_have_attribute("data-progress", "1.000", timeout=5000)
        shortcut_time = time.monotonic() - started
        assert shortcut_time < 4.5, shortcut_time
        expect(page.get_by_role("heading", name="Choose a cabin")).to_be_focused()
        page.get_by_role("button", name="Flight overview").click()
        expect(stage).to_have_attribute("data-progress", "0.000", timeout=6000)

        page.goto(url + "?motion=reduce#seat/1A")
        expect(page.locator("#seat-id")).to_have_text("1A")
        assert page.locator("#boarding-film video").get_attribute("src") is None
        reduced_travel = page.evaluate("document.querySelector('#journey').offsetHeight - document.querySelector('#stage').offsetHeight")
        assert reduced_travel <= .6 * height
        assert abs(page.evaluate("scrollY") - reduced_travel) < 2
        print(f"{width}×{height}: {travel}px manual track, cabin selection at {travel*.96:.0f}px, "
              f"shortcut {shortcut_time:.2f}s, reduced track {reduced_travel}px.", flush=True)
        context.close()
    browser.close()
