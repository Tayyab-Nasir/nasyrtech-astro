"""Follow the same model from the overhead selection to a chair, its view and booking."""

import json
import math
import re
import time
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image, ImageDraw, ImageStat
from playwright.sync_api import expect

from demo_checks import axe_scan, keyboard_activate
from panorama_checks import (
    difference,
    drag,
    framebuffer,
    full_sphere,
    pose,
    read_angle,
    seat_pose,
    signed_angle,
    tap_control,
    touch_point,
    touch_tap,
    wait_frames,
)
from site_checks import DEMO


def open_ground(page, base, graphics=True):
    page.goto(base + DEMO + "#ground", wait_until="domcontentloaded")
    viewport = page.locator("[data-ground-viewport]")
    expect(viewport).to_be_visible()
    expect(viewport).to_have_attribute("data-scene", "overview")
    if graphics:
        expect(viewport).to_have_attribute("data-renderer", "webgl", timeout=60000)
        expect(canvas_for(page)).to_have_attribute("data-materials", "ready", timeout=60000)
        settle(page, viewport, "overview")
    box = viewport.bounding_box()
    screen = page.viewport_size
    overlap = min(box["y"] + box["height"], screen["height"]) - max(0, box["y"])
    assert overlap > 0.5 * screen["height"] and box["width"] > 0.85 * screen["width"], (box, screen)
    expect(page.locator("[data-open-stands]")).to_be_visible()
    return viewport


def settle(page, viewport, scene):
    expect(viewport).to_have_attribute("data-scene", scene, timeout=15000)
    expect(viewport).to_have_attribute("data-flight", "settled", timeout=30000)
    wait_frames(page)


def canvas_for(page):
    return page.locator("[data-venue-camera]").first


def is_canvas(page, x, y):
    return page.evaluate(
        "([x,y]) => !!document.elementFromPoint(x,y)?.matches('[data-venue-camera]')", [x, y]
    )


def get_projection(element, canvas):
    expect(element).to_have_attribute("data-projected-x", re.compile(r"-?\d"))
    box = canvas.bounding_box()
    local = [float(element.get_attribute("data-projected-" + axis)) for axis in ("x", "y")]
    return [box["x"] + local[0], box["y"] + local[1]]


def outline_points(viewport, slug, canvas):
    record = viewport.locator(f'[data-stand-hit="{slug}"]')
    expect(record).to_have_attribute("data-outline", re.compile(r".+,.+"))
    relative = record.get_attribute("data-outline")
    pairs = [tuple(float(value) for value in pair.split(",")) for pair in relative.strip().split()]
    assert len(pairs) >= 3 and all(len(pair) == 2 for pair in pairs), (slug, relative)
    box = canvas.bounding_box()
    return [(box["x"] + x, box["y"] + y) for x, y in pairs]


def sector_point(page, viewport, slug, touch=False):
    """Find a real unobstructed model pixel inside the projected 3D section."""
    canvas = canvas_for(page)
    outline = outline_points(viewport, slug, canvas)
    px, py = get_projection(viewport.locator(f'[data-stand-hit="{slug}"]'), canvas)
    cx = sum(x for x, _ in outline) / len(outline)
    cy = sum(y for _, y in outline) / len(outline)
    candidates = [(cx, cy), (px, py)]
    for fraction in (0.46, 0.65, 0.30, 0.79):
        candidates.extend((cx + (x - cx) * fraction, cy + (y - cy) * fraction) for x, y in outline)
    for x, y in candidates:
        if not is_canvas(page, x, y):
            continue
        if not touch:
            page.mouse.move(x, y)
            wait_frames(page)
            if viewport.get_attribute("data-hover-zone") != slug:
                continue
        return [round(x, 2), round(y, 2)]
    raise AssertionError(f"No real model pixel for {slug}: marker {[px, py]}, projected corners {outline}")


def visit_section(page, viewport, slug, touch=False):
    point = sector_point(page, viewport, slug, touch)
    if touch:
        touch_tap(page, *point)
    else:
        page.mouse.click(*point)
    settle(page, viewport, "seats")
    expect(page.locator("[data-bank-bar]")).to_contain_text(slug.title() + " Stand")
    return point


