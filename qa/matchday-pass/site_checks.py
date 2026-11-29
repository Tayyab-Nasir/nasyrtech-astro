"""Crawl the delivered HTML, then use the site's normal enquiry entry point."""
import hashlib
import http.client
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree

from bs4 import BeautifulSoup
from playwright.sync_api import expect


ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://www.nasyrtech.com"
DEMO = "/labs/matchday-pass/"
PORTFOLIO = "/portfolio/"
CASES = "/case-studies/"
RESOURCES = "/resources/"
CASE = CASES + "matchday-pass/"
ARTICLE = RESOURCES + "football-ticketing-website-design/"
SPORTS = RESOURCES + "sports-club-website-redesign/"
CTA = "/contact/?service=websites-ecommerce&offering=website-design#project-brief"
CASE_TITLE = "Designing a Mobile-First Football Ticketing Experience"
ARTICLE_TITLE = "Football Ticketing Website Design: A Matchday Checklist for Clubs"
PATHS = (PORTFOLIO, CASES, RESOURCES, CASE, ARTICLE, SPORTS)
# Sorted canonical URLs (LF terminated) read from the published v94 sitemaps on 2026-11-29.
V94_MAPS = {
    "sitemap.xml": (178, "45747bd84648d856f8b0f46f123b2171178aca721ed4b14c1fcc0fef0a92aad2"),
    "service-areas-sitemap.xml": (42, "253ce007b453e4afcbbec78004f3abf6b8b726af8261ec9b64d22b694eea1753"),
    "services-sitemap.xml": (93, "5590e840ea2c602b4156a960cdc7184046853d50c3f923f6c5c459583fae3fb5"),
}


def fetch(base, path, method="GET"):
    assert path.startswith("/") and not path.startswith("//"), path
    target = urlsplit(base)
    connection = http.client.HTTPConnection(target.hostname, target.port, timeout=15)
    try:
        connection.request(method, path)
        response = connection.getresponse()
        return response.status, {key.lower(): value for key, value in response.getheaders()}, response.read()
    finally:
        connection.close()


def raw_html(base, path):
    status, headers, body = fetch(base, path)
    assert status == 200 and "text/html" in headers["content-type"], (path, status, headers)
    assert "noindex" in headers.get("x-robots-tag", "").lower(), f"Missing preview noindex: {path}"
    return BeautifulSoup(body, "html.parser")


def clean(node):
    return " ".join(node.get_text().split())


def require_link(document, href, exact_label=None):
    links = document.find_all("a", href=href)
    assert links, f"Missing HTML link {href}"
    labels = [link.get("aria-label") or clean(link) for link in links]
    assert all(labels), f"Unlabelled link to {href}"
    if exact_label:
        assert any(label.casefold().rstrip(".") == exact_label.casefold() for label in labels), (href, labels)
    return labels


def jsonld_nodes(value):
    if isinstance(value, dict):
        if "@type" in value:
            yield value
        for child in value.values():
            yield from jsonld_nodes(child)
    elif isinstance(value, list):
        for child in value:
            yield from jsonld_nodes(child)


