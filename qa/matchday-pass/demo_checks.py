"""Exercise the public controls of the fictional booking flow."""
import hashlib
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect

from site_checks import ARTICLE, CASE, DEMO, clean, fetch, raw_html


def link(page, label):
    return page.get_by_role("link", name=re.compile(re.escape(label), re.I)).first


def arrive(page, base, suffix):
    expect(page).to_have_url(re.compile("^" + re.escape(base + DEMO + suffix) + r"(?:[?#].*)?$"))
    # A URL can change as soon as navigation commits, before the new page's
    # stylesheet has arrived. Measure the rendered page after its load event.
    page.wait_for_load_state("load")
    assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1"), page.url
    assert not page.locator('input[type="text"], input[type="email"], input[type="tel"], input[type="password"], textarea').count()


def start(page, base, stand="north"):
    page.goto(base + DEMO + "stands/")
    arrive(page, base, "stands/")
    link(page, f"{stand.title()} Stand").click()
    arrive(page, base, f"seats/{stand}/")


def marker(page, region, seat):
    return page.get_by_role("region", name=region, exact=True).locator(f'[data-seat="{seat}"]')


def selected(page, seat):
    for region in ("Seat map", "Seat list"):
        target = marker(page, region, seat)
        expect(target).to_have_count(1)
        expect(target).to_have_attribute("aria-current", "true")
        expect(page.get_by_role("region", name=region, exact=True).locator('[aria-current="true"]')).to_have_count(1)
    expect(link(page, "Preview pitch view")).to_have_attribute("href", re.compile(f"/{seat}/"))


def price(page, expected):
    text = " ".join(page.locator("body").inner_text().split())
    assert re.search(r"(?:all.in(?: demo)? (?:total|price)|(?:demo )?total)[^€]{0,55}€\s*" +
                     str(expected) + r"(?:\.00)?\b", text, re.I), text


def entry(page, stand, block, gate, row, seat, access):
    text = " ".join(page.locator("main").inner_text().split())
    for required in (stand, block, gate, row, seat, access):
        assert re.search(required, text, re.I), (required, text)
    assert re.search(r"(mock|demo|concept)", text, re.I), text


def regular(review):
    with review.visit(demo=True) as (page, network):
        start(page, review.base)
        for region in ("Seat map", "Seat list"):
            sold = marker(page, region, "b13")
            assert sold.is_disabled() or sold.get_attribute("aria-disabled") == "true", region
        sold_list = marker(page, "Seat list", "b13").inner_text()
        assert re.search(r"sold.out", sold_list, re.I), sold_list
        assert re.search(r"restricted.view", marker(page, "Seat list", "b14").inner_text(), re.I)

        marker(page, "Seat map", "b12").click()
        selected(page, "b12")
        link(page, "Preview pitch view").click()
        arrive(page, review.base, "view/north/b12/")
        price(page, 28)
        text = page.locator("main").inner_text()
        assert "€26" in text and "€2" in text
        # Both browser Back and the explicit link should recover the chosen seat.
        page.go_back()
        selected(page, "b12")
        link(page, "Preview pitch view").click()
        link(page, "Change seat").click()
        selected(page, "b12")
        marker(page, "Seat list", "b14").click()
        selected(page, "b14")
        link(page, "Preview pitch view").click()
        arrive(page, review.base, "view/north/b14/")
        price(page, 22)
        expect(page.locator("main")).to_contain_text(re.compile(r"rail", re.I))
        expect(page.get_by_role("img", name=re.compile("rail crosses", re.I))).to_be_visible()
        assert "€20" in page.locator("main").inner_text()
        link(page, "Confirm demo pass").click()
        arrive(page, review.base, "pass/north/b14/")
        entry(page, "North Stand", "N12", "N2", r"\bB\b", r"\b14\b", "steps|stair")
        price(page, 22)
        return {"viewport": "1440x900", "selected": ["B12", "B14"], "allInEUR": [28, 22],
                "unavailable": "B13", "restricted": "B14, safety rail",
                "confirmation": "North Stand / N12 / B / 14 / N2",
                "localGETs": len(network["requests"]), "externalRequests": len(network["blocked"])}


