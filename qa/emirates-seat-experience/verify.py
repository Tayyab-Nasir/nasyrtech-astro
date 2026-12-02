# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.58.0"]
# ///
"""Run against the built site with uv run --script verify.py --base URL."""
import argparse
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--base", required=True, help="Site origin, including scheme and optional port")
parser.add_argument("--channel", default="chrome")
parser.add_argument("--output", type=Path, help="Optional folder for screenshot evidence")
args = parser.parse_args()
demo = args.base.rstrip("/") + "/labs/emirates-seat-experience/"
if args.output:
    args.output.mkdir(parents=True, exist_ok=True)


def capture(page, name):
    if args.output:
        page.screenshot(path=args.output / (name + ".jpg"), quality=86, timeout=45000)


def start(browser, width, height, motion="no-preference", touch=False, no_gl=False):
    context = browser.new_context(viewport={"width": width, "height": height}, reduced_motion=motion,
                                  is_mobile=touch, has_touch=touch, device_scale_factor=1)
    if no_gl:
        context.add_init_script("""const native = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function(type,...args) {
            return /^webgl|^experimental-webgl/.test(type) ? null : native.call(this,type,...args);
          };""")
    page = context.new_page()
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(f"HTTP {r.status} {r.url}") if r.status >= 400 and "/emirates" in r.url else None)
    return context, page, errors


def stage(page, mode):
    expect(page.locator("#stage")).to_have_attribute("data-mode", mode)


def book(page, code, fee):
    if code in ("1A", "35A"):
        page.get_by_role("button", name=f"Seat details for {code}", exact=True).click()
        page.get_by_role("button", name="Review seat details").click()
        expect(page.locator("#pass-seat")).to_have_text(code)
        expect(page.locator("#pass-fee")).to_have_text(fee)
        page.get_by_role("button", name="Confirm demo seat").click()
    else:
        page.get_by_role("button", name="Get this seat").click()
    expect(page.locator("#pass-seat")).to_have_text(code)
    expect(page.locator("#pass-fee")).to_have_text(fee)
    expect(page.get_by_role("heading", name="Seat confirmed.")).to_be_visible()
    expect(page.locator("#pass-note")).to_contain_text("Not valid for travel")
    expect(page.get_by_role("button", name="Print pass")).to_be_visible()


def check_width(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), "Horizontal overflow"


