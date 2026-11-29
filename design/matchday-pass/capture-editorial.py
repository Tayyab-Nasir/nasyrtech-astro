# /// script
# requires-python = ">=3.11"
# dependencies = ["playwright==1.58.0", "pillow==12.1.1"]
# ///
"""Capture the real fixture, booking drawer and mock confirmation for the site."""
import argparse
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DESTINATION = ROOT / "public" / "images" / "matchday-pass"
LIME, BLACK, PAPER = "#d1f87b", "#101815", "#f3f4e9"


def font(size, bold=False):
    names = ["arialbd.ttf", "DejaVuSans-Bold.ttf"] if bold else ["arial.ttf", "DejaVuSans.ttf"]
    for name in names:
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default(size=size)


def settle(page, scene):
    state = page.locator("[data-ground-viewport]")
    expect(state).to_have_attribute("data-scene", scene, timeout=45000)
    expect(state).to_have_attribute("data-renderer", "webgl", timeout=45000)
    expect(state).to_have_attribute("data-flight", "settled", timeout=45000)
    expect(page.locator("[data-venue-camera]")).to_have_attribute("data-materials", "ready", timeout=45000)
    page.evaluate("document.fonts.ready")
    page.evaluate("""async () => {
      const shown = [...document.images].filter(img => img.currentSrc && img.getBoundingClientRect().height);
      await Promise.all(shown.map(img => img.decode()));
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }""")


def frame(page):
    return Image.open(BytesIO(page.screenshot(timeout=45000))).convert("RGB")


def review_sheet():
    captures = ROOT / "qa" / "matchday-pass" / "captures"
    views = [
        ("09-west-players-tunnel", "Inside the west tunnel"),
        ("10-exit-facing-east-touchline", "Emerging at halfway"),
        ("01-north-compartment-hover", "Hovering over block N12"),
        ("02-north-chairs-and-restricted-seat", "Choosing a chair"),
        ("03-north-b12-pitch", "The pitch from North B12"),
        ("04-north-b12-rows-behind", "Looking behind from the same seat"),
    ]
    sheet = Image.new("RGB", (1752, 838), BLACK)
    draw = ImageDraw.Draw(sheet)
    for i, (name, label) in enumerate(views):
        x = 12 + i % 3 * 580
        y = 12 + i // 3 * 412
        with Image.open(captures / (name + ".webp")) as source:
            source.thumbnail((568, 355), Image.Resampling.LANCZOS)
            sheet.paste(source, (x, y))
        draw.text((x + 4, y + 363), label, font=font(23, True), fill=PAPER)
    target = ROOT / "docs" / "matchday-pass-journey.webp"
    sheet.save(target, "WEBP", quality=90, method=5)
    print(target.relative_to(ROOT))


def annotated_plate(page, name, items):
    screenshot = frame(page)
    width, height = screenshot.size
    plate = Image.new("RGB", (width, height + 90), BLACK)
    plate.paste(screenshot)
    draw = ImageDraw.Draw(plate)
    draw.line((0, height, width, height), fill="#9bb580", width=2)
    for i, (selector, title, explanation) in enumerate(items):
        box = page.locator(selector).bounding_box()
        assert box and 0 < box["y"] < height, (selector, box)
        y = round(box["y"] + box["height"] / 2)
        # Put the leader in the panel gutter so every price and seat code stays readable.
        edge = round(page.locator("[data-booking-drawer]:visible, [data-hud-confirmation]:visible").bounding_box()["x"])
        left = edge - 26
        draw.line((left + 13, y, edge + 7, y), fill=BLACK, width=5)
        draw.line((left + 13, y, edge + 7, y), fill=LIME, width=2)
        for cx, cy in ((left, y), (43 + i * (width // 2), height + 44)):
            draw.ellipse((cx-14, cy-14, cx+14, cy+14), fill=LIME, outline=BLACK, width=2)
            draw.text((cx, cy), str(i+1), font=font(16, True), fill=BLACK, anchor="mm")
        xtext = 70 + i * (width // 2)
        draw.text((xtext, height+16), title, font=font(23, True), fill=PAPER)
        draw.text((xtext, height+49), explanation, font=font(17), fill="#c1cabc")
    assert plate.size == (1440, 810)
    plate.save(DESTINATION / name, "WEBP", quality=91, method=5)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--base", default="http://127.0.0.1:49173")
    cli.add_argument("--channel", default=None, help="Installed Chromium channel, for example chrome")
    cli.add_argument("--review-sheet", action="store_true", help="Assemble the six saved browser captures for the review notes")
    args = cli.parse_args()
    if args.review_sheet:
        return review_sheet()
    base = args.base.rstrip("/")
    origin = urlsplit(base)
    if origin.scheme != "http" or origin.hostname not in ("127.0.0.1", "::1") or not origin.port or origin.path:
        cli.error("--base must be a loopback HTTP origin with a port")
    DESTINATION.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width":1440, "height":810}, device_scale_factor=1, reduced_motion="no-preference")
        page.set_default_timeout(20000)
        demo = base + "/labs/matchday-pass/"
        page.goto(demo)
        settle(page, "tunnel")
        expect(page.locator("[data-ground-viewport]")).to_have_attribute("data-film", "visible")
        frame(page).save(DESTINATION / "fixture.webp", "WEBP", quality=91, method=5)
        page.emulate_media(reduced_motion="reduce")
        page.set_viewport_size({"width":1440,"height":720})
        page.locator(".skip-content").focus()
        page.keyboard.press("Enter")
        settle(page, "overview")
        page.locator("[data-open-stands]").click()
        page.locator('[data-hud-stand="north"]').click()
        settle(page, "seats")
        page.locator("[data-open-seats]").click()
        page.locator('[data-hud-seat="b14"]').click()
        settle(page, "view")
        page.locator("[data-book-seat]").click()
        expect(page.locator("[data-hud-total]")).to_have_text("€22")
        expect(page.locator("[data-view-note]")).to_contain_text("rail")
        settle(page, "view")
        annotated_plate(page, "selection.webp", [
            ("[data-view-note]", "The view from B14", "The front rail crosses the near edge of the pitch."),
            ("[data-hud-total]", "€22 all-in", "The €2 booking fee is already included."),
        ])
        page.locator("[data-hud-change]").click()
        page.locator('[data-hud-seat="p01"]').click()
        settle(page, "view")
        page.locator("[data-book-seat]").click()
        page.locator("[data-hud-pair]").check()
        page.locator("[data-hud-checkout]").click()
        page.locator("[data-hud-confirm]").click()
        expect(page.locator("[data-pass-total]")).to_have_text("€28")
        expect(page.locator("[data-pass-gate]")).to_have_text("N2")
        expect(page.locator("[data-pass-pair]")).to_contain_text("P02")
        settle(page, "view")
        annotated_plate(page, "entry.webp", [
            ("[data-pass-pair]", "Two adjacent places", "Wheelchair space P01 and companion seat P02."),
            ("[data-pass-entry]", "Gate N2", "The entry note carries the level route through to the pass."),
        ])
        browser.close()
    for name in ("fixture", "selection", "entry"):
        file = DESTINATION / (name + ".webp")
        print(f"{file.relative_to(ROOT)}  {Image.open(file).size}  {file.stat().st_size:,} bytes")


if __name__ == "__main__":
    main()