def chair_point(page, viewport, seat, touch=False):
    anchor = viewport.locator(f'[data-seat-hit="{seat}"]')
    x, y = get_projection(anchor, canvas_for(page))
    # Each sample is on the actual chair shell or wheelchair platform. Native list remains separate.
    for dx, dy in ((0, 0), (0, 2), (0, -2), (2, 0), (-2, 0), (0, 4), (0, -4), (4, 0), (-4, 0)):
        a, b = x + dx, y + dy
        if not is_canvas(page, a, b):
            continue
        if not touch:
            page.mouse.move(a, b)
            wait_frames(page)
            if viewport.get_attribute("data-hover-seat") != seat:
                continue
        return [round(a, 2), round(b, 2)]
    raise AssertionError(f"{seat} was not hittable on its real 3D geometry at {[x, y]}")


def open_seat(page, viewport, seat, touch=False):
    point = chair_point(page, viewport, seat, touch)
    if touch:
        touch_tap(page, *point)
    else:
        page.mouse.click(*point)
    settle(page, viewport, "view")
    dock = page.locator("[data-sightline-dock]")
    expect(dock).to_be_visible()
    expect(viewport).to_have_attribute("data-seat", seat)
    expect(dock.locator("[data-angle-label]")).to_contain_text(
        re.compile("row " + seat[0] + r",?\s+(?:space|seat) " + seat[1:], re.I)
    )
    view_box, dock_box = viewport.bounding_box(), dock.bounding_box()
    assert (
        dock_box["height"] < view_box["height"] * 0.32
        and dock_box["y"] > view_box["y"] + view_box["height"] * 0.55
    ), dock_box
    expect(dock.locator("[data-other-seats]")).to_have_text(re.compile("Other seats", re.I))
    expect(dock.locator("[data-book-seat]")).to_have_text(re.compile("Book this seat", re.I))
    expect(page.locator("[data-booking-drawer]")).not_to_be_visible()
    return dock, point


def sampled_edge(points, size):
    samples = []
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        steps = max(1, round(math.hypot(bx - ax, by - ay) / 4))
        for i in range(steps):
            x, y = round(ax + (bx - ax) * (i + 0.5) / steps), round(ay + (by - ay) * (i + 0.5) / steps)
            if 4 < x < size[0] - 4 and 4 < y < size[1] - 4:
                samples.append((x, y))
    return samples


def window_image(page):
    return Image.open(BytesIO(page.screenshot(timeout=30000))).convert("RGB")


def hover_lighting(before, after, outline, boxes, canvas_box):
    mask = Image.new("L", before.size)
    region = ImageDraw.Draw(mask)
    region.polygon(outline, fill=255)
    for box in boxes:
        region.rectangle(box, fill=0)
    start = ImageStat.Stat(before.convert("L"), mask)
    end = ImageStat.Stat(after.convert("L"), mask)
    x, y, w, h = (canvas_box[key] for key in ("x", "y", "width", "height"))
    centre = (int(x + 0.46 * w), int(y + 0.47 * h), int(x + 0.54 * w), int(y + 0.53 * h))
    field_before = ImageStat.Stat(before.crop(centre).convert("L")).mean[0]
    field_after = ImageStat.Stat(after.crop(centre).convert("L")).mean[0]
    assert start.count[0] > 120 and field_before > 20, (start.count, field_before, centre)
    return {
        "centrePitchLuminanceRatio": round(field_after / field_before, 3),
        "hoveredSectionLuminanceRatio": round(end.mean[0] / max(1, start.mean[0]), 3),
        "hoveredSectionDetailStandardDeviation": round(end.stddev[0], 2),
        "unobstructedSectionPixels": start.count[0],
    }


def edge_coverage(image, points):
    pix = image.load()
    marked = 0
    for x, y in points:
        # A few pixels of allowance for line width, perspective antialiasing and software MSAA.
        found = False
        for iy in range(y - 3, y + 4):
            for ix in range(x - 3, x + 4):
                r, g, b = pix[ix, iy]
                if r >= 175 and g >= 125 and r - b > 44 and g - b > 19:
                    found = True
                    break
            if found:
                break
        marked += found
    return round(100 * marked / len(points), 2)


