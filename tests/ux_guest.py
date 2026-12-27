"""Guest layout regression. Use the local offline build described in shops.py."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

base = 'http://localhost:' + str(int(sys.argv[1]))
reviews, errors = [], []
title = 'Qaytganimda uyda boʻl'
book = dict(id='one', owner_id='seller', owner_name='Kitobxon', title=title,
            author='Elchin Safarli', swap_term=dict(type='sale', priceUZS=46000),
            status='active', city='Qarshi shahri Paxtazor mitti tumani', created_at='2026-01-01')

def respond(route):
    name = urlsplit(route.request.url).path.split('/')[-1]
    if name == 'reader_reviews':
        reviews.append(name)
    route.fulfill(json=[book] if name == 'books' else [], headers={'Access-Control-Allow-Origin':'*'})

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':360,'height':800})
    page.set_default_timeout(8000)
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.route('https://**/*', lambda r:r.abort())
    page.route('http://127.0.0.1:5557/**', respond)
    page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
    for path in ['/', '/cart', '/activity', '/cabinet', '/catalog?all=1', '/book/one', '/add-book']:
        page.goto(base + path, wait_until='domcontentloaded')
        page.wait_for_timeout(700)
        if path == '/':
            search = page.locator('.kit-header input')
            assert search.evaluate("e=>getComputedStyle(e,'::placeholder').color") == 'rgb(97, 94, 82)'
        elif path in ['/cart','/activity']:
            expect(page.locator('#header-login-btn')).to_have_count(0)
            expect(page.locator('main a[href="/catalog"]')).to_be_visible()
            page.get_by_text('Tizimga kirish',exact=True).click()
            expect(page.get_by_text('15 kun kirmasangiz',exact=False)).to_have_count(1)
            page.keyboard.press('Escape')
        elif path == '/cabinet':
            expect(page.get_by_text('Bosh sahifaga qaytish')).to_have_attribute('href','/')
        elif path.startswith('/catalog'):
            expect(page.locator('.tile-area')).to_have_text('Qarshi shahri')
            assert page.locator('.tile-info h3 button').evaluate('e=>e.scrollHeight<=e.clientHeight+1')
        elif path == '/book/one':
            expect(page.locator('header a[href="/cart"]')).to_be_visible()
            expect(page.get_by_text('Baholarni ko‘rish uchun tizimga kiring.')).to_have_count(1)
            assert not reviews
        else:
            last = page.locator('#swap-term-temporary-btn')
            expect(last).to_be_visible()
            assert last.evaluate('e=>e.offsetWidth>=e.parentElement.clientWidth-1')
        for width in (360,390,768,1024,1440,1920):
            page.set_viewport_size({'width':width,'height':820})
            page.wait_for_timeout(120)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(path,width)
            if width in (360,1440):
                if path == '/add-book':
                    last.scroll_into_view_if_needed()
                page.screenshot(path='/tmp/ux9-'+(path[1:].split('?')[0].replace('/','-') or 'home')+str(width)+'.png')
        page.set_viewport_size({'width':360,'height':800})
        print(path,'PASS',flush=True)
    assert not errors,errors
    browser.close()
