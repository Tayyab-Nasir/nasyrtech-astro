# /// script
# requires-python = ">=3.10"
# dependencies = ["playwright==1.58.0", "pillow>=11,<13"]
# ///
"""Check the rendered passenger camera and seat-view interactions on desktop and phone."""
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

# Physical centers in the cabin model, measured in metres as (across, aft).
seat_centers = {
    "1A": (-2.38, -20.50), "2K": (2.38, -18.08), "3E": (-.77, -15.66),
    "7A": (-2.38, -4.90), "9A": (-2.38, -1.32), "9F": (.73, -1.32),
    "10J": (2.16, .47), "12G": (.51, 4.05),
    "35A": (-2.75, -19.80), "36B": (-2.03, -18.63), "37K": (2.75, -17.46),
    "38E": (-.35, -16.29), "40G": (1.04, -13.95),
    "54A": (-2.91, -2.80), "54C": (-1.81, -2.80), "55G": (.86, -1.82),
    "56K": (2.91, -.84), "57E": (-.29, .14), "58H": (1.81, 1.12), "59K": (2.91, 2.10),
}
representatives = {"1A", "9F", "37K", "58H"}


def frame(page, label=None):
    page.evaluate("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
    width, height = page.viewport_size["width"], page.viewport_size["height"]
    if args.output and label:
        page.screenshot(path=args.output / (label + ".jpg"), quality=90)
    clip = {"x": int(width*.34), "y": int(height*.30), "width": int(width*.30), "height": int(height*.28)}
    pixels = page.screenshot(clip=clip, type="png")
    return Image.open(BytesIO(pixels)).convert("RGB").resize((100, 70))


def difference(a, b):
    return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3


def check_model(page, code):
    expect(page.locator("#renderer")).to_have_attribute("data-seat-view", "model", timeout=90000)
    expect(page.locator("#world-caption")).to_contain_text(code + " · 3D passenger view")
    expect(page.get_by_role("button", name="Cabin panorama", exact=True)).to_be_visible()
    expect(page.locator("#seat-details-toggle")).to_have_attribute("aria-expanded", "false")
    expect(page.locator("#seat-panel")).to_be_hidden()
    canvas = page.locator("#renderer canvas").first
    assert canvas.evaluate("""c => document.elementFromPoint(innerWidth*.5, innerHeight*.45) === c"""), (
        code, "seat UI blocks the passenger's central sightline")


def check_eye(page, code):
    # Sample the actual view matrix submitted for an instanced cabin draw.
    # Trigger a redraw with two cancelling key turns, without exposing production
    # internals or trusting a UI label for the camera position.
    matrix = page.locator("#renderer canvas").first.evaluate("""async canvas => {
        const gl = canvas.getContext('webgl2');
        const draw = gl.drawElementsInstanced;
        let view;
        gl.drawElementsInstanced = function(...args) {
            if (!view) {
                const program = this.getParameter(this.CURRENT_PROGRAM);
                // The passenger camera may render to an HDR target first.
                // Exclude orthographic shadow maps and fullscreen passes.
                const projection = this.getUniformLocation(program, 'projectionMatrix');
                const loc = this.getUniformLocation(program, 'viewMatrix');
                if (loc && projection && this.getUniform(program, projection)[11] === -1)
                    view = Array.from(this.getUniform(program, loc));
            }
            return draw.apply(this, args);
        };
        try {
            for (const key of ['ArrowLeft', 'ArrowRight']) {
                canvas.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true}));
            }
            for (let i = 0; i < 8 && !view; i++) await new Promise(requestAnimationFrame);
            return view;
        } finally { gl.drawElementsInstanced = draw; }
    }""")
    assert matrix and len(matrix) == 16, (code, "missing a rendered native 3D cabin")
    # Invert the rigid world-to-view transform to obtain the optical center.
    x, y, z = (-sum(matrix[col*4+r]*matrix[12+r] for r in range(3)) for col in range(3))
    across, aft = seat_centers[code]
    floor = 2.67 if int(code[:-1]) <= 12 else 0
    assert abs(x-across) <= .31 and abs(z-aft) <= .48, (code, "eye outside selected seat", x, z)
    assert 1.00 <= y-floor <= 1.50, (code, "seated eye height", y-floor)
    assert matrix[10] > .4 and abs(matrix[6]) < .44, (code, "opening sightline must face forward", matrix)


def rotate_quarter(page, device):
    width, height = page.viewport_size["width"], page.viewport_size["height"]
    x, y = width * (.83 if device else .56), height * .44
    dx = math.tau / (.006 * 4)
    if device:
        device.send("Input.dispatchTouchEvent", {"type":"touchStart", "touchPoints":[{"x":x,"y":y}]})
        for step in range(1, 6):
            device.send("Input.dispatchTouchEvent", {"type":"touchMove", "touchPoints":[{"x":x-dx*step/5,"y":y}]})
            page.wait_for_timeout(20)
        device.send("Input.dispatchTouchEvent", {"type":"touchEnd", "touchPoints":[]})
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x-dx, y, steps=5)
        page.mouse.up()