def outlines(review):
    with review.visit(demo=True, reduced=True) as (page, _):
        viewport = open_ground(page, review.base)
        canvas = canvas_for(page)
        review.capture(page, "00-entire-stadium")
        evidence = {}
        for stand, block, price in (("north", "N12", 22), ("east", "E08", 30), ("west", "W04", 26)):
            page.mouse.move(2, 2)
            wait_frames(page)
            neutral = window_image(page)
            outline = outline_points(viewport, stand, canvas)
            point = sector_point(page, viewport, stand)
            tooltip = viewport.locator("[data-ground-tip]")
            expect(tooltip).to_be_visible()
            for term in (block, "7", "€" + str(price)):
                expect(tooltip).to_contain_text(term)
            # The tooltip has pointer-events:none, but it still occludes rendered pixels behind it.
            boxes = viewport.locator("[data-ground-tip], [data-stand-hit], [data-walk-map]").evaluate_all("""nodes =>
                nodes.filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden').map(el => {
                  const r=el.getBoundingClientRect(); return [r.left-2,r.top-2,r.right+2,r.bottom+2];
                })""")
            points = [
                (x, y)
                for x, y in sampled_edge(outline, neutral.size)
                if not any(left <= x <= right and top <= y <= bottom for left, top, right, bottom in boxes)
            ]
            assert len(points) >= 22, (block, len(points))
            before = edge_coverage(neutral, points)
            deadline = time.monotonic() + 6
            while True:
                hovered = window_image(page)
                after = edge_coverage(hovered, points)
                light = hover_lighting(neutral, hovered, outline, boxes, canvas.bounding_box())
                if after > 50 and after - before > 25 and light["centrePitchLuminanceRatio"] < 0.84:
                    break
                assert time.monotonic() < deadline, (block, "gold perimeter percent", before, after, light)
            assert light["hoveredSectionLuminanceRatio"] > light["centrePitchLuminanceRatio"] + 0.12, light
            assert light["hoveredSectionDetailStandardDeviation"] > 5, light
            evidence[block] = {
                "raycastAt": point,
                "tooltip": tooltip.inner_text(),
                "sampledPoints": len(points),
                "goldPerimeterPercentBefore": before,
                "goldPerimeterPercentAfter": after,
                "lighting": light,
            }
            if stand == "north":
                review.capture(page, "01-north-compartment-hover")
        return evidence


def book(page, dock, touch=False):
    action = dock.locator("[data-book-seat]")
    if touch:
        tap_control(page, action)
    else:
        action.click()
    drawer = page.locator("[data-booking-drawer]")
    expect(drawer).to_be_visible()
    return drawer


def assert_total(scope, amount):
    total = scope.locator("[data-hud-total], [data-review-total], [data-pass-total]")
    expect(total).to_have_text("€" + str(amount))


