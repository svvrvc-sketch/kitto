"""Run against a local offline build with the port as argument. No account needed."""
import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1] if sys.argv[1].startswith('https://') else 'http://localhost:' + str(int(sys.argv[1]))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':360, 'height':780})
    page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
    if base.startswith('http:'):
        books = [dict(id=str(i), title='Kitob '+str(i), author='Muallif', owner_id='seller',
                      status='active', swap_term=dict(type='sale',priceUZS=50000),
                      created_at='2026-01-01') for i in range(8)]
        page.route('http://127.0.0.1:5557/**', lambda r: r.fulfill(
            json=books if '/books?' in r.request.url else [], headers={'Access-Control-Allow-Origin':'*'}))
    page.goto(base+'/catalog?all=1',wait_until='domcontentloaded')
    save = page.locator('.tile-save').first
    toast = page.locator('.toast-animate')
    save.wait_for()
    for width in [360,390,768,1440]:
        page.set_viewport_size({'width':width,'height':780})
        page.evaluate('window.scrollTo(0,0)')
        page.wait_for_timeout(400)
        save.click()
        save.click()
        expect(toast).to_have_count(1)
        expect(toast).to_contain_text('Istaklarga')
        page.wait_for_timeout(250)
        y = toast.bounding_box()['y']
        page.evaluate('window.scrollTo(0,document.body.scrollHeight)')
        page.wait_for_timeout(450)
        rect = toast.bounding_box()
        assert rect['y'] > 390 and abs(rect['y']-y)<1,rect
        dock = page.locator('.kit-dock').first
        limit = dock.bounding_box()['y'] if dock.is_visible() else 780
        assert rect['y']+rect['height'] <= limit-8,(rect,limit)
        page.get_by_label('Bildirishnomani yopish').click()
        expect(toast).to_contain_text('olib tashlandi')
        page.wait_for_timeout(300)
        assert abs(toast.bounding_box()['y']-y)<1
        if width in (360,1440):
            page.screenshot(path=f'/workspace/toast-{width}.png')
        if width==360:
            expect(toast).to_have_count(0,timeout=5000)
        else:
            page.get_by_label('Bildirishnomani yopish').click()
        print(width,'PASS',flush=True)
    browser.close()
