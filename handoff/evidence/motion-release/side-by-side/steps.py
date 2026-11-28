"""Registered visual steps. Only native keyboard input, scrolling and observation."""
from pathlib import Path
JS=Path(__file__).with_name('observe.js').read_text(encoding='utf8')
INSTALL='(()=>{'+JS+';install()})()'
WIT='()=>{'+JS+';return witness()}'
SNAP='a=>{'+JS+';return snapshot(a)}'
# name, viewport landmark, extra measured selectors, required DOM state (checked BEFORE and AFTER raster).
# These are the real website-design lists, not every offering's feature counts.
PRICE_CUE='#pricing-plan-panel .pricing-plan.is-featured > ul > li:nth-child(5) > span'
PRICE_SELECTED="q('#pricing-category-1[aria-selected=true][aria-controls=pricing-service-panel]')&&q('#pricing-service-panel[aria-labelledby=pricing-category-1]')&&q('#pricing-service-website-design[aria-selected=true][aria-controls=pricing-plan-panel]')&&q('#pricing-plan-panel[aria-labelledby=pricing-service-website-design]')&&new URLSearchParams(location.search).get('category')==='websites-ecommerce'&&new URLSearchParams(location.search).get('service')==='website-design'"
PRICE_COUNTS="Array.from(document.querySelectorAll('#pricing-plan-panel .pricing-plan-grid > .pricing-plan > ul'),u=>u.querySelectorAll(':scope > li').length).join('/')"
PRICE_CLOSED=PRICE_SELECTED+"&&q('#pricing-plan-panel .pricing-compare-toggle[aria-expanded=false]')&&"+PRICE_COUNTS+"==='3/4/4'"
PRICE_OPEN=PRICE_SELECTED+"&&q('#pricing-plan-panel .pricing-compare-toggle[aria-expanded=true][aria-controls=pricing-plan-panel]')?.textContent.trim()==='Show the essentials'&&"+PRICE_COUNTS+"==='3/5/6'&&q('"+PRICE_CUE+"')?.textContent.trim()==='30-day defect correction'"
STEPS={
'home':[('first-intro','.brand-intro',['.intro-logo','.intro-statement','.intro-skip'],"!!q('.intro-skip:focus')&&q('[data-motion]').inert&&q('.brand-intro').dataset.introMotion==='true'"),('settled-hero','h1',['.hero-caption','.hero-underline','.hero-film video'],"!q('.brand-intro')&&!q('[data-motion]').inert"),('work','#work, .case-studies',['.study-card'], 'true'),('service-selected','.service-scroll-sticky',['.service-panel.is-expanded','.service-gallery-detail:not([hidden])'],"q('.service-scroll-sequence').dataset.activeService==='websites-ecommerce'&&q('#service-copy-websites-ecommerce')?.hidden===false&&q('.service-rail[aria-expanded=true]')?.getAttribute('aria-controls')?.includes('service-copy-websites-ecommerce')")],
'workflow':[('top','h1',[], 'true'),('use-initial','.use-case-stage',['.use-case-detail h3'],"q('.use-case-options button:first-child')?.getAttribute('aria-pressed')==='true'"),('use-selected','.use-case-stage',['.use-case-detail h3'],"q('.use-case-options button:nth-child(2)')?.getAttribute('aria-pressed')==='true'&&q('.use-case-detail h3')?.innerText.trim()===q('.use-case-options button:nth-child(2) span')?.innerText.trim()"),('worksheet','#time-savings',['.worksheet-result'],'true')],
'pricing':[('top','h1',[],'true'),('packages','#packages',['.pricing-selected-service h3'],"q('.pricing-compare-toggle')?.getAttribute('aria-expanded')==='false'"),('comparison-open','.pricing-plan-grid',[PRICE_CUE,'.pricing-plan-grid','.pricing-plan.is-featured h4','.pricing-compare-toggle'],PRICE_OPEN)],
'contact':[('top','h1',[],'true'),('faq-initial','#faq-question-1',['#faq-answer-1'],"q('#faq-question-1')?.getAttribute('aria-expanded')==='false'"),('faq-open','#faq-question-1',['#faq-answer-1'],"q('#faq-question-1')?.getAttribute('aria-expanded')==='true'&&q('#faq-answer-1')?.getAttribute('aria-hidden')==='false'&&q('#faq-answer-0')?.getAttribute('aria-hidden')==='true'"),('assistant-open','#nt-assistant-panel',['.nt-panel-header','.nt-panel-foot'],"q('.nt-launcher')?.getAttribute('aria-expanded')==='true'&&q('#nt-assistant-panel')?.getAttribute('role')==='dialog'&&!q('#nt-assistant-panel')?.hidden")],
'cdrc':[('top','h1',[],'true'),('media-initial','.project-media',['.project-media-tabs','.project-player'],"q('.project-media-tabs button:first-child')?.getAttribute('aria-pressed')==='true'&&!q('.project-media iframe')"),('full-homepage','.project-media',['.full-homepage-view img'],"q('.project-media-tabs button:nth-child(2)')?.getAttribute('aria-pressed')==='true'&&!!q('.full-homepage-view img')&&!q('.project-media iframe')"),('gallery','.completed-project-gallery',[],'true')],
 'toronto':[('top','h1',[],'true'),('package-closed','#website .market-package',['#website summary'],"q('#website .market-package')?.open===false"),('package-open','#website .market-package',['#website summary','#website dl'],"q('#website .market-package')?.open===true"),('reconciliation','#reconciliation-example, .market-film',[],'true')]}

