"""Measure native scrolling, presented video frames and their actual on-screen result."""

import hashlib
import math
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect

from panorama_checks import difference, framebuffer, pose, tap_control, touch_point, wait_frames
from site_checks import DEMO


RUNWAY = "[data-ground-runway]"
VIEW = "[data-ground-viewport]"
FILM = "video[data-walk-film]"


def observe_decoder(page):
    # A requestVideoFrameCallback reports a frame the browser sent for composition.
    # currentTime can update before decoding has delivered that frame.
    page.add_init_script("""(() => {
      const observing = new WeakSet();
      window.__walkoutPresented = {time:null, frames:0, at:0};
      window.__walkoutPaints=[];
      const install = video => {
        if (!(video instanceof HTMLVideoElement) || observing.has(video)) return;
        observing.add(video);
        const tick = (_, frame) => {
          window.__walkoutPresented = {time:frame.mediaTime, frames:frame.presentedFrames, at:performance.now()};
          window.__walkoutPaints.push({time:frame.mediaTime, opacity:Number(getComputedStyle(video).opacity)});
          if(window.__walkoutPaints.length>600) window.__walkoutPaints.shift();
          video.requestVideoFrameCallback(tick);
        };
        video.requestVideoFrameCallback(tick);
      };
      document.addEventListener('loadstart', e => install(e.target), true);
      document.addEventListener('loadedmetadata', e => install(e.target), true);
    })()""")


def walk_distance(page):
    return page.locator(RUNWAY).evaluate("""el => ({
      start:Math.round(scrollY+el.getBoundingClientRect().top),
      length:el.querySelector('#ground').offsetTop
    })""")


def wheel_to(page, fraction):
    route = walk_distance(page)
    target = round(route["start"] + route["length"] * fraction)
    page.mouse.wheel(0, target - page.evaluate("scrollY"))
    page.wait_for_function("y => Math.abs(scrollY-y)<=1.1", arg=target)
    wait_frames(page)


def swipe_to(page, fraction):
    """Move the document with a real touch sequence, with no programmatic scrolling."""
    route = walk_distance(page)
    target = round(route["start"] + route["length"] * fraction)
    height = page.viewport_size["height"]
    x = round(page.viewport_size["width"] * 0.48)
    for _ in range(18):
        delta = target - page.evaluate("scrollY")
        if abs(delta) <= 5:
            return
        distance = min(abs(delta), height * 0.42) + 15
        sign = 1 if delta > 0 else -1
        y = round(height * (0.72 if delta > 0 else 0.27))
        touch_point(page, "touchStart", x, y)
        for step in range(1, 7):
            touch_point(page, "touchMove", x, round(y - sign * distance * step / 6))
            page.wait_for_timeout(22)
        page.wait_for_timeout(140)
        touch_point(page, "touchEnd")
        wait_frames(page)
    raise AssertionError(("Touch failed to reach the landmark", target, page.evaluate("scrollY")))


def film_ready(page, portrait=False):
    expect(page.locator(RUNWAY)).to_have_attribute("data-motion", "full")
    expect(page.locator(VIEW)).to_have_attribute("data-film", "visible", timeout=30000)
    video = page.locator(FILM)
    video.wait_for(state="visible")
    props = video.evaluate("""v => ({
      decoderSource:new URL(v.currentSrc).protocol, size:[v.videoWidth,v.videoHeight], seconds:v.duration,
      paused:v.paused, autoplay:v.autoplay, controls:v.controls, ready:v.readyState
    })""")
    assert props["decoderSource"] in {"blob:", "http:"}, props
    assert props["size"] == ([720, 1520] if portrait else [1600, 900]), props
    assert props["paused"] and not props["autoplay"] and not props["controls"] and props["ready"] >= 2, props
    assert math.isclose(props["seconds"], 8.4, abs_tol=0.06), props
    return props