def keyboard_activate(page, target, key="Enter"):
    """Reach by actual tab ordering. Never focus a target with script or mouse."""
    expect(target).to_have_count(1)
    for _ in range(130):
        if target.evaluate("el => document.activeElement === el"):
            assert target.evaluate("""el => el.matches(':focus-visible') &&
              ((getComputedStyle(el).outlineStyle !== 'none' && parseFloat(getComputedStyle(el).outlineWidth) >= 2)
              || getComputedStyle(el).boxShadow !== 'none')"""), "Focus indicator absent"
            page.keyboard.press(key)
            return
        page.keyboard.press("Tab")
    raise AssertionError(f"Control unreachable using Tab: {target}")


def paired(review):
    with review.visit(phone=True, reduced=True, demo=True) as (page, network):
        page.goto(review.base + DEMO)
        expect(page.locator(".mast").get_by_role("img", name="NasyrTech")).to_be_visible()
        for text in ("FC Barcelona", "Real Madrid", "Camp Nou", "20:45", "CET", "Concept"):
            expect(page.locator("body")).to_contain_text(text, ignore_case=True)
        keyboard_activate(page, link(page, "See ground map"))
        arrive(page, review.base, "stands/")
        keyboard_activate(page, link(page, "North Stand"))
        arrive(page, review.base, "seats/north/")
        companion = marker(page, "Seat list", "p02")
        assert companion.is_disabled() or companion.get_attribute("aria-disabled") == "true"
        assert re.search("companion", companion.inner_text(), re.I)
        keyboard_activate(page, marker(page, "Seat list", "p01"))
        selected(page, "p01")
        keyboard_activate(page, link(page, "Preview pitch view"))
        arrive(page, review.base, "view/north/p01/")
        price(page, 28)
        checkbox = page.get_by_role("checkbox", name=re.compile("companion", re.I))
        expect(checkbox).not_to_be_checked()
        assert "/p01/" in link(page, "Confirm demo pass").get_attribute("href")
        keyboard_activate(page, checkbox, "Space")
        expect(checkbox).to_be_checked()
        expect(link(page, "Confirm demo pass")).to_have_attribute("href", re.compile("p01-pair"))
        price(page, 28)
        keyboard_activate(page, checkbox, "Space")
        expect(checkbox).not_to_be_checked()
        expect(link(page, "Confirm demo pass")).to_have_attribute("href", re.compile(r"/p01/$"))
        keyboard_activate(page, checkbox, "Space")
        keyboard_activate(page, link(page, "Confirm demo pass"))
        arrive(page, review.base, "pass/north/p01-pair/")
        entry(page, "North Stand", "N12", "N2", r"\bP\b|platform", r"\b0?1\b|P01", "level|step.free")
        expect(page.locator("main")).to_contain_text(re.compile("P02|seat 0?2|01.{1,8}02", re.I))
        price(page, 28)
        paired_path = urlsplit(page.url).path
        keyboard_activate(page, link(page, "Back to pitch view"))
        expect(checkbox).to_be_checked()
        keyboard_activate(page, checkbox, "Space")
        keyboard_activate(page, link(page, "Confirm demo pass"))
        arrive(page, review.base, "pass/north/p01/")
        expect(page.locator(".entry-grid")).not_to_contain_text("Companion seat")
        price(page, 28)
        return {"viewport": "390x844", "reducedMotion": True, "pointerActions": 0,
                "wheelchairSeat": "P01", "companionSeat": "P02", "optionalCompanionEUR": 0,
                "pairedAllInEUR": 28, "confirmationURL": paired_path, "soloAfterBack": urlsplit(page.url).path,
                "localGETs": len(network["requests"]), "externalRequests": len(network["blocked"])}


