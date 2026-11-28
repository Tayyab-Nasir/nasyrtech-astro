"""Run the real pricing-to-contact journey once on the packaged loopback Worker."""
import argparse
import asyncio
import json
from pathlib import Path
from urllib.request import urlopen
from uuid import UUID, uuid4

from playwright.async_api import async_playwright, expect
from review_browser_support import CHROME_ARGS, ROOT, guard
from verify_fix_lead import inspect

BASE = 'http://127.0.0.1:4871'
CONTACT = '/contact/?service=branding-design&offering=brand-strategy&package=Focused#project-brief'


async def run(review_file, chrome, output):
    review = json.loads(review_file.read_bytes())
    assert review_file.resolve().parent.parent == (ROOT / '.astro-local').resolve()
    assert review['url'] == BASE
    package = review_file.parent / 'package'
    artifact = json.loads((package / 'server/local-preview.json').read_bytes())
    assert artifact['buildId'] == review['buildId']
    assert urlopen(BASE + '/', timeout=10).read() == (package / 'client/index.html').read_bytes()
    config = json.load(urlopen(BASE + '/api/assistant/config', timeout=10))
    assert config['leadCapture'] and not any(config[k] for k in ('aiAvailable', 'calendarConnected', 'emailConnected'))
    email = f'focused-{uuid4()}@example.invalid'
    before = inspect(review['disposableD1'], email)['counts']
    assert not any(before.values()), 'This review already has a lead, booking, or notification'
    posts, blocked, errors = [], [], []

    async def allow_lead(route):
        request = route.request
        if request.method != 'POST' or request.url != BASE + '/api/assistant/leads' or posts:
            return False
        data = request.post_data_json
        if (data['email'], data['offering'], data['plan'], data['consent'], data['emailConsent'],
                data['calendarConsent']) != (email, 'brand-strategy', 'Focused', True, False, False):
            await route.abort()
            raise ValueError('Unexpected test submission')
        assert UUID(data['idempotencyKey']).version == 4
        posts.append(data['idempotencyKey'])
        await route.continue_()
        return True

    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=chrome, args=CHROME_ARGS)
        context = await browser.new_context(service_workers='block')
        await guard(context, BASE, blocked, allow_lead)
        page = await context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        await page.goto(BASE + '/services/brand-strategy/')
        await expect(page.get_by_role('heading', level=1)).to_contain_text('Brand strategy')
        await page.goto(BASE + '/pricing/?category=branding-design#packages')
        await page.locator('#pricing-service-brand-strategy').click()
        quote = page.get_by_role('link', name='Choose focused')
        await expect(quote).to_have_attribute('href', CONTACT)
        await quote.click()
        await expect(page).to_have_url(BASE + CONTACT)
        form = page.locator('#project-brief')
        await expect(form.locator('.brief-package-selection')).to_contain_text('Focused / $499 USD')
        family = form.locator('[name=services]:checked')
        await expect(family).to_have_count(1)
        selected = await family.input_value()
        submit = form.locator('[type=submit]')
        await expect(submit).to_be_enabled()
        await submit.click()
        assert await form.locator('[name=firstName]').evaluate('n => n.validity.valueMissing') and not posts
        for name, value in {'firstName':'Local', 'lastName':'Astro review', 'email':email,
                            'phone':'+1 202 555 0146', 'message':'Synthetic local brand strategy enquiry.'}.items():
            await form.locator(f'[name={name}]').fill(value)
        await submit.click()
        assert await form.locator('[name=consent]').evaluate('n => n.validity.valueMissing') and not posts
        await form.locator('[name=consent]').check()
        async with page.expect_response(lambda r: r.request.method == 'POST' and r.url == BASE + '/api/assistant/leads') as result:
            await submit.click()
        response = await result.value
        assert response.status == 201
        receipt = (await response.json())['reference']
        await expect(form.locator('.form-status')).to_contain_text(receipt)
        await expect(submit).to_be_disabled()
        await browser.close()
    stored = inspect(review['disposableD1'], email, posts[0])
    assert stored['counts'] == {'assistant_leads':1, 'assistant_bookings':0, 'assistant_notifications':0}
    row, = stored['rows']
    assert (row['offering'], row['plan'], 'NT-' + row['id']) == ('brand-strategy', 'Focused', receipt)
    assert row['consent_version'] and not row['email_consent'] and not row['calendar_consent']
    assert 'Services: ' + selected in row['brief'].splitlines()
    # Anonymous page counts are enabled by default in the verified production
    # source. The test guard records and drops them before they reach the Worker.
    unexpected = [r for r in blocked if r != {'method':'POST', 'path':'/api/site-count'}]
    report = dict(build=review['buildId'], revision=review['sourceRevision'], contact=CONTACT, service=selected,
                  offering=row['offering'], package=row['plan'], priceUSD=499, requiredFields=True,
                  consentValidated=True, receipt=receipt, http=201, posts=len(posts), before=before,
                  after=stored['counts'], browserErrors=errors, blockedRequests=blocked)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
    assert len(posts) == 1 and not errors and not unexpected, report
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('review', type=Path)
    args.add_argument('--chrome')
    args.add_argument('--output', type=Path, default=ROOT / '.astro-evidence/focused.json')
    options = args.parse_args()
    asyncio.run(run(options.review, options.chrome, options.output))