def desktop(review):
    with review.visit(demo=True, observe_model=True) as (page, network):
        viewport = open_ground(page, review.base)
        canvas = canvas_for(page)
        initial = pose(canvas)
        overhead = framebuffer(page, canvas)
        page.mouse.move(*get_projection(viewport.locator('[data-stand-hit="north"]'), canvas))
        page.mouse.wheel(0, 360)
        deadline = time.monotonic() + 12
        while time.monotonic() < deadline:
            wait_frames(page)
            moved = pose(canvas)
            change = difference(overhead, framebuffer(page, canvas))
            if math.dist(initial["eye"], moved["eye"]) > 0.30 and change["changedPercent"] > 4:
                break
        else:
            raise AssertionError(("No physical camera approach on scroll", initial, moved, change))
        section_point = visit_section(page, viewport, "north")
        bank = framebuffer(page, canvas)
        zoom = difference(overhead, bank)
        assert zoom["changedPercent"] > 32, zoom
        point = chair_point(page, viewport, "b13")
        page.mouse.click(*point)
        expect(viewport).to_have_attribute("data-scene", "seats")
        tip = viewport.locator("[data-ground-tip]")
        expect(tip).to_contain_text("Sold out", ignore_case=True)
        chair_point(page, viewport, "b14")
        for token in ("14", "Restricted", "€22"):
            expect(tip).to_contain_text(token, ignore_case=True)
        review.capture(page, "02-north-chairs-and-restricted-seat")
        dock, seat_point = open_seat(page, viewport, "b14")
        expect(dock.locator("[data-dock-total]")).to_have_text("€22")
        b14 = seat_pose(canvas, "north")
        restricted = framebuffer(page, canvas)
        review.capture(page, "north-b14-restricted-sightline")
        dock.locator("[data-other-seats]").click()
        settle(page, viewport, "seats")
        dock, _ = open_seat(page, viewport, "b14")
        drawer = book(page, dock)
        expect(drawer).to_contain_text("rail", ignore_case=True)
        assert_total(drawer, 22)
        assert drawer.evaluate("el => el.contains(document.activeElement)"), (
            "Pricing panel did not receive focus"
        )
        page.keyboard.press("Escape")
        expect(drawer).not_to_be_visible()
        expect(dock.locator("[data-book-seat]")).to_be_focused()
        drawer = book(page, dock)
        choice = drawer.locator("[data-alternate]")
        expect(choice).to_contain_text("B12")
        choice.click()
        settle(page, viewport, "view")
        expect(dock.locator("[data-dock-total]")).to_have_text("€28")
        b12 = seat_pose(canvas, "north")
        separation = round(math.dist(b12["eye"], b14["eye"]), 3)
        assert 0.5 < separation < 3.3 and abs(b12["eye"][1] - b14["eye"][1]) < 0.35, (b12, b14)
        changed = difference(restricted, framebuffer(page, canvas))
        assert changed["changedPercent"] > 3, changed
        sphere = full_sphere(review, page, canvas)
        drawer = book(page, dock)
        expect(drawer).to_contain_text(re.compile("seat 12", re.I))
        assert_total(drawer, 28)
        drawer.locator("[data-hud-checkout]").click()
        price = page.locator("[data-hud-review]")
        assert_total(price, 28)
        price.locator("[data-hud-confirm]").click()
        receipt = page.locator("[data-hud-confirmation]")
        for attr, value in (
            ("stand", "North Stand"),
            ("block", "N12"),
            ("row", "B"),
            ("number", "12"),
            ("gate", "N2"),
        ):
            expect(receipt.locator("[data-pass-" + attr + "]")).to_have_text(value)
        assert_total(receipt, 28)
        stats = page.evaluate("window.__matchdayObservedDraws")
        assert stats["triangles"] > 10000 and stats["largestInstanceBatch"] >= 10, stats
        gl = canvas.evaluate("""c => {const gl=c.getContext('webgl2'), info=gl?.getExtension('WEBGL_debug_renderer_info'); return gl && {
            version:gl.getParameter(gl.VERSION), renderer:info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
            depth:gl.getContextAttributes().depth,
            size:[gl.drawingBufferWidth,gl.drawingBufferHeight]};}""")
        assert gl and gl["depth"] and min(gl["size"]) > 180, gl
        return {
            "viewport": "1440x900",
            "webgl": gl,
            "observedGLCalls": stats,
            "overviewEye": initial["eye"],
            "approachEye": moved["eye"],
            "scrollFrameChange": change,
            "sectionZoom": zoom,
            "sectionHit": section_point,
            "B14Hit": seat_point,
            "B14": b14,
            "B12": b12,
            "seatEyeSeparationMetres": separation,
            "adjacentSeatFrameChange": changed,
            "panorama": sphere,
            "allInEUR": [22, 28],
            "gate": "N2",
            "unavailableSeatClickStayedInBank": "B13",
            "requestsToExternalHosts": len(network["blocked"]),
        }


