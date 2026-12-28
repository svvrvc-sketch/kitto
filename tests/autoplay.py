"""Measure four actual automatic banner changes on mobile and desktop."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    pages = []
    for width in (390, 1440):
        page = browser.new_page(viewport={'width': width, 'height': 850})
        page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
        page.goto(sys.argv[1], wait_until='domcontentloaded')
        page.locator('.market-dots').evaluate("""el => {
          window.changes = [];
          new MutationObserver(() => {
            const index = [...el.children].findIndex(dot => dot.getAttribute('aria-pressed') === 'true');
            window.changes.push([index, performance.now()]);
          }).observe(el, {subtree:true, attributes:true, attributeFilter:['aria-pressed']});
        }""")
        pages.append(page)
    for page in pages:
        page.wait_for_function('changes.length >= 4', timeout=26000)
        changes = page.evaluate('changes.slice(0,4)')
        print(page.viewport_size['width'],changes,flush=True)
        assert [i for i,t in changes] == [1,2,3,0]
        assert all(4900 <= b[1]-a[1] <= 5300 for a,b in zip(changes,changes[1:]))
        page.emulate_media(reduced_motion='reduce')
    pages[0].wait_for_timeout(5300)
    for page in pages:
        assert page.evaluate('changes.length') == 4
    browser.close()
