"""Check storefront navigation on a local build, using offline books."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = 'http://localhost:' + str(int(sys.argv[1]))
fixture = Path(__file__).with_name('workspace_ui.py').read_text().split('fixture="""')[1].split('"""')[0]
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(has_touch=True)
    p.route('https://**/*', lambda r: r.abort())
    p.add_init_script(fixture)
    p.set_default_timeout(25000)
    p.goto(base+'/', wait_until='domcontentloaded')
    p.locator('.market-cover').first.wait_for()
    filters = p.get_by_role('group',name='Kitoblarni saralash')
    for name in ['Mashhur','Siz uchun','Yangi']:
        option = filters.get_by_role('button',name=name)
        option.click()
        expect(option).to_have_attribute('aria-pressed','true')
        expect(filters.locator('[aria-pressed=true]')).to_have_count(1)
    for width, columns in [(320,2),(360,2),(390,2),(768,3),(1024,4),(1280,5),(1440,5),(1920,5),(2560,5)]:
        p.set_viewport_size(dict(width=width,height=850))
        assert filters.locator('button').evaluate_all("buttons=>buttons.length===3 && buttons.every(b=>b.scrollWidth<=b.clientWidth && b.offsetHeight===44 && b.querySelector('svg') && getComputedStyle(b).borderTopWidth==='1px')"),width
        assert p.locator('.market-grid').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length")==columns
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        assert p.locator('.market-row form').bounding_box()['width']>130,width
    p.locator(".market-menu").click()
    expect(p.locator('dialog nav[aria-label="Kitob janrlari"] a').last).to_be_visible()
    p.keyboard.press("Escape")
    p.get_by_role('button',name='Keyingi banner').click()
    expect(p.locator('#landing-hero-catalog-btn')).to_have_attribute('href','/catalog/permanent')
    p.get_by_role('button',name='Oldingi banner').click()
    p.set_viewport_size(dict(width=360,height=810))
    p.locator('.market-grid article button').first.click()
    expect(p.locator('.market-grid article button').first).to_have_attribute('aria-pressed','true')
    p.locator('.market-row input').fill('Ziyo')
    p.locator('.market-row input').press('Enter')
    p.wait_for_url('**/catalog?q=Ziyo')
    expect(p.locator('.book-tile h3')).to_have_text('Ziyo')
    for width in [320,360,390,768,1024,1440]:
        p.set_viewport_size(dict(width=width,height=850))
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    print('PASS columns, responsive layout, banner, save, search')
    b.close()
