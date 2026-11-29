"""Compare the actual WebGL frames and camera poses produced by pointer/keyboard input."""

import math
from io import BytesIO

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import expect


def framebuffer(page, element):
    """Sample the visible middle of the canvas, away from dock/heading UI."""
    box = element.bounding_box()
    assert box, "Model is outside the viewport"
    screen = page.viewport_size
    left, top = max(0, box["x"]), max(0, box["y"])
    right = min(screen["width"], box["x"] + box["width"])
    bottom = min(screen["height"], box["y"] + box["height"])
    w, h = right - left, bottom - top
    assert min(w, h) > 80, (box, screen)
    image = Image.open(BytesIO(page.screenshot(timeout=30000))).convert("RGB")
    return image.crop((left + 0.18 * w, top + 0.30 * h, left + 0.82 * w, top + 0.71 * h)).resize((160, 90))


def difference(a, b):
    delta = ImageChops.difference(a, b)
    percent = 100 * sum(value >= 9 for value in delta.convert("L").getdata()) / (delta.width * delta.height)
    return {
        "changedPercent": round(percent, 2),
        "meanRGBDelta": round(sum(ImageStat.Stat(delta).mean) / 3, 2),
    }


def wait_frames(page):
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")


def pose(canvas):
    def vector(name):
        raw = canvas.get_attribute("data-" + name)
        assert raw, "No rendered camera " + name
        v = [float(value) for value in raw.split(",")]
        assert len(v) == 3 and all(math.isfinite(n) for n in v), (name, raw)
        return v

    return {"eye": vector("eye"), "forward": vector("forward")}


def seat_pose(canvas, stand):
    p = pose(canvas)
    x, height, z = p["eye"]
    dx, _, dz = p["forward"]
    # The survey uses north-positive Z. The Three.js world uses south-positive Z.
    direction = {"north": dz, "west": dx, "east": -dx}[stand]
    assert direction > 0.65 and 0.9 < height < 36, (stand, p)
    assert (
        z < -52.5 and abs(x) < 34
        if stand == "north"
        else (x < -34 if stand == "west" else x > 34) and abs(z) < 45
    ), (stand, p)
    return p


def read_angle(pano, axis):
    value = pano.get_attribute("data-" + axis)
    assert value is not None, f"Missing {axis} on seat camera"
    return float(value)


def signed_angle(a, b):
    return (b - a + 180) % 360 - 180


def touch_point(page, kind, x=None, y=None):
    # One input session supplies every touch throughout the journey, including drags and taps.
    session = getattr(page, "_matchday_touch_session", None)
    if session is None:
        session = page.context.new_cdp_session(page)
        page._matchday_touch_session = session
    points = [] if x is None else [{"id": 1, "x": x, "y": y}]
    session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})


def touch_tap(page, x, y):
    touch_point(page, "touchStart", x, y)
    # Hold for a few touch sampling intervals, like a stationary finger tap.
    page.wait_for_timeout(70)
    touch_point(page, "touchEnd")


def tap_control(page, control):
    expect(control).to_be_visible()
    expect(control).to_be_enabled()
    control.scroll_into_view_if_needed()
    x, y, reachable = (
        control.evaluate("""el => {const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
        return [x,y,el.contains(document.elementFromPoint(x,y))];}""")
    )
    assert reachable, (str(control), x, y)
    touch_tap(page, x, y)


def drag(page, canvas, dx, dy, touch=False):
    box = canvas.bounding_box()
    assert box
    x = box["x"] + box["width"] * 0.50 - dx / 2
    y = box["y"] + box["height"] * 0.48 - dy / 2
    assert page.evaluate(
        "([x,y]) => document.elementFromPoint(x,y)?.matches('[data-venue-camera]')", [x, y]
    ), (x, y)
    if touch:
        touch_point(page, "touchStart", x, y)
        for n in range(1, 9):
            touch_point(page, "touchMove", x + dx * n / 8, y + dy * n / 8)
        touch_point(page, "touchEnd")
    else:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y + dy, steps=8)
        page.mouse.up()
    wait_frames(page)


