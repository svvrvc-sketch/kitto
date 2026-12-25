"""Run against a local Kitto server with python tests/mobile_bottom.py PORT."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(is_mobile=True, has_touch=True)
    page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true';sessionStorage.kitto_user_coords=JSON.stringify({lat:41.3,lng:69.2})")
    cdp = page.context.new_cdp_session(page)
    for route in ['catalog', 'faq', 'about', 'safety', 'how-it-works', '']:
        page.goto(f'http://localhost:{int(sys.argv[1])}/{route}', wait_until='domcontentloaded', timeout=90000)
        page.locator('.kit-dock').wait_for(state='attached')
        for width, height in [(360, 680), (390, 844), (620, 730)]:
            page.set_viewport_size(dict(width=width, height=height))
            page.wait_for_timeout(300)
            page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
            for i in range(10):
                cdp.send('Input.dispatchTouchEvent', dict(type='touchMove' if i else 'touchStart',
                    touchPoints=[dict(x=150, y=height-160-i*24)]))
            cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            page.wait_for_timeout(250)
            bottom, gap = page.evaluate("""() => {
                const dock = document.querySelector('.kit-dock').getBoundingClientRect();
                const end = document.querySelector('.kit-footer') || document.querySelector('main > :last-child');
                return [innerHeight - dock.bottom, dock.top - end.getBoundingClientRect().bottom];
            }""")
            assert abs(bottom) < 1 and 11 <= gap <= 13, (route, width, bottom, gap)
        print(route or 'home', 'PASS', flush=True)
    browser.close()