def sample(page):
    # Wait for the real decoder and a newly composited frame at this scroll time.
    page.wait_for_function(
        """() => {
      const v=document.querySelector('[data-walk-film]'), r=document.querySelector('[data-ground-runway]');
      const frame=window.__walkoutPresented;
      return v && r && frame && frame.time!==null && v.readyState>=2 && v.paused && !v.seeking &&
        performance.now()-frame.at>150 && Math.abs(frame.time-v.currentTime)<.061 &&
        Math.abs(v.currentTime-(1/120+Number(r.dataset.progress)*(v.duration-1/60)))<.021;
    }""",
        timeout=15000,
    )
    wait_frames(page)
    state = page.locator(FILM).evaluate("""v => {
      const r=document.querySelector('[data-ground-runway]'), f=window.__walkoutPresented;
      const canvas=document.createElement('canvas'); canvas.width=80; canvas.height=48;
      const ctx=canvas.getContext('2d'); ctx.drawImage(v,0,0,80,48);
      const data=ctx.getImageData(0,0,80,48).data;
      let hash=2166136261; for(let i=0;i<data.length;i++) hash=Math.imul(hash^data[i],16777619);
      return {progress:Number(r.dataset.progress), chapter:r.dataset.chapter, scrollY,
        decodedSeconds:Number(f.time.toFixed(3)), currentSeconds:Number(v.currentTime.toFixed(3)),
        presentedFrame:f.frames, decodedPixelHash:(hash>>>0).toString(16).padStart(8,'0')};
    }""")
    image = framebuffer(page, page.locator(VIEW))
    state["viewportPixelHash"] = hashlib.sha256(image.tobytes()).hexdigest()[:16]
    return state, image


def has_just_one_source(record, portrait):
    fetched = sorted({path for _, path in record["requests"] if path.endswith((".mp4", ".webm"))})
    assert fetched == [DEMO + "art/walkout-" + ("tall" if portrait else "wide") + ".mp4"], fetched
    return fetched[0]