def action(p,name,w):
    def press(sel):p.locator(sel).first.press('Enter')
    if name=='settled-hero':
        d=p.get_by_role('dialog',name='Welcome to NasyrTech');d.get_by_role('button',name='Enter the studio').press('Enter');d.wait_for(state='detached');return
    if name=='service-selected':
        s=p.locator('.service-scroll-sequence');s.scroll_into_view_if_needed();
        if w==1440:s.evaluate("e=>scrollTo({top:scrollY+e.getBoundingClientRect().top+(e.offsetHeight-innerHeight)*1.38/7,behavior:'instant'})")
        else:p.locator('.service-sequence-mobile-controls button').nth(1).press('Enter')
    elif name=='use-selected':press('.use-case-options button:nth-child(2)')
    elif name=='comparison-open':
        # The integrated build intentionally exposes native links before its pricer is hydrated.
        first=p.locator('#pricing-category-1');first.wait_for(state='visible');first.press('Enter')
        p.wait_for_function(predicate("q('#pricing-category-1[aria-selected=true]')&&q('#pricing-service-website-design')"),timeout=2200)
        press('#pricing-service-website-design');p.wait_for_function(predicate(PRICE_CLOSED),timeout=2200)
        press('.pricing-compare-toggle')  # exactly one native toggle; never repair state in JS
    elif name=='faq-open':press('#faq-question-1')
    elif name=='assistant-open':press('.nt-launcher')
    elif name=='full-homepage':p.locator('.project-media').get_by_role('button',name='Full homepage',exact=True).press('Enter')
    elif name=='package-open':press('#website .market-package summary')

def predicate(expr):return "()=>{let q=s=>document.querySelector(s);return !!("+expr+")}"

# Geometry must be observed on both sides of the *actual* screenshot, not inferred from jsdom.
PRICE_WIT="()=>{"+JS+";const w=witness(),e=document.querySelector("+repr(PRICE_CUE)+");if(!e)return w;"+"const r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);w.pricingCue={open:("+predicate(PRICE_OPEN)+")(),text:e.textContent.trim(),rect:[r.x,r.y,r.width,r.height],visible:r.width>0&&r.height>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.contains(hit)};return w}"