def seo(review):
    evidence, unique = {}, {key: set() for key in ("title", "description", "h1")}
    raw = {path: raw_html(review.base, path) for path in PATHS}
    for path, document in raw.items():
        heading = document.find_all("h1")
        assert len(heading) == 1, (path, len(heading))
        values = {"title": clean(document.title), "description": document.select_one('meta[name="description"]')["content"],
                  "h1": clean(heading[0])}
        for key, value in values.items():
            assert value.strip() and value not in unique[key], (key, path, value)
            unique[key].add(value)
        assert [tag["href"] for tag in document.select('link[rel="canonical"]')] == [ORIGIN + path], path
        if path not in (CASE, ARTICLE):
            continue
        title = CASE_TITLE if path == CASE else ARTICLE_TITLE
        assert values["h1"].rstrip(".") == title, values["h1"]
        expected_type = "CreativeWork" if path == CASE else "Article"
        nodes = []
        for script in document.select('script[type="application/ld+json"]'):
            nodes.extend(jsonld_nodes(json.loads(script.get_text())))
        types = [node["@type"] for node in nodes]
        assert "Event" not in types, types
        main_entity = next(node for node in nodes if node["@type"] == expected_type)
        if path == ARTICLE:
            assert main_entity["headline"].rstrip(".") == title, main_entity
            assert main_entity["description"] == values["description"], main_entity
            assert main_entity["mainEntityOfPage"] == ORIGIN + path, main_entity
            assert main_entity.get("author") and main_entity.get("publisher") and main_entity.get("datePublished")
        crumbs = next(n["itemListElement"] for n in nodes if n["@type"] == "BreadcrumbList")
        assert [c["position"] for c in crumbs] == [1, 2, 3], crumbs
        assert [c["item"] for c in crumbs] == [ORIGIN + "/", ORIGIN + (CASES if path == CASE else RESOURCES),
                                                ORIGIN + path], crumbs
        require_link(document, CTA, "Discuss your ticketing project")
        require_link(document, DEMO)
        require_link(document, ARTICLE if path == CASE else CASE)
        evidence[path] = {**values, "schema": expected_type, "breadcrumbs": [c["name"] for c in crumbs]}
    require_link(raw[PORTFOLIO], DEMO, "Try Live Demo")
    require_link(raw[PORTFOLIO], CASE)
    assert "concept" in clean(raw[PORTFOLIO]).lower() and "Matchday Pass" in clean(raw[PORTFOLIO])
    require_link(raw[CASES], CASE)
    require_link(raw[RESOURCES], ARTICLE)
    require_link(raw[SPORTS], ARTICLE)
    evidence["distinctPages"] = len(raw)
    evidence["articleQuestionHeadings"] = [clean(h) for h in raw[ARTICLE].select("h2") if "?" in clean(h)]
    assert len(evidence["articleQuestionHeadings"]) >= 4, evidence["articleQuestionHeadings"]
    metadata = re.compile(r'<title\b[^>]*>.*?</title>|<meta\b[^>]*name="description"[^>]*>|<h1\b[^>]*>.*?</h1>', re.I | re.S)
    comparisons = 0
    for file in (ROOT / "dist/client").rglob("index.html"):
        if file.parent.name in {"matchday-pass", "football-ticketing-website-design"}:
            continue
        snippet = BeautifulSoup("".join(metadata.findall(file.read_text(encoding="utf-8"))), "html.parser")
        for piece in snippet.select('[aria-hidden="true"]'):
            piece.decompose()
        for path in (CASE, ARTICLE):
            for key, node in (("title", snippet.title), ("h1", snippet.h1)):
                assert node and clean(node) != evidence[path][key], (file, key)
            assert snippet.select_one('meta[name="description"]')["content"] != evidence[path]["description"], file
        comparisons += 1
    evidence["otherSitePagesComparedForDuplicateMetadata"] = comparisons
    return evidence


def local_links(review):
    paths, images = set(), {}
    for path in PATHS:
        document = raw_html(review.base, path)
        for link in document.select("a[href]"):
            target = urlsplit(urljoin(ORIGIN + path, link["href"]))
            if target.netloc == urlsplit(ORIGIN).netloc and target.scheme in ("http", "https"):
                paths.add(target.path + ("?" + target.query if target.query else ""))
        for img in document.select('img[src*="/images/matchday-pass/"]'):
            assert len(img.get("alt", "")) >= 18, (path, img)
            images[img["src"]] = img["alt"]
    assert set(images) >= {"/images/matchday-pass/" + name + ".webp" for name in ("fixture", "selection", "entry")}, images
    digests = {}
    for path in images:
        status, headers, body = fetch(review.base, path)
        assert status == 200 and body[:4] == b"RIFF" and body[8:12] == b"WEBP", (path, status)
        digests[path] = hashlib.sha256(body).hexdigest()
    assert len(set(digests.values())) == len(digests), "Different figures use identical images"

    def check(path):
        status, headers, _ = fetch(review.base, path, "HEAD")
        # Follow a same-origin canonical redirect at most once.
        if status in (301, 302, 307, 308):
            target = urlsplit(urljoin(review.base + path, headers["location"]))
            assert target.netloc == urlsplit(review.base).netloc, (path, target)
            status, _, _ = fetch(review.base, target.path, "HEAD")
        assert status == 200, (path, status)

    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(check, sorted(paths)))
    contact = raw_html(review.base, "/contact/")
    assert contact.select_one("form#project-brief"), "Missing enquiry target fragment"
    return {"uniqueLocalAnchorDestinations": len(paths), "screenshotsSHA256": digests,
            "screenshotAltText": images, "checkedEnquiryFragment": "project-brief"}


