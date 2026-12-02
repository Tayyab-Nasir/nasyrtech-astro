# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.58.0", "pillow>=11,<13"]
# ///
"""Exercise and photograph native seat inspection in every cabin."""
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
app = args.base.rstrip("/") + "/labs/emirates-seat-experience/?motion=reduce"


def image(page, name=None):
    page.evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
    data = page.screenshot(type="png")
    frame = Image.open(BytesIO(data)).convert("RGB")
    if args.output and name:
        frame.save(args.output / (name + ".jpg"), quality=92)
    width, height = frame.size
    return frame.crop((int(width * .28), int(height * .25),
                       int(width * .64), int(height * .65))).resize((120, 80))


def difference(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def check_model(page, code):
    expect(page.locator("#renderer")).to_have_attribute("data-seat-view", "model", timeout=90000)
    expect(page.locator("#seat-id")).to_have_text(code)
    expect(page.get_by_role("button", name="Cabin panorama", exact=True)).to_be_visible()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error"
            and ("Shader" in message.text or "GL_INVALID" in message.text) else None)
    page.set_default_timeout(30000)
    for code in ("1A", "9F", "37K", "58H"):
        # Cold navigation exercises the model link that a portfolio visitor can share.
        page.goto(app + "#seat/" + code + "/model", wait_until="domcontentloaded")
        check_model(page, code)
        canvas = page.locator("#renderer canvas").first
        canvas.focus()
        front = image(page, code)
        samples = [front]
        for quarter in range(4):
            page.mouse.move(700, 370)
            page.mouse.down()
            page.mouse.move(700 - math.tau / (.006 * 4), 370, steps=6)
            page.mouse.up()
            samples.append(image(page, code + "-side" if quarter == 0 else None))
        assert all(difference(front, sample) > 5 for sample in samples[1:4]), (code, "missing model direction")
        assert difference(front, samples[-1]) < 2.8, (code, "model wrap")
        page.get_by_role("button", name="Cabin panorama", exact=True).click()
        expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code, timeout=60000)
        assert not page.url.endswith("/model")
        canvas.focus()
        page.keyboard.press("ArrowLeft")
        passenger_view = image(page)
        assert difference(front, passenger_view) > 10, (code, "expected two distinct perspectives")
        page.get_by_role("button", name="3D seat", exact=True).click()
        check_model(page, code)
        assert page.url.endswith("/model")
        canvas.focus()
        page.keyboard.press("ArrowRight")
        assert difference(front, image(page)) > 3, (code, "keyboard model inspection")
        page.get_by_role("button", name="Cabin panorama", exact=True).click()
        expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code)
        assert difference(passenger_view, image(page)) < 3, (code, "passenger heading should be restored")
        print("Model, full rotation, keyboard, panorama and share link passed for", code, flush=True)
    assert not errors, errors
    browser.close()