def phone(review):
    from scroll_checks import film_ready, observe_decoder, sample, swipe_to

    with review.visit(phone=True, demo=True) as (page, _):
        observe_decoder(page)
        page.goto(review.base + DEMO)
        viewport = page.locator("[data-ground-viewport]")
        film_ready(page, portrait=True)
        review.capture(page, "12-phone-tunnel-landing")
        swipes = {}
        for fraction, chapter in ((.22,"tunnel"),(.47,"pitchside"),(.73,"rise")):
            swipe_to(page,fraction)
            state, _ = sample(page)
            assert state["chapter"] == chapter, state
            swipes[chapter] = state["decodedSeconds"]
        assert 0 < swipes["tunnel"] < swipes["pitchside"] < swipes["rise"]
        swipe_to(page,1.005)
        canvas = canvas_for(page)
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=60000)
        settle(page, viewport, "overview")
        north = viewport.locator('[data-stand-hit="north"]')
        expect(north).to_be_in_viewport()
        expect(page.get_by_role("heading",level=1)).to_contain_text("FC Barcelona",ignore_case=True)
        north_clear = north.evaluate("""pin => {
          const p=pin.getBoundingClientRect(), title=document.querySelector('.fixture-id');
          const f=title.getBoundingClientRect(), s=getComputedStyle(title);
          const intersection=Math.max(0,Math.min(p.right,f.right)-Math.max(p.left,f.left))
            *Math.max(0,Math.min(p.bottom,f.bottom)-Math.max(p.top,f.top));
          return {label:pin.textContent.trim(), reachable:pin.contains(document.elementFromPoint(
            p.x+p.width/2,p.y+p.height/2)), visibleTitleOverlapPx:
            f.width<2 || f.height<2 || s.opacity==='0' || s.display==='none' ? 0 : intersection};
        }""")
        assert north_clear["reachable"] and north_clear["visibleTitleOverlapPx"] == 0, north_clear
        portal = viewport.locator("[data-walk-map]")
        portal_box = portal.bounding_box()
        assert min(portal_box["width"], portal_box["height"]) >= 44, portal_box
        tap_control(page,portal)
        film_ready(page, portrait=True)
        expect(viewport).to_have_attribute("data-scene","tunnel")
        opening = sample(page)[0]
        swipe_to(page,.18)
        moved = sample(page)[0]
        assert moved["decodedSeconds"] > opening["decodedSeconds"] + 1, (opening,moved)
        swipe_to(page, 1.005)
        settle(page, viewport, "overview")
        tap_control(page, viewport.locator('[data-stand-hit="west"]'))
        settle(page, viewport, "seats")
        expect(page.locator("[data-bank-bar]")).to_contain_text("W04")
        tap_control(page, page.locator("[data-all-stands]"))
        settle(page, viewport, "overview")
        stand_point = visit_section(page, viewport, "east", touch=True)
        dock, seat_point = open_seat(page, viewport, "p01", touch=True)
        canvas = canvas_for(page)
        east = seat_pose(canvas, "east")
        review.capture(page, "07-phone-east-platform-view")
        fresh_history = page.evaluate("history.length")
        drawer = book(page, dock, touch=True)
        assert page.evaluate("history.length") == fresh_history + 1
        expect(page.locator("[data-hud-review]")).not_to_be_visible()
        tap_control(page, drawer.locator("[data-close-seat]"))
        expect(dock).to_be_visible()
        action_box = dock.locator("[data-book-seat]").bounding_box()
        x = action_box["x"] + action_box["width"] / 2
        y = action_box["y"] + action_box["height"] / 2
        touch_point(page, "touchStart", x, y)
        touch_point(page, "touchMove", x + 28, y)
        touch_point(page, "touchEnd")
        page.wait_for_timeout(200)
        expect(drawer).not_to_be_visible()
        pano = page.locator("[data-panorama]").first
        yaw, pitch = read_angle(pano, "yaw"), read_angle(pano, "pitch")
        before = framebuffer(page, canvas)
        scroll = page.evaluate("scrollY")
        drag(page, canvas, 115, -72, touch=True)
        delta = [signed_angle(yaw, read_angle(pano, "yaw")), read_angle(pano, "pitch") - pitch]
        assert min(map(abs, delta)) > 4 and abs(page.evaluate("scrollY") - scroll) < 3, (delta, scroll)
        mobile_pixels = difference(before, framebuffer(page, canvas))
        assert mobile_pixels["changedPercent"] > 18, mobile_pixels
        expect(dock.locator("[data-dock-total]")).to_have_text("€36")
        after_drag_history = page.evaluate("history.length")
        drawer = book(page, dock, touch=True)
        assert page.evaluate("history.length") == after_drag_history + 1
        assert urlsplit(page.url).fragment == "ground/east/p01/book"
        expect(page.locator("[data-hud-review]")).not_to_be_visible()
        after_drag_waits = []
        for wait_ms in (80, 180, 350):
            tap_control(page, drawer.locator("[data-close-seat]"))
            expect(dock).to_be_visible()
            drag(page, canvas, 52, 12, touch=True)
            old_length = page.evaluate("history.length")
            page.wait_for_timeout(wait_ms)
            drawer = book(page, dock, touch=True)
            assert page.evaluate("history.length") == old_length + 1
            expect(page.locator("[data-hud-review]")).not_to_be_visible()
            after_drag_waits.append(wait_ms)
        checkbox = drawer.get_by_role("checkbox", name=re.compile("companion", re.I))
        tap_control(page, drawer.locator("[data-hud-pair-field]"))
        expect(checkbox).to_be_checked()
        assert_total(drawer, 36)
        tap_control(page, drawer.locator("[data-hud-checkout]"))
        tap_control(page, page.locator("[data-hud-review] [data-hud-confirm]"))
        receipt = page.locator("[data-hud-confirmation]")
        for label in ("East Stand", "E08", "E1", "P02"):
            expect(receipt).to_contain_text(label)
        expect(receipt).to_contain_text(re.compile("level|step.free", re.I))
        assert_total(receipt, 36)
        assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth+1")
        review.capture(page, "08-phone-wheelchair-companion-confirmation")
        return {
            "viewport": "390x844 touch",
            "nativeSwipeDecodedSeconds": swipes,
            "unobscuredNorthBlockOnPhone": north_clear,
            "separateWestTouchTargets": {
                "bank": "W04",
                "playersTunnelSize": [portal_box["width"], portal_box["height"]],
            },
            "sectionHit": stand_point,
            "platformHit": seat_point,
            "eastPlatformPose": east,
            "realTouchYawAndPitchDegrees": delta,
            "freshAndPostDragBookSteps": [1, 1],
            "stationaryPostDragTapChecks": {
                "minimumWaitsMs": after_drag_waits,
                "fingerDwellMs": 70,
                "stepsEach": 1,
            },
            "movingFingerOnBookKeptSightline": True,
            "frameChange": mobile_pixels,
            "pairedTotalEUR": 36,
            "gate": "E1",
        }