def visibility(review):
    client = ROOT / "dist/client"
    robots = RobotFileParser()
    robots.parse((client / "robots.txt").read_text(encoding="utf-8").splitlines())
    staged = RobotFileParser()
    status, _, preview_robots = fetch(review.base, "/robots.txt")
    assert status == 200
    staged.parse(preview_robots.decode().splitlines())
    for path in PATHS:
        html = BeautifulSoup((client / path.lstrip("/") / "index.html").read_bytes(), "html.parser")
        assert robots.can_fetch("Googlebot", path) and not staged.can_fetch("Googlebot", path), path
        assert not any("noindex" in tag.get("content", "").lower() for tag in html.select('meta[name="robots"]')), path
    demo = raw_html(review.base, DEMO)
    assert any("noindex" in tag.get("content", "").lower() for tag in demo.select('meta[name="robots"]'))
    assert not any(node.get("@type") == "Event" for s in demo.select('script[type="application/ld+json"]')
                   for node in jsonld_nodes(json.loads(s.get_text())))
    maps = {}
    for name, baseline in V94_MAPS.items():
        entries = [loc.text for loc in ElementTree.parse(client / name).iterfind(".//{*}loc")]
        assert len(entries) == len(set(entries)) and not any(DEMO in entry for entry in entries)
        previous = set(entries)
        if name == "sitemap.xml":
            assert all(ORIGIN + route in entries for route in PATHS), entries
            previous -= {ORIGIN + CASE, ORIGIN + ARTICLE}
        digest = hashlib.sha256(("\n".join(sorted(previous)) + "\n").encode()).hexdigest()
        assert (len(previous), digest) == baseline, (name, len(previous), digest)
        maps[name] = len(entries)
    return {"productionSitemaps": maps, "intendedIndexableDetails": [CASE, ARTICLE],
            "previewXRobotsTag": fetch(review.base, CASE, "HEAD")[1]["x-robots-tag"],
            "previewRobots": preview_robots.decode().strip(), "demoMetaNoindex": True}


def existing_bodies():
    """Fingerprints captured from the v94 React prerender, independently of the feature code."""
    client = ROOT / "dist/client"
    workflows = {
        "email-outreach": "abf6699cc43eca76dc4367f9755b9d71734441a9e19ada66be6fe3a523721135",
        "whatsapp-workflow": "af827123ccc2fc9fe0b6d443cba24be8376cb57f08cdf3d4832be5676bfe4d0f",
    }

    def digest(value):
        return hashlib.sha256(value.encode()).hexdigest()

    def body(file):
        html = file.read_text(encoding="utf-8")
        return html.split('<div id="root">', 1)[1].split("</body>", 1)[0].strip()

    tail = "/case-studies/animation-straightsource/"
    changed = set(PATHS) | {tail} | {CASES + slug + "/" for slug in workflows}
    signatures = []
    for file in client.rglob("index.html"):
        path = file.relative_to(client).as_posix()
        if "/" + path.removesuffix("index.html") not in changed:
            signatures.append(path + " " + digest(body(file)) + "\n")
    assert len(signatures) == 171 and digest("".join(sorted(signatures))) == "99918a81ac47a8362a14003e312f1d302ce24cafc44474d79202e5339b2ac71d"
    for slug, expected in workflows.items():
        html = body(client / "case-studies" / slug / "index.html")
        # React allocates the SVG filter IDs. Check each reference before normalizing the IDs.
        for generated in re.findall(r'id="(_R_[a-zA-Z0-9]+_-(?:true|false))"', html):
            assert html.count("url(#" + generated + ")") == 1, generated
        normalized = re.sub(r"_R_[a-zA-Z0-9]+_-(true|false)", r"_FILTER_-\1", html)
        assert digest(normalized) == expected, slug
    before_next = body(client / tail.strip("/") / "index.html").split('<a class="next-case section pixel-target"', 1)[0]
    assert digest(before_next) == "327b9b32306eca6bcb715fb5f03a5753a58b09a75f6ab51552670ac12be4011b"
    return {"v94RouteBodiesUnchanged": 171, "workflowBodiesMatchingAfterSVGIDNormalization": list(workflows),
            "precedingCaseBodyMatchesThroughNextProjectCard": tail}