def desktop_film(review):
    from demo_checks import keyboard_activate

    with review.visit(demo=True) as (page, traffic):
        observe_decoder(page)
        page.goto(review.base + DEMO)
        video = film_ready(page)
        canvas = page.locator("[data-venue-camera]")
        screen = page.viewport_size
        page.mouse.move(round(screen["width"] * 0.5), round(screen["height"] * 0.55))
        distance = walk_distance(page)
        assert distance["length"] > screen["height"]
        logo = page.locator(".mast").get_by_role("img", name="NasyrTech", exact=True)
        expect(logo).to_be_visible()
        assert page.get_by_role("link", name="NasyrTech home").get_attribute("href") == "https://www.nasyrtech.com/"
        assert page.get_by_role("link", name="Matchday Pass fixture").get_attribute("href") == DEMO
        for label in ("Use still views", "Skip to seating", "Use step-by-step booking"):
            assert page.get_by_text(label, exact=True).count() == 0, label
        assert logo.locator("img").evaluate_all(
            "imgs => imgs.length === 2 && imgs.every(i => i.complete && i.naturalWidth > 0)"
        )
        assert page.locator('link[rel="icon"]').get_attribute("href") == logo.locator(
            ".studio-symbol"
        ).get_attribute("src")

        states, views, changes = {}, {}, []
        stops = [0, 0.06, 0.12, 0.18, 0.24, 0.30, 0.36, 0.43, 0.49, 0.56, 0.63, 0.70, 0.77, 0.84, 0.90, 0.96]
        for i, position in enumerate(stops):
            wheel_to(page, position)
            state, image = sample(page)
            states[position], views[position] = state, image
            if i:
                changes.append(difference(views[stops[i - 1]], image))
            if position in (0, 0.43, 0.77):
                name = {
                    0: "09-west-players-tunnel",
                    0.43: "10-exit-facing-east-touchline",
                    0.77: "11-rising-above-the-pitch",
                }[position]
                review.capture(page, name)
        assert {state["chapter"] for state in states.values()} >= {"tunnel", "pitchside", "rise"}, states
        assert len({state["decodedPixelHash"] for state in states.values()}) == len(stops), states
        assert len({state["viewportPixelHash"] for state in states.values()}) == len(stops), states
        assert all(change["changedPercent"] > 3 and change["meanRGBDelta"] > 1.4 for change in changes), (
            changes
        )

        wheel_to(page, 0.99)
        _, just_before_map = sample(page)
        wheel_to(page, 1)
        expect(page.locator(VIEW)).to_have_attribute("data-scene", "overview")
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=45000)
        expect(page.locator('[data-stand-hit="north"]')).to_be_in_viewport()
        wait_frames(page)
        film_to_map = difference(just_before_map, framebuffer(page, page.locator(VIEW)))
        assert film_to_map["meanRGBDelta"] < 17, ("Abrupt visual handoff at the map", film_to_map)
        wheel_to(page, 0.30)
        reverse, reverse_view = sample(page)
        assert reverse["decodedPixelHash"] == states[0.30]["decodedPixelHash"], (states[0.30], reverse)
        reverse_change = difference(views[0.30], reverse_view)
        assert reverse_change["meanRGBDelta"] < 0.9, reverse_change
        page.wait_for_timeout(900)
        held, held_view = sample(page)
        assert held["decodedSeconds"] == reverse["decodedSeconds"] and held["scrollY"] == reverse["scrollY"]
        assert difference(reverse_view, held_view)["meanRGBDelta"] < 0.9
        page.evaluate("window.__walkoutPaints=[]")
        wheel_to(page, 1)
        expect(page.locator(VIEW)).to_have_attribute("data-scene", "overview")
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=45000)
        expect(page.locator('[data-stand-hit="north"]')).to_be_in_viewport()
        page.wait_for_function(
            "Number(getComputedStyle(document.querySelector('[data-walk-film]')).opacity)===0"
        )
        bridge = page.evaluate("""() => window.__walkoutPaints.filter(f => f.opacity>.1)
          .map(f=>Math.round(f.time*1000)/1000)""")
        bridge = sorted(set(t for t in bridge if held["decodedSeconds"] + 0.1 < t < video["seconds"] - 0.1))
        assert len(bridge) >= 4 and max(bridge) > video["seconds"] * 0.85, (
            "One large wheel event jumped directly from the tunnel to the selectable map",
            bridge,
        )
        overhead = pose(canvas)
        assert overhead["eye"][1] > 120, overhead
        wheel_to(page, 0)
        assert sample(page)[0]["decodedPixelHash"] == states[0]["decodedPixelHash"]
        page.keyboard.press("PageDown")
        page.wait_for_function("scrollY > 50")
        page.keyboard.press("Home")
        expect(page.locator(RUNWAY)).to_have_attribute("data-progress", "0.000")
        page.evaluate("""() => {
          document.querySelector('.skip-content').addEventListener('click',()=>{
            const start=performance.now();
            function mapped(){
              if(document.querySelector('[data-ground-viewport]').dataset.scene==='overview')
                window.__skipMilliseconds=Math.round(performance.now()-start);
              else requestAnimationFrame(mapped);
            }
            queueMicrotask(mapped);
          },{once:true,capture:true});
        }""")
        keyboard_activate(page, page.locator(".skip-content"))
        expect(page.locator("[data-open-stands]")).to_be_focused()
        page.wait_for_function("typeof window.__skipMilliseconds==='number'")
        skip_ms = page.evaluate("window.__skipMilliseconds")
        assert skip_ms < 350, ("Explicit skip waited for the film", skip_ms)
        page.mouse.wheel(0, distance["length"])
        page.wait_for_function(
            "document.querySelector('[data-immersive-stage]').getBoundingClientRect().top < -50"
        )
        page.goto("about:blank")
        page.goto(review.base + DEMO + "#ground/north/b14")
        expect(page.locator(VIEW)).to_have_attribute("data-scene", "view")
        expect(page.locator("[data-book-seat]")).to_be_in_viewport()
        return {
            "input": "native Chromium mouse wheel",
            "viewport": screen,
            "film": video,
            "requestedSource": has_just_one_source(traffic, False),
            "travelPixels": distance["length"],
            "forward": list(states.values()),
            "consecutiveVisibleChanges": changes,
            "lastPercentToInteractiveMapPixelChange": film_to_map,
            "reverseTo": reverse,
            "reverseVisibleChange": reverse_change,
            "heldMilliseconds": 900,
            "visibleFilmTimestampsOnSingleLargeWheel": bridge,
            "explicitSkipMilliseconds": skip_ms,
            "visibleMapEye": overhead["eye"],
            "nativeKeyboardScrollAndSkip": True,
            "mapReleasesDocument": True,
            "directSeatAfterSkip": "N12/B14",
        }