def check_turn(page, device, code, view):
    width = page.viewport_size["width"]
    name = f"{width}-{code}" + ("-panorama" if view == "panorama" else "")
    front = frame(page, name)
    samples = []
    for quarter in range(4):
        rotate_quarter(page, device)
        label = name + "-side" if code in representatives and quarter == 0 else None
        samples.append(frame(page, label))
    assert all(difference(front, sample) > 4 for sample in samples[:3]), (code, width, view, "missing direction")
    assert difference(front, samples[-1]) < 3, (code, width, view, "full turn did not wrap")
    return front


def check_modes(page, code, model_front):
    canvas = page.locator("#renderer canvas").first
    canvas.focus()
    page.keyboard.press("ArrowRight")
    model_rotated = frame(page)
    assert difference(model_front, model_rotated) > 3, (code, "keyboard model rotation")
    page.get_by_role("button", name="Cabin panorama", exact=True).click()
    expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code, timeout=90000)
    assert page.url.endswith("#seat/" + code + "/panorama")
    canvas.focus()
    page.keyboard.press("ArrowLeft")
    photo_rotated = frame(page)
    assert difference(model_front, photo_rotated) > 8, (code, "different rendered views")
    page.get_by_role("button", name="3D seat", exact=True).click()
    check_model(page, code)
    assert page.url.endswith("#seat/" + code)
    assert difference(model_rotated, frame(page)) < 3, (code, "model heading reset")
    page.get_by_role("button", name="Cabin panorama", exact=True).click()
    expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code)
    assert difference(photo_rotated, frame(page)) < 3, (code, "panorama heading reset")


def check_routes(page):
    for code, suffix, mode in [("1A", "/model", "model"), ("2K", "/panorama", "panorama")]:
        page.goto(app + "#seat/" + code + suffix)
        expect(page.locator("#renderer")).to_have_attribute("data-seat-view", mode, timeout=90000)
        page.get_by_role("button", name=f"Seat details for {code}", exact=True).click()
        page.get_by_role("button", name="Review seat details").click()
        expect(page.get_by_role("heading", name="Your selection.")).to_be_visible()
        page.get_by_role("button", name="Close booking summary").click()
        expect(page.locator("#renderer")).to_have_attribute("data-seat-view", mode)
        page.get_by_role("button", name="Get this seat").click()
        expect(page.locator("#pass-seat")).to_have_text(code)
        page.reload()
        expect(page.get_by_role("heading", name="Seat confirmed.")).to_be_visible()
        page.locator("[data-done]").click()
        expect(page.locator("#renderer")).to_have_attribute("data-seat-view", mode, timeout=90000)
        expected = "#seat/" + code + ("/panorama" if mode == "panorama" else "")
        assert page.url.endswith(expected)
    page.goto(app + "#cabin/first")
    page.get_by_role("button", name="View seat 2K, Window").click()
    check_model(page, "2K")
    page.get_by_role("button", name="Cabin panorama", exact=True).click()
    page.go_back()
    expect(page.locator("#stage")).to_have_attribute("data-mode", "cabin")
    page.go_forward()
    expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", "2K", timeout=90000)
    assert page.url.endswith("#seat/2K/panorama")


def check_unavailable_panorama(browser):
    context = browser.new_context(viewport={"width":1280, "height":800}, reduced_motion="reduce")
    page = context.new_page()
    failed = []

    def refuse_photo(route):
        failed.append(route.request.url)
        route.abort("failed")

    photo = "**/panorama-first.webp"
    page.route(photo, refuse_photo)
    page.goto(app + "#seat/1A/panorama", wait_until="domcontentloaded")
    expect(page).to_have_url(app + "#seat/1A", timeout=90000)
    assert failed, "The intentionally unavailable photo was never requested"
    check_model(page, "1A")
    check_eye(page, "1A")
    page.unroute(photo, refuse_photo)
    page.get_by_role("button", name="Cabin panorama", exact=True).click()
    expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", "1A", timeout=90000)
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    for width, height, touch in [(1280, 800, False), (390, 844, True)]:
        context = browser.new_context(viewport={"width":width, "height":height}, device_scale_factor=1,
                                      has_touch=touch, is_mobile=touch, reduced_motion="reduce")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" and
                ("Shader" in msg.text or "GL_INVALID" in msg.text) else None)
        device = context.new_cdp_session(page) if touch else None
        for i, code in enumerate(seat_centers):
            if not i:
                page.goto(app + "#seat/" + code)
            else:
                page.evaluate("seat => location.hash = 'seat/' + seat", code)
            check_model(page, code)
            canvas = page.locator("#renderer canvas").first
            canvas.focus()
            check_eye(page, code)
            front = check_turn(page, device, code, "model")
            if code in representatives:
                check_modes(page, code, front)
            if touch:
                if code not in representatives:
                    page.get_by_role("button", name="Cabin panorama", exact=True).click()
                expect(page.locator("#renderer")).to_have_attribute("data-panorama-seat", code, timeout=90000)
                check_turn(page, device, code, "panorama")
        if device:
            device.detach()
        check_routes(page)
        assert not errors, errors
        context.close()
        print(f"{width}px: all 20 first-person cameras and full turns, alternate views, booking and history passed.", flush=True)
    check_unavailable_panorama(browser)
    print("An unavailable panorama returned to the passenger model and could be retried.", flush=True)
    browser.close()