def check_studio_link(page):
    home = page.get_by_role("link", name="NasyrTech homepage")
    expect(home).to_have_attribute("href", "https://www.nasyrtech.com/")
    expect(home.get_by_role("img", name="NasyrTech")).to_be_visible()
    assert home.evaluate("""a => {
        const {x, y, width, height, right} = a.getBoundingClientRect();
        const mark = a.querySelector('.brand-symbol image');
        const word = a.querySelector('.brand-lettering image');
        return innerWidth - right < 75 && innerWidth >= right && y >= 0 && y < 38
            && width >= 72 && height >= 24 && mark && word
            && mark.getAttribute('href') === '/images/nasyrtech-logo-mask.webp'
            && a.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    }"""), "The official top-right logo must be visible and clickable"


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=args.channel, headless=True,
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-background-timer-throttling"])
    context, page, errors = start(browser, 1440, 900)
    page.goto(demo)
    page.evaluate("document.fonts.ready")
    stage(page, "intro")
    check_studio_link(page)
    capture(page, "desktop-flight")
    check_width(page)
    page.get_by_role("button", name="Flight details").click()
    expect(page.locator("#flight-dialog")).to_contain_text("London Heathrow")
    page.keyboard.press("Escape")
    target = page.evaluate("document.querySelector('#journey').offsetHeight - document.querySelector('#stage').offsetHeight")
    for fraction in (.28, .57, .76):
        page.evaluate("(y)=>scrollTo(0,y)", target * fraction)
        page.wait_for_function("""fraction => {const video=document.querySelector('.boarding-film video');
          return video.duration && Math.abs(video.currentTime/video.duration-fraction)<.045 && !video.seeking}""", arg=fraction)
        if fraction == .57:
            capture(page, "boarding-cutaway")
    page.evaluate("(y)=>scrollTo(0,y)", target)
    # On the software renderer the first live cutaway compiles on this scroll.
    expect(page.locator("#stage")).to_have_attribute("data-mode", "overview", timeout=45000)
    expect(page.locator("#renderer")).to_have_attribute("data-painted", "true", timeout=90000)
    capture(page, "upper-deck")
    cases = [("upper", "first", "1A", "1F", "AED 450"), ("upper", "business", "7A", "7F", "AED 240"),
             ("main", "premium", "35A", "35B", "AED 135"), ("main", "economy", "54A", "54B", "AED 65")]
    for deck, cabin, code, taken, fee in cases:
        page.locator(f"[data-deck={deck}]").click()
        page.locator(f"[data-cabin={cabin}]").click()
        stage(page, "cabin")
        page.get_by_role("button", name="3D cabin", exact=True).click()
        tag = page.get_by_role("button", name=f"View seat {code}, Window", exact=True)
        expect(tag).to_be_visible(timeout=45000)
        if cabin == "business":
            capture(page, "business-cabin")
            # The model collider is larger than the floating label. Click its exposed cushion.
            box = tag.bounding_box()
            page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] + 3)
            stage(page, "seat")
            expect(page.locator("#seat-id")).to_have_text(code)
        else:
            tag.click()
        expect(page.locator("#seat-id")).to_have_text(code)
        expect(page.locator("#renderer")).to_have_attribute("data-seat-view", "model", timeout=90000)
        expect(page.locator("#seat-details-toggle")).to_have_attribute("aria-expanded", "false")
        page.get_by_role("button", name="Other seats").click()
        page.get_by_role("button", name="Seat map", exact=True).click()
        expect(page.locator(f"[data-seat='{taken}']")).to_be_disabled()
        page.locator(f"[data-seat='{code}']").focus()
        page.keyboard.press("Enter")
        stage(page, "seat")
        expect(page.locator("#seat-id")).to_have_text(code)
        expect(page.locator("#renderer")).to_have_attribute("data-seat-view", "model", timeout=90000)
        if cabin == "business":
            page.wait_for_timeout(1900)
            capture(page, "seat-eye")
            expect(page.locator("[data-turn]")).to_have_count(0)
            expect(page.get_by_role("button", name="Face forward")).to_have_count(0)
            canvas = page.locator("#renderer canvas").first
            canvas.focus()
            page.keyboard.press("ArrowLeft")
            page.wait_for_timeout(400)
            capture(page, "window-view")
            page.keyboard.press("ArrowRight")
            page.get_by_role("button", name="Cabin panorama", exact=True).click()
            expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code, timeout=45000)
            capture(page, "business-panorama")
        book(page, code, fee)
        if cabin == "economy":
            capture(page, "demo-pass")
        page.reload()
        expect(page.get_by_role("heading", name="Seat confirmed.")).to_be_visible()
        page.get_by_role("button", name="Change seat").click()
        page.get_by_role("button", name="All cabins").click()
        stage(page, "overview")
    assert not errors, errors
    context.close()

    context, phone, errors = start(browser, 390, 844, motion="reduce", touch=True)
    phone.goto(demo)
    expect(phone.locator("[data-motion-toggle]")).to_have_attribute("aria-pressed", "false")
    phone.evaluate("document.fonts.ready")
    check_width(phone)
    check_studio_link(phone)
    capture(phone, "phone-flight")
    phone.get_by_role("link", name="Board the A380").tap()
    stage(phone, "overview")
    expect(phone.locator("#renderer")).to_have_attribute("data-painted", "true", timeout=90000)
    expect(phone.locator(".boarding-film video")).not_to_have_attribute("src", re.compile(".+"))
    phone.locator("[data-motion-toggle]").tap()
    expect(phone.locator("[data-motion-toggle]")).to_have_attribute("aria-pressed", "true")
    phone.locator("[data-deck=main]").tap()
    phone.locator("[data-cabin=economy]").tap()
    phone.get_by_role("button", name="Seat map", exact=True).tap()
    check_width(phone)
    capture(phone, "phone-cabin-map")
    phone.locator("[data-seat='54A']").tap()
    expect(phone.locator("#renderer")).to_have_attribute("data-seat-view", "model", timeout=90000)
    expect(phone.locator("#seat-details-toggle")).to_have_attribute("aria-expanded", "false")
    phone.wait_for_timeout(1900)
    capture(phone, "phone-seat-eye")
    # Exercise an actual touchscreen swipe in the open cabin.
    region = {"x": 135, "y": 270, "width": 90, "height": 70}
    before = phone.screenshot(clip=region)
    device = context.new_cdp_session(phone)
    device.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":[{"x":150, "y":300}]})
    for x in range(160, 231, 10):
        device.send("Input.dispatchTouchEvent", {"type":"touchMove", "touchPoints":[{"x":x, "y":300}]})
        phone.wait_for_timeout(25)
    device.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
    device.detach()
    phone.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    assert phone.screenshot(clip=region) != before, "Swiping should turn the seat view"
    book(phone, "54A", "AED 65")
    capture(phone, "phone-pass")
    assert not errors, errors
    context.close()

    context, basic, errors = start(browser, 360, 640, motion="reduce", touch=True, no_gl=True)
    basic.goto(demo + "#pass/7A")
    expect(basic.get_by_role("heading", name="Your selection.")).to_be_visible()
    basic.get_by_role("button", name="Change seat").click()
    expect(basic.get_by_role("button", name="3D cabin", exact=True)).to_be_disabled()
    basic.locator("[data-seat='7A']").click()
    expect(basic.locator("#renderer")).to_have_attribute("data-panorama-seat", "7A", timeout=45000)
    expect(basic.locator("[data-perspective]")).to_be_hidden()
    basic.locator("#renderer canvas").focus()
    basic.keyboard.press("ArrowRight")
    book(basic, "7A", "AED 240")
    basic.reload()
    expect(basic.get_by_role("heading", name="Seat confirmed.")).to_be_visible()
    basic.keyboard.press("Escape")
    for route in ("#seat/7A", "#seat/7A/model", "#seat/7A/panorama"):
        basic.goto(demo + route)
        expect(basic.locator("#renderer")).to_have_attribute("data-panorama-seat", "7A", timeout=45000)
        expect(basic.get_by_role("button", name="View boarding pass")).to_be_visible()
        expect(basic.locator("[data-perspective]")).to_be_hidden()
    basic.goto(demo + "#seat/7F")
    stage(basic, "intro")
    basic.set_viewport_size({"width": 320, "height": 640})
    check_studio_link(basic)
    check_width(basic)
    assert not errors, errors
    context.close()
    browser.close()
print("Verified four cabins, rendered aircraft and physical seat picking, keyboard map, phone booking, print controls, pass restoration, reduced motion WebGL fallback and the NasyrTech homepage logo at three viewport widths.")