def stands(review):
    digests = {}
    with review.visit(phone=True, demo=True, width=320) as (page, _):
        start(page, review.base)
        for slug, price_eur, block, gate in (("north", 28, "N12", "N2"), ("east", 36, "E08", "E1"),
                                             ("west", 32, "W04", "W3")):
            if slug != "north":
                link(page, "Back to pitch view").tap()
                link(page, "Change seat").tap()
                link(page, "Change stand").tap()
                link(page, slug.title() + " Stand").tap()
            arrive(page, review.base, f"seats/{slug}/")
            marker(page, "Seat list", "b12").tap()
            link(page, "Preview pitch view").tap()
            arrive(page, review.base, f"view/{slug}/b12/")
            price(page, price_eur)
            picture = page.locator(".view-figure img")
            expect(picture).to_be_visible()
            assert urlsplit(picture.get_attribute("src")).path == DEMO + f"art/sightlines/{slug}-b12.webp"
            assert picture.evaluate("el => el.complete && el.naturalWidth > 200")
            status, _, image = fetch(review.base, urlsplit(picture.get_attribute("src")).path)
            assert status == 200 and image[8:12] == b"WEBP"
            digests[slug] = hashlib.sha256(image).hexdigest()
            link(page, "Confirm demo pass").tap()
            arrive(page, review.base, f"pass/{slug}/b12/")
            entry(page, slug.title() + " Stand", block, gate, r"\bB\b", r"\b12\b", "steps|stair")
        assert len(set(digests.values())) == 3, "Different stands show the same pitch view"
    return {"viewport": "320x844", "standPricesEUR": {"north": 28, "east": 36, "west": 32},
            "distinctSightlineImageSHA256": digests}


def without_art(review):
    with review.visit(demo=True, block_art=True, phone=True) as (page, network):
        start(page, review.base)
        marker(page, "Seat list", "b12").click()
        link(page, "Preview pitch view").click()
        price(page, 28)
        link(page, "Confirm demo pass").click()
        arrive(page, review.base, "pass/north/b12/")
        assert network["blocked_art"], "Art failure case was not exercised"
        return {"blockedArt": sorted(set(network["blocked_art"])), "confirmation": urlsplit(page.url).path}


def no_javascript(review):
    with review.visit(javascript=False, demo=True) as (page, _):
        start(page, review.base)
        marker(page, "Seat list", "b14").click()
        if "/view/" not in page.url:
            link(page, "Preview pitch view").click()
        arrive(page, review.base, "view/north/b14/")
        price(page, 22)
        link(page, "Confirm demo pass").click()
        arrive(page, review.base, "pass/north/b14/")
        require = {urlsplit(href).path for href in page.locator("a[href]").evaluate_all("links => links.map(a => a.href)")}
        assert CASE in require and ARTICLE in require and "/contact/" in require, require
        link(page,"Return to fixture").click()
        link(page,"See ground map").click()
        link(page,"East Stand").click()
        marker(page,"Seat list","p01").click()
        if "/view/" not in page.url:
            link(page,"Preview pitch view").click()
        link(page,"Add adjacent companion").click()
        arrive(page,review.base,"view/east/p01-pair/")
        price(page,36)
        link(page,"Confirm demo pass").click()
        arrive(page,review.base,"pass/east/p01-pair/")
        expect(page.locator(".entry-grid")).to_contain_text("P02")
    return {"javascript":False, "restrictedNorthEUR":22,"pairedEastEUR":36,
            "staticConfirmations":["North N12 / B14 / N2","East E08 / P01 + P02 / E1"]}