def static_model_view(review):
    with review.visit(demo=True, reduced=True) as (page, _):
        p = "view/west/c13/"
        page.goto(review.base + DEMO + p)
        trigger = page.locator("[data-launch-view]")
        expect(trigger).to_be_visible()
        trigger.click()
        canvas = page.locator("[data-venue-camera]:visible").first
        expect(canvas).to_be_visible(timeout=30000)
        pano = page.locator('[data-panorama][data-stand="west"][data-seat="c13"]').first
        expect(pano).to_have_attribute("data-yaw", re.compile(r"[-\d]"), timeout=30000)
        wait_frames(page)
        west = seat_pose(canvas, "west")
        start = read_angle(pano, "yaw")
        drag(page, canvas, 120, -25)
        change = signed_angle(start, read_angle(pano, "yaw"))
        assert abs(change) > 4, change
        return {"directView": p, "renderedWestPose": west, "yawChange": change}


def all_places(review):
    ground = Path(__file__).resolve().parents[2] / "labs/matchday-pass/src/experience/venue-layout.json"
    layout = json.loads(ground.read_text(encoding="utf-8"))
    eyes, unavailable, surrounding, largest_error = {}, [], {}, 0.0
    with review.visit(demo=True, reduced=True) as (page, _):
        viewport = open_ground(page, review.base)
        canvas = canvas_for(page)
        for stand, section in layout["stands"].items():
            visit_section(page, viewport, stand)
            b11 = get_projection(viewport.locator('[data-seat-hit="b11"]'), canvas)
            b12 = get_projection(viewport.locator('[data-seat-hit="b12"]'), canvas)
            # Walk along row B from the released allocation to the next real seat shell.
            found = False
            for places in (1, 2, 3, 4):
                x = b11[0] + places * (b11[0] - b12[0])
                y = b11[1] + places * (b11[1] - b12[1])
                if not is_canvas(page, x, y):
                    continue
                page.mouse.move(x, y)
                wait_frames(page)
                if viewport.get_attribute("data-hover-seat") == "unreleased":
                    page.mouse.click(x, y)
                    expect(viewport).to_have_attribute("data-scene", "seats")
                    tip = viewport.locator("[data-ground-tip]")
                    expect(tip).to_contain_text("Not released for this fixture")
                    surrounding[section["block"]] = tip.inner_text()
                    found = True
                    break
            assert found, ("Surrounding row could not be inspected", stand)
            forward = section["forward"]
            right = [-forward[2], 0, forward[0]]
            for seat, (offset, rise, towards) in layout["seatOffsets"].items():
                if seat in {"b13", "c11", "p02"}:
                    point = chair_point(page, viewport, seat)
                    page.mouse.click(*point)
                    expect(viewport).to_have_attribute("data-scene", "seats")
                    label = "Companion" if seat == "p02" else "Sold out"
                    expect(viewport.locator("[data-ground-tip]")).to_contain_text(label, ignore_case=True)
                    unavailable.append(section["block"] + "/" + seat.upper())
                    continue
                dock, _ = open_seat(page, viewport, seat)
                actual = seat_pose(canvas, stand)["eye"]
                expected = [section["eye"][i] + right[i] * offset + forward[i] * towards for i in range(3)]
                expected[1] += rise
                expected[2] *= -1  # Convert survey north to renderer south.
                error = math.dist(actual, expected)
                assert error < 0.03, (stand, seat, actual, expected)
                eyes[section["block"] + "/" + seat.upper()] = actual
                largest_error = max(largest_error, error)
                dock.locator("[data-other-seats]").click()
                settle(page, viewport, "seats")
            page.locator("[data-all-stands]").click()
            settle(page, viewport, "overview")
    assert len({tuple(value) for value in eyes.values()}) == 21 and len(unavailable) == 9
    return {
        "bookableModelEyeCoordinatesMetres": eyes,
        "maximumMapErrorMetres": round(largest_error, 5),
        "unavailableOrCompanionOnlyPlaceClicks": unavailable,
        "nearbyUnreleasedSeatInspections": surrounding,
    }


