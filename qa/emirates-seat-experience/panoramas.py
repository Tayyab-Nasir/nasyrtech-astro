# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.58.0", "pillow>=11,<13"]
# ///
"""Check the panorama, navigation and complete rotation of every bookable seat."""
import argparse
import math
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--base", required=True)
parser.add_argument("--output", type=Path)
args = parser.parse_args()
if args.output:
    args.output.mkdir(parents=True, exist_ok=True)
route = args.base.rstrip("/") + "/labs/emirates-seat-experience/?motion=reduce"
classes = {
    "first": ["1A", "2K", "3E"],
    "business": ["7A", "9A", "9F", "10J", "12G"],
    "premium": ["35A", "36B", "37K", "38E", "40G"],
    "economy": ["54A", "54C", "55G", "56K", "57E", "58H", "59K"],
}
base_photos = {"1A", "7A", "35A", "54A"}


def sample(page):
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    return Image.open(BytesIO(page.screenshot(
        clip={"x": 483, "y": 312, "width": 114, "height": 86}
    ))).convert("RGB")


def difference(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    page.set_default_timeout(45000)
    errors, textures = [], set()
    page.on("pageerror", lambda error: errors.append(str(error)))

    def check_response(response):
        name = response.url.rsplit("/", 1)[-1]
        if name.startswith(("pano-", "panorama-")) and name.endswith(".webp"):
            if response.ok:
                textures.add(name)
            else:
                errors.append(f"{response.status} {name}")

    page.on("response", check_response)
    page.goto(route + "#cabins")
    for cabin, codes in classes.items():
        page.locator(f"[data-cabin={cabin}]").click()
        for code in codes:
            page.locator(f".seat-tag[aria-label^='View seat {code},']").click()
            expect(page.locator("#renderer")).to_have_attribute("data-seat-view", "model", timeout=90000)
            expect(page.locator("#world-caption")).to_contain_text(code + " · 3D passenger view")
            page.get_by_role("button", name="Cabin panorama", exact=True).click()
            expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code, timeout=90000)
            assert page.url.endswith("#seat/" + code + "/panorama")
            expect(page.locator("#world-caption")).to_contain_text(code + " · 360° panorama")
            texture = ("panorama-" + cabin if code in base_photos else "pano-" + code.lower()) + ".webp"
            assert texture in textures, (code, texture, textures)
            if args.output:
                page.screenshot(path=args.output / (code + ".jpg"), quality=87)
            expect(page.locator("[data-turn]")).to_have_count(0)
            page.locator("#renderer canvas").first.focus()
            samples = [sample(page)]
            # The camera turns .006 radians per CSS pixel. Preserve fractional
            # pointer coordinates so a full turn lands on the original texture.
            quarter_turn = math.tau / (4 * .006)
            for _ in range(4):
                page.mouse.move(720, 375)
                page.mouse.down()
                page.mouse.move(720 - quarter_turn, 375, steps=4)
                page.mouse.up()
                samples.append(sample(page))
            assert all(difference(samples[0], s) > 5.0 for s in samples[1:4]), (code, "missing viewing direction")
            wrap_error = difference(samples[0].resize((32, 24)), samples[4].resize((32, 24)))
            assert wrap_error < 2.5, (code, "rotation failed to wrap", round(wrap_error, 2))
            page.get_by_role("button", name="Other seats").click()
        print(cabin, ", ".join(codes), flush=True)
        page.get_by_role("button", name="All cabins").click()
    assert len(textures) == 20 and not errors, (textures, errors)
    browser.close()
print("All 20 seats loaded distinct 360-degree panoramas and completed a full turn.")
