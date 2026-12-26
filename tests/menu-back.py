import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width in [360, 1440]:
        page = browser.new_page(viewport={'width': width, 'height': 850})
        page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
        page.goto(base+'/catalog',wait_until='domcontentloaded')
        back = page.locator('.menu-back:visible')
        expect(back).to_have_count(1)
        back.click()
        expect(page).to_have_url(base+'/',timeout=15000)
        expect(back).to_have_count(0)
        page.goto(base+'/faq',wait_until='domcontentloaded')
        page.goto(base+'/catalog',wait_until='load')
        page.wait_for_timeout(1200)
        back.focus()
        page.keyboard.press('Enter')
        expect(page).to_have_url(base+'/faq',timeout=15000)
        print(width,'PASS fallback and keyboard history',flush=True)
        page.close()
    browser.close()