def without_webgl(review, phone):
    with review.visit(phone=phone, reduced=phone, demo=True, block_graphics=True) as (page, traffic):
        observe_decoder(page)
        page.goto(review.base + DEMO + ("?motion=full" if phone else ""))
        video = film_ready(page, phone)
        move = swipe_to if phone else wheel_to
        states, pictures = [], []
        for fraction in (0, 0.16, 0.32, 0.46, 0.66, 0.84, 0.32):
            move(page, fraction)
            state, image = sample(page)
            states.append(state)
            pictures.append(image)
        changes = [difference(a, b) for a, b in zip(pictures, pictures[1:])]
        assert all(d["changedPercent"] > 6 for d in changes), changes
        assert abs(states[-1]["decodedSeconds"] - states[2]["decodedSeconds"]) < 0.08
        assert len({p["decodedPixelHash"] for p in states[:6]}) == 6
        move(page, 1.005)
        expect(page.locator(VIEW)).to_have_attribute("data-scene", "overview")
        expect(page.locator(VIEW)).to_have_attribute("data-renderer", "webgl-unavailable")
        assert page.locator(FILM).evaluate("v => Number(getComputedStyle(v).opacity)===0")

        def activate(selector):
            control = page.locator(selector)
            if phone:
                tap_control(page, control)
            else:
                control.click()

        for selector in (
            "[data-open-stands]",
            '[data-hud-stand="west"]',
            "[data-open-seats]",
            '[data-hud-seat="b14"]',
        ):
            activate(selector)
        expect(page.locator(VIEW)).to_have_attribute("data-scene", "view")
        expect(page.locator("[data-sightline-dock]")).to_contain_text("€26")
        for selector in ("[data-book-seat]", "[data-hud-checkout]", "[data-hud-confirm]"):
            activate(selector)
        receipt = page.locator("[data-hud-confirmation]")
        for value in ("W04", "W3", "€26"):
            expect(receipt).to_contain_text(value)
        return {
            "input": "native touch swipes" if phone else "native mouse wheel",
            "viewport": page.viewport_size,
            "WebGL": "disabled on every canvas",
            "motionPreference": "OS reduce, explicit full motion URL" if phone else "no preference",
            "film": video,
            "requestedSource": has_just_one_source(traffic, phone),
            "samples": states,
            "visibleChanges": changes,
            "confirmation": "W04 · B14 · W3 · €26",
        }


def reduced_controls(review):
    with review.visit(demo=True, reduced=True) as (page, traffic):
        observe_decoder(page)
        page.goto(review.base + DEMO + "#walkout")
        runway, view = page.locator(RUNWAY), page.locator(VIEW)
        film_ready(page)
        expect(runway).to_have_attribute("data-transitions", "off")
        canvas = page.locator("[data-venue-camera]")
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=45000)
        opening = sample(page)[0]
        wheel_to(page, 0.24)
        moving = sample(page)[0]
        assert moving["decodedSeconds"] > opening["decodedSeconds"] + 1
        page.reload()
        film_ready(page)
        expect(runway).to_have_attribute("data-transitions", "off")
        page.goto(review.base + DEMO + "?motion=still#walkout")
        expect(runway).to_have_attribute("data-motion", "still")
        expect(runway).to_have_attribute("data-transitions", "off")
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=45000)
        original = pose(canvas)
        wheel_to(page, 0.23)
        assert pose(canvas) == original and view.get_attribute("data-film") != "visible"
        page.reload()
        expect(runway).to_have_attribute("data-motion", "still")
        page.goto(review.base + DEMO + "?motion=full#ground")
        expect(runway).to_have_attribute("data-transitions", "on")
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=45000)
        page.evaluate("""() => {
          const view=document.querySelector('[data-ground-viewport]');
          const camera=document.querySelector('[data-venue-camera]');
          window.__seatFlights={seats:new Set(),view:new Set()};
          new MutationObserver(()=>{
            const poses=window.__seatFlights[view.dataset.scene];
            if(poses && view.dataset.flight==='moving' && camera.dataset.eye) poses.add(camera.dataset.eye);
          }).observe(camera,{attributes:true,attributeFilter:['data-eye']});
        }""")
        page.locator('[data-stand-hit="north"]').click()
        expect(view).to_have_attribute("data-scene", "seats")
        expect(view).to_have_attribute("data-flight", "settled")
        page.locator("[data-open-seats]").click()
        page.locator('[data-hud-seat="b14"]').click()
        expect(view).to_have_attribute("data-scene", "view")
        expect(view).to_have_attribute("data-flight", "settled")
        motion_poses = page.evaluate("() => [window.__seatFlights.seats.size,window.__seatFlights.view.size]")
        assert min(motion_poses) >= 2, (
            "Missing animated stand or chair camera under explicit motion override",
            motion_poses,
        )
        page.locator("[data-book-seat]").click()
        assert urlsplit(page.url).fragment == "ground/north/b14/book"
        assert parse_qs(urlsplit(page.url).query)["motion"] == ["full"]
        return {
            "OSPreference": "reduce",
            "defaultMotion": "direct scroll with eased transitions disabled",
            "checkedQueryValues": ["full", "still"],
            "openingFilm": opening,
            "scrolledFilmAt24Percent": moving,
            "distinctMovingCameraPositionsIntoStandAndSeat": motion_poses,
            "motionParameterSurvivedSeatPricing": True,
        }