def keyboard(review):
    with review.visit(phone=True, reduced=True, demo=True, block_graphics=True) as (page, _):
        viewport = open_ground(page, review.base, graphics=False)
        keyboard_activate(page, page.locator("[data-open-stands]"))
        keyboard_activate(page, page.locator('[data-hud-stand="west"]'))
        expect(viewport).to_have_attribute("data-scene", "seats")
        keyboard_activate(page, page.locator("[data-open-seats]"))
        seat_list = page.locator("[data-hud-seat-list]")
        sold = seat_list.locator('[data-hud-seat="b13"]')
        expect(sold).to_be_disabled()
        expect(sold).to_contain_text("sold out", ignore_case=True)
        expect(seat_list.locator('[data-hud-seat="p02"]')).to_be_disabled()
        keyboard_activate(page, seat_list.locator('[data-hud-seat="b12"]'))
        expect(viewport).to_have_attribute("data-scene", "view")
        keyboard_activate(page, page.locator("[data-sightline-dock] [data-book-seat]"))
        drawer = page.locator("[data-booking-drawer]")
        assert_total(drawer, 32)
        keyboard_activate(page, drawer.locator("[data-hud-checkout]"))
        keyboard_activate(page, page.locator("[data-hud-review] [data-hud-confirm]"))
        receipt = page.locator("[data-hud-confirmation]")
        expect(receipt).to_contain_text("W04")
        expect(receipt).to_contain_text("W3")
        assert_total(receipt, 32)
        return {
            "viewport": "390x844",
            "pointerActions": 0,
            "WebGL": "unavailable",
            "reducedMotion": True,
            "soldOutAndCompanionOnlyDisabled": True,
            "allInEUR": 32,
        }


def history(review):
    with review.visit(demo=True, reduced=True) as (page, _):
        viewport = open_ground(page, review.base)
        canvas = canvas_for(page)
        original = pose(canvas)
        page.mouse.move(420, 260)
        wait_frames(page)
        assert math.dist(original["eye"], pose(canvas)["eye"]) < 0.02, (
            "Unrequested camera drift with reduced motion"
        )
        page.locator("[data-open-stands]").click()
        page.locator('[data-hud-stand="west"]').click()
        page.locator("[data-open-seats]").click()
        page.locator('[data-hud-seat="b14"]').click()
        page.locator("[data-book-seat]").click()
        drawer = page.locator("[data-booking-drawer]")
        drawer.locator("[data-hud-checkout]").click()
        price = page.locator("[data-hud-review]")
        expect(price).to_be_visible()
        checkout_url = page.url
        page.go_back()
        expect(drawer).to_be_visible()
        assert_total(drawer, 26)
        page.go_forward()
        expect(page).to_have_url(checkout_url)
        expect(price).to_be_visible()
        page.locator("[data-hud-confirm]").click()
        receipt = page.locator("[data-hud-confirmation]")
        receipt_url = page.url
        page.reload()
        expect(receipt).to_be_visible()
        settle(page, viewport, "view")
        assert_total(receipt, 26)
        receipt.get_by_role("button", name="Return to stadium").click()
        settle(page, viewport, "overview")
        return {
            "checkoutRestored": urlsplit(checkout_url).fragment,
            "confirmationAfterReload": urlsplit(receipt_url).fragment,
            "stableReducedMotionOverview": True,
            "allInEUR": 26,
        }


