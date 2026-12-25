"""Run with a local Next.js port. No live writes."""
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':360,'height':720},is_mobile=True,has_touch=True)
    page.set_default_timeout(18000)
    page.route("https://telegram.org/**", lambda route: route.abort())
    page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
    url='http://localhost:'+str(int(sys.argv[1]))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'/wishlist',wait_until='domcontentloaded')
    page.locator('summary').filter(has_text='Mutolaa').first.click()
    page.get_by_placeholder('Kitob soni').fill('12')
    page.get_by_label('Mutolaa uchun kitob').fill('Kitob')
    page.get_by_label('Mutolaa uchun kitob').press('Enter')
    page.locator('.reader select').first.select_option(label='O‘qib bo‘ldim')
    page.reload(wait_until='domcontentloaded')
    page.get_by_text('1 / 12 ta kitob',exact=False).first.wait_for()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    print('library PASS',flush=True)
    page.goto(url+'/catalog',wait_until='domcontentloaded')
    q=page.locator('#search-input')
    page.locator(".kit-dock").wait_for()
    page.wait_for_function("document.querySelector('#search-input') && Object.keys(document.querySelector('#search-input')).some(k=>k.startsWith('__reactProps'))")
    q.fill('Navoiy')
    q.press('Enter')
    q.fill('')
    page.get_by_text('Qidiruv tarixi',exact=True).first.click()
    page.locator('.reader button').filter(has_text='Navoiy').first.click()
    assert q.input_value()=='Navoiy'
    assert not errors,errors
    print('search PASS')
    browser.close()