def missing_film(review):
    with review.visit(demo=True, block_film=True) as (page, traffic):
        page.goto(review.base + DEMO)
        viewport = page.locator(VIEW)
        canvas = page.locator("[data-venue-camera]")
        expect(canvas).to_have_attribute("data-materials", "ready", timeout=45000)
        assert viewport.get_attribute("data-film") != "visible"
        start = pose(canvas)
        opening = framebuffer(page, canvas)

        def camera_at(fraction):
            wheel_to(page, fraction)
            page.wait_for_function("""() => {
              const r=document.querySelector('[data-ground-runway]');
              return Math.abs(Number(r.style.getPropertyValue('--travel'))-Number(r.dataset.progress))<.00055;
            }""")
            wait_frames(page)
            return pose(canvas)

        forward = camera_at(0.20)
        backward = camera_at(0.10)
        assert start["eye"][0] < backward["eye"][0] < forward["eye"][0]
        exit_pose = camera_at(0.431)
        x, height, z = exit_pose["eye"]
        dx, _, dz = exit_pose["forward"]
        assert -45 < x < -33 and abs(z) < 3 and 1 < height < 2.3 and dx > 0.95, exit_pose
        box = canvas.bounding_box()
        fov = float(canvas.get_attribute("data-vfov"))
        half_horizontal = math.degrees(
            math.atan(math.tan(math.radians(fov / 2)) * box["width"] / box["height"])
        )
        bearings = []
        for end in (-52.5, 52.5):
            tx, tz = -x, end - z
            bearings.append(round(math.degrees(math.atan2(dx * tz - dz * tx, dx * tx + dz * tz)), 2))
        assert bearings[0] < -half_horizontal and bearings[1] > half_horizontal
        change = difference(opening, framebuffer(page, canvas))
        assert change["changedPercent"] > 22, change
        sweep = camera_at(0.55)
        centre = camera_at(0.69)
        assert sweep["eye"][0] > x + 12 and abs(sweep["eye"][2] - z) > 5, sweep
        assert math.hypot(centre["eye"][0], centre["eye"][2]) < 2 and centre["forward"][1] < -0.98, centre
        elevated = camera_at(0.77)
        wheel_to(page, 1)
        expect(viewport).to_have_attribute("data-scene", "overview")
        overhead = pose(canvas)
        assert height < elevated["eye"][1] < overhead["eye"][1] and overhead["eye"][1] > 120
        assert traffic["blocked_film"]
        return {
            "rejectedMovie": sorted(set(traffic["blocked_film"])),
            "fallback": "live shared stadium",
            "opening": start,
            "westTouchline": exit_pose,
            "lowLateralPitchPass": sweep,
            "directlyAboveCentreCircle": centre,
            "risingEye": elevated["eye"],
            "overheadEye": overhead["eye"],
            "horizontalHalfFOVDegrees": round(half_horizontal, 2),
            "goalBearingsDegrees": bearings,
            "visibleChangeOpeningToExit": change,
        }