def rotate_drag(page, canvas, pano, axis, degrees, touch=False):
    """Calibrate gain from a short physical drag, then traverse each requested angle."""
    original = read_angle(pano, axis)
    dx = 52 if axis == "yaw" else 0
    dy = 52 if axis == "pitch" else 0
    drag(page, canvas, dx, dy, touch)
    now = read_angle(pano, axis)
    travelled = signed_angle(original, now)
    gain = travelled / 52
    assert 0.005 < abs(gain) < 4, (axis, original, now, gain)
    box = canvas.bounding_box()
    length = box["width" if axis == "yaw" else "height"]
    cap = min(length * 0.48, 76 / abs(gain))
    for _ in range(18):
        remaining = degrees - travelled
        if abs(remaining) < 1.6:
            return travelled
        distance = max(-cap, min(cap, remaining / gain))
        drag(page, canvas, distance if axis == "yaw" else 0, distance if axis == "pitch" else 0, touch)
        new = read_angle(pano, axis)
        travelled += signed_angle(now, new)
        now = new
    raise AssertionError(f"{axis} drag travelled {travelled:.2f}° of {degrees:.2f}°")


def full_sphere(review, page, canvas):
    pano = page.locator("[data-panorama]").first
    expect(pano).to_have_attribute("data-seat", "b12")
    forward_pose = seat_pose(canvas, "north")
    forward = framebuffer(page, canvas)
    review.capture(page, "03-north-b12-pitch")
    initial_yaw = read_angle(pano, "yaw")
    initial_pitch = read_angle(pano, "pitch")

    first_half = rotate_drag(page, canvas, pano, "yaw", 180)
    backwards = pose(canvas)
    dot = sum(a * b for a, b in zip(forward_pose["forward"], backwards["forward"]))
    assert dot < -0.72 and math.dist(forward_pose["eye"], backwards["eye"]) < 0.08, (
        dot,
        forward_pose,
        backwards,
    )
    rear = framebuffer(page, canvas)
    change = difference(forward, rear)
    assert change["changedPercent"] > 40 and change["meanRGBDelta"] > 11, change
    review.capture(page, "04-north-b12-rows-behind")
    second_half = rotate_drag(page, canvas, pano, "yaw", 360 - first_half)
    assert abs(signed_angle(initial_yaw, read_angle(pano, "yaw"))) < 2

    directions = {"rear": change}
    pitches = {}
    for name, angle in (("roof", 89), ("floor", -89)):
        # A new drag begins from the current look direction, never from a scripted angle.
        if name == "floor":
            page.locator("[data-reset-look]").click()
            wait_frames(page)
        rotate_drag(page, canvas, pano, "pitch", angle - read_angle(pano, "pitch"))
        direction = pose(canvas)
        assert direction["forward"][1] * (1 if name == "roof" else -1) > 0.998, (name, direction)
        assert math.dist(forward_pose["eye"], direction["eye"]) < 0.08
        pitches[name] = read_angle(pano, "pitch")
        sample = framebuffer(page, canvas)
        directions[name] = difference(forward, sample)
        assert directions[name]["changedPercent"] > 35, (name, directions[name])
        assert difference(rear, sample)["changedPercent"] > 18
        review.capture(page, "05-north-b12-canopy" if name == "roof" else "06-north-b12-underfoot")

    canvas.focus()
    page.keyboard.press("Home")
    wait_frames(page)
    assert abs(signed_angle(initial_yaw, read_angle(pano, "yaw"))) < 1
    assert abs(initial_pitch - read_angle(pano, "pitch")) < 1
    page.keyboard.press("ArrowRight")
    page.keyboard.press("ArrowUp")
    wait_frames(page)
    keyboard = [signed_angle(initial_yaw, read_angle(pano, "yaw")), read_angle(pano, "pitch") - initial_pitch]
    assert min(map(abs, keyboard)) > 0.1, keyboard
    page.locator("[data-reset-look]").click()
    wait_frames(page)
    home = difference(forward, framebuffer(page, canvas))
    assert home["meanRGBDelta"] < 12, ("Reset did not restore the pitch", home)
    return {
        "mouseHorizontalDegrees": round(first_half + second_half, 2),
        "pitchDegrees": pitches,
        "cameraEyeStayedWithinMetres": 0.08,
        "forwardAndReverseDot": round(dot, 3),
        "fieldComparedTo": directions,
        "resetVsOriginal": home,
        "keyboardAngleChanges": keyboard,
    }