def inventory(review):
    stages, invalid = 0, 0
    seat_art = {}
    for slug, block, gate, standard in (("north", "N12", "N2", 28), ("east", "E08", "E1", 36),
                                        ("west", "W04", "W3", 32)):
        for code in ("b11", "b12", "b14", "c12", "c13", "c14", "p01", "p01-pair"):
            chair = code.startswith("p")
            paired = code.endswith("-pair")
            total = standard - (6 if code == "b14" else 0)
            view = raw_html(review.base, DEMO + f"view/{slug}/{code}/")
            target = DEMO + f"pass/{slug}/{code}/"
            assert view.find("a", href=target)
            amounts = {clean(dt): clean(dt.find_next_sibling("dd")) for dt in view.select(".price-lines dt")}
            assert amounts["All-in demo total"] == f"€{total}" and amounts["Booking fee"] == "€2", amounts
            assert amounts["Wheelchair space" if chair else "Seat ticket"] == f"€{total - 2}"
            if paired:
                assert amounts["Companion P02, fee included"] == "€0"
            assert bool(view.select_one(".restriction-note")) == (code == "b14")
            image = view.select_one(".view-figure img")
            single_seat = code.removesuffix("-pair")
            assert urlsplit(image["src"]).path == DEMO + f"art/sightlines/{slug}-{single_seat}.webp", image
            if not paired:
                status, _, photo = fetch(review.base, image["src"])
                assert status == 200 and photo[8:12] == b"WEBP", image["src"]
                seat_art[f"{slug}-{single_seat}"] = hashlib.sha256(photo).hexdigest()
            document = raw_html(review.base, target)
            entries = {clean(dt): clean(dt.find_next_sibling("dd")) for dt in document.select(".entry-grid dt")}
            expected = {"Stand": slug.title() + " Stand", "Block": block, "Row": code[0].upper(),
                        "Wheelchair space" if chair else "Seat": code[1:3], "Gate": gate}
            if paired:
                expected["Companion seat"] = "P02"
            assert entries == expected, entries
            assert clean(document.select_one(".issued-total strong")) == f"€{total}"
            stages += 2
        for code in ("b13", "c11", "p02"):
            for stage in ("seats", "view", "pass"):
                status, _, _ = fetch(review.base, DEMO + f"{stage}/{slug}/{code}/")
                assert status == 404, (stage, slug, code, status)
                invalid += 1
    assert len(set(seat_art.values())) == len(seat_art) == 21, "A bookable place repeats another seat's image"
    return {"pricedViewAndConfirmationPages": stages, "soldOutOrCompanionOnlyRoutesReturning404": invalid,
            "distinctSeatSightlineImages": len(seat_art)}


def axe_scan(page, source):
    if not page.evaluate("Boolean(window.axe)"):
        page.add_script_tag(path=str(source))
    return page.evaluate("""async () => {
      const r = await axe.run(document, {runOnly: { type:'tag', values:
        ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'] }});
      return {version: r.testEngine.version,
        violations: r.violations.map(v => [v.id, v.nodes.map(n => n.target)]),
        manualReview: r.incomplete.map(v => v.id)};
    }""")


def accessibility(review):
    outcomes = {}
    for phone, reduced in ((False, False), (True, True)):
        with review.visit(phone=phone, reduced=reduced, demo=True) as (page, _):
            for suffix in ("", "stands/", "seats/north/", "view/north/b14/", "view/north/p01/", "pass/north/p01-pair/"):
                page.goto(review.base + DEMO + suffix)
                outcomes[f"{'phone' if phone else 'desktop'} {suffix or '/'}"] = axe_scan(page, review.axe)
    failures = {page: r["violations"] for page, r in outcomes.items() if r["violations"]}
    assert not failures, failures
    return outcomes


def demo_checks(review):
    from scroll_checks import desktop_film, missing_film, reduced_controls, without_webgl
    from scroll_recording import encoded_films, record_scroll

    checks = [
        ("Desktop map, sold-out, change, restricted view and entry", lambda: regular(review)),
        ("Keyboard-only phone wheelchair and companion journey", lambda: paired(review)),
        ("320px reflow, change stand and three distinct sightlines", lambda: stands(review)),
        ("Scroll film follows the wheel, holds and reverses its decoded frames", lambda: desktop_film(review)),
        ("Portrait scroll film and seat booking on touch without WebGL", lambda: without_webgl(review, True)),
        ("Landscape scroll film and seat booking without WebGL", lambda: without_webgl(review, False)),
        ("Reduced motion, scroll film and explicit URL preferences", lambda: reduced_controls(review)),
        ("Live geographic camera fallback when film requests fail", lambda: missing_film(review)),
        ("Encoded landscape and portrait flight frame continuity", lambda: encoded_films(review)),
        ("Mobile booking with every stadium image unavailable", lambda: without_art(review)),
        ("No-JavaScript booking and entry links", lambda: no_javascript(review)),
        ("All selectable prices, confirmations and unavailable seat URLs", lambda: inventory(review)),
    ]
    if review.artifacts:
        checks.append(("Record a continuous native wheel journey in Chrome", lambda: record_scroll(review)))
    if review.axe:
        checks.append(("Automated WCAG A/AA rules on desktop and mobile demo states", lambda: accessibility(review)))
    return checks