def live_accessibility(review):
    states = {}
    for phone in (False, True):
        with review.visit(phone=phone, demo=True, reduced=True) as (page, _):
            open_ground(page, review.base)
            for selector, mode in (
                ("[data-open-stands]", "stand-list"),
                ('[data-hud-stand="north"]', "compartment"),
                ("[data-open-seats]", "seat-list"),
                ('[data-hud-seat="p01"]', "sightline"),
                ("[data-book-seat]", "pricing"),
                ("[data-hud-checkout]", "checkout"),
                ("[data-hud-confirm]", "confirmation"),
            ):
                page.locator(selector).click()
                states[f"{'phone' if phone else 'desktop'} {mode}"] = axe_scan(page, review.axe)
    failures = {key: r["violations"] for key, r in states.items() if r["violations"]}
    assert not failures, failures
    return states


def selection_flights(review):
    results = []
    for phone, stand, seat in [(False, "north", "b12"), (True, "west", "c14")]:
        with review.visit(demo=True, phone=phone) as (page, _):
            viewport = open_ground(page, review.base)
            canvas = canvas_for(page)
            page.get_by_role("link", name="See ground map").click()
            settle(page, viewport, "overview")
            assert urlsplit(page.url).path == DEMO
            for scene, point in [
                ("seats", lambda: sector_point(page, viewport, stand, phone)),
                ("view", lambda: chair_point(page, viewport, seat, phone)),
            ]:
                xy = point()
                canvas.evaluate("""canvas => {
                    window.flightFrames = [];
                    window.flightObserver = new MutationObserver(() => {
                        if (canvas.dataset.flight === 'moving') {
                            window.flightFrames.push([canvas.dataset.eye, canvas.dataset.forward, performance.now()]);
                        }
                    });
                    window.flightObserver.observe(canvas, {attributes:true, attributeFilter:['data-frame']});
                }""")
                if phone:
                    touch_tap(page, *xy)
                else:
                    page.mouse.click(*xy)
                settle(page, viewport, scene)
                frames = page.evaluate("() => {flightObserver.disconnect(); return flightFrames}")
                positions = len({eye for eye, _, _ in frames})
                angles = len({direction for _, direction, _ in frames})
                assert min(positions, angles) >= 16, (phone, scene, positions, angles)
                duration = frames[-1][2] - frames[0][2]
                assert duration >= (1650 if scene == "seats" else 1250), (scene, duration)
                results.append({"phone": phone, "scene": scene, "positions": positions, "angles": angles,
                                "visibleMotionMs": round(duration)})
    return results


def poster_transitions(review):
    with review.visit(demo=True, block_graphics=True) as (page, _):
        viewport = open_ground(page, review.base, graphics=False)
        expect(viewport).to_have_attribute("data-renderer", "webgl-unavailable")
        for menu, option, scene in [("stands", "stand", "seats"), ("seats", "seat", "view")]:
            page.locator(f"[data-open-{menu}]").click()
            choice = "north" if scene == "seats" else "b12"
            page.locator(f'[data-hud-{option}="{choice}"]').click()
            expect(viewport).to_have_attribute("data-scene", scene)
            # Two rendered images overlap while the new view arrives, then the duplicate is removed.
            expect(viewport.locator("img.venue-poster")).to_have_count(2)
            expect(viewport.locator("img.venue-poster")).to_have_count(1)
        expect(page.locator("[data-book-seat]")).to_be_visible()
        return {"webgl": False, "stand": "north", "seat": "b12"}


def immersive_checks(review):
    checks = [
        ("Stand and seat clicks paint intermediate camera poses on desktop and touch", lambda: selection_flights(review)),
        ("Stand and seat fallback transitions without WebGL", lambda: poster_transitions(review)),
        (
            "Every physical home seat and all nine unavailable places match the venue map",
            lambda: all_places(review),
        ),
        (
            "Rendered compartment perimeters, availability and hover prices on three stands",
            lambda: outlines(review),
        ),
        ("Model raycast, seated 360° drag, scroll, restricted seat and booking", lambda: desktop(review)),
        ("Touch model selection, look around and wheelchair companion entry", lambda: phone(review)),
        (
            "Direct deep link activates the mapped West Stand 3D seat camera",
            lambda: static_model_view(review),
        ),
        ("Keyboard stadium lists and checkout with WebGL unavailable", lambda: keyboard(review)),
        ("Reduced motion, browser Back/Forward, reload and return", lambda: history(review)),
    ]
    if review.axe:
        checks.append(
            (
                "Automated A/AA checks across in-stadium panels and sightlines",
                lambda: live_accessibility(review),
            )
        )
    return checks