def enquiry(review):
    with review.visit(phone=True, reduced=True, mock_enquiry=True) as (page, network):
        page.goto(review.base + ARTICLE)
        expect(page.get_by_role("heading", level=1)).to_contain_text("Football Ticketing")
        cta = page.get_by_role("link", name="Discuss your ticketing project", exact=True)
        expect(cta).to_have_attribute("href", CTA)
        cta.click()
        expect(page).to_have_url(review.base + CTA)
        form = page.get_by_role("form", name="Project brief")
        expect(form).to_be_visible()
        expect(form.locator('input[name="services"]:checked')).to_have_count(1)
        expect(form.locator(".brief-package-selection")).to_contain_text(re.compile("website design", re.I))
        submit = form.get_by_role("button", name="Send my enquiry")
        expect(submit).to_be_enabled()
        submit.click()
        assert not network["intercepted_forms"], "An empty form sent a request"
        for key, value in {"firstName": "Sample", "lastName": "Tester", "email": "matchday@example.invalid",
                           "phone": "0000000000", "message": "Synthetic matchday review of the local project brief."}.items():
            form.locator(f'[name="{key}"]').fill(value)
        form.locator('[name="consent"]').check()
        submit.click()
        expect(form.get_by_text(re.compile("Reference: NT-00000000"))).to_be_visible()
        assert network["intercepted_forms"] == [{
            "offering": "website-design", "consent": True, "emailConsent": False,
            "calendarConsent": False, "messageIncluded": True,
        }], network["intercepted_forms"]
        return {"viewport": "390x844", "handoff": CTA, "emptyFormRequests": 0, "browserInterceptedSubmissions": 1,
                "writesForwarded": 0, "receivedOffering": "website-design", "actualDeliveryTested": False}


def rendered(review):
    reached = []
    with review.visit(reduced=True) as (page, _):
        page.goto(review.base + PORTFOLIO)
        demo = page.get_by_role("link", name="Try Live Demo", exact=True)
        expect(demo).to_be_visible()
        card = demo.locator("xpath=ancestor::article[1]")
        expect(card).to_contain_text("Matchday Pass")
        expect(card).to_contain_text("concept", ignore_case=True)
        demo.click()
        expect(page).to_have_url(review.base + DEMO)
        reached.append(DEMO)
        page.goto(review.base + CASES)
        page.locator(f'a[href="{CASE}"]').first.click()
        expect(page).to_have_url(review.base + CASE)
        expect(page.get_by_role("heading", level=1)).to_have_text(re.compile("Mobile-First Football"))
        for img in page.locator('img[src*="/images/matchday-pass/"]').all():
            img.scroll_into_view_if_needed()
            img.evaluate("el => el.decode()")
            assert img.evaluate("el => el.naturalWidth > 300")
        reached.append(CASE)
    with review.visit(phone=True, reduced=True) as (page, _):
        for source in (RESOURCES, SPORTS):
            page.goto(review.base + source)
            page.locator(f'a[href="{ARTICLE}"]').first.tap()
            expect(page).to_have_url(review.base + ARTICLE)
            expect(page.get_by_role("heading", level=1)).to_have_text(ARTICLE_TITLE)
            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")
            reached.append(source + " to " + ARTICLE)
    return {"desktopAndPhoneDestinations": reached, "decodedCaseIllustrations": True}


def site_checks(review):
    return [
        ("Crawlable HTML, placements, titles and structured data", lambda: seo(review)),
        ("Local link destinations, screenshot files and alt text", lambda: local_links(review)),
        ("Preview exclusion versus intended production search visibility", lambda: visibility(review)),
        ("Existing route bodies compared with released v94 prerender", existing_bodies),
        ("Rendered Portfolio, Case Studies, Resources and sports-guide journeys", lambda: rendered(review)),
        ("Article-to-enquiry journey with intercepted synthetic receipt", lambda: enquiry(review)),
    ]
