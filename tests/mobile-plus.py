import sys
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=browser.new_page(has_touch=True)
    p.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
    p.goto(sys.argv[1],wait_until='load')
    plus=p.locator('.kit-dock a[href="/add-book"]')
    for w in [320,360,390,639,640,768,1440]:
        p.set_viewport_size({'width':w,'height':840})
        expect(p.locator('.site-actions a[href="/cart"]')).to_be_visible()
        expect(p.locator('.site-actions .publish:visible,.kit-dock a[href="/add-book"]:visible')).to_have_count(1)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if w<640:
            box=plus.bounding_box()
            assert abs(box['x']+box['width']/2-w/2)<5 and box['height']>=44,(w,box)
            assert p.locator('.market-row').evaluate('el=>el.scrollWidth<=el.clientWidth+1'),w
        else:
            expect(p.locator('.site-actions .publish')).to_be_visible()
    p.set_viewport_size({'width':390,'height':840})
    p.wait_for_timeout(1200)
    p.locator('.kit-dock').screenshot(path='/workspace/kitto-plus.png')
    plus.tap()
    expect(p.locator('[role=dialog]').first).to_be_visible()
    print('PASS centered action, cart, desktop, login prompt')
    browser.close()
