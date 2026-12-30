"""Check catalog navigation against an offline Kitto build."""
from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import sys
base='http://localhost:'+str(int(sys.argv[1]))
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport=dict(width=1440,height=880))
    p.route('https://**/*',lambda r:r.abort())
    p.add_init_script("""localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_theme='light';
    localStorage.kitto_books=JSON.stringify(['Psixologiya','Tarix va falsafa'].map((category,i)=>({category,id:String(i+1),ownerId:'other',status:'active',title:i?'Psixologiya':'Sinov',author:'Test'})))""")
    p.goto(base+'/',wait_until='domcontentloaded')
    p.wait_for_function("""() => Object.keys(document.querySelector('.market-menu')).some(k=>k.startsWith('__reactProps'))""")
    p.locator('.market-menu').click()
    p.locator('dialog[open] a').first.wait_for()
    panel=p.locator('#kit-directory')
    p.wait_for_timeout(300)
    p.screenshot(path=str(out/'menu.png'))
    box=panel.bounding_box()
    assert abs(box['y']-p.locator('.kit-header').first.evaluate('h=>h.getBoundingClientRect().bottom'))<2,box
    assert box['x']==0 and abs(box['y']+box['height']-880)<2,box
    panel.locator('a[href="/catalog/sale"]').hover()
    expect(panel.locator('a[href^="/catalog/sale?genre="]')).to_have_count(12)
    p.locator('.market-menu').click()
    expect(panel).to_be_hidden()
    p.locator('.market-menu').click()
    p.keyboard.press('Escape')
    expect(p.locator('.market-menu')).to_be_focused()
    p.locator('.market-menu').click()
    p.locator('dialog').get_by_text('Psixologiya',exact=True).click()
    expect(p.locator('.book-tile h3')).to_have_text('Sinov',timeout=20000)
    p.locator('.market-menu').click()
    panel.locator('a[href="/catalog"]').click()
    p.wait_for_url('**/catalog')
    p.set_viewport_size(dict(width=375,height=740))
    dock=p.locator('.kit-dock')
    expect(dock.locator('[aria-current=page]')).to_have_text('Katalog')
    p.locator('.saved-link:visible').click()
    p.wait_for_url('**/wishlist')
    expect(p.locator('.saved-link:visible')).to_have_attribute('aria-current','page')
    p.locator('#empty-saved-go-feed-btn').click()
    p.wait_for_url('**/catalog?all=1')
    expect(p.locator('.book-tile h3')).to_have_count(2,timeout=20000)
    dock.locator('a[href="/"]').click()
    p.wait_for_url(base+'/')
    expect(dock.locator('[aria-current=page]')).to_have_text('Bosh sahifa')
    dock.locator('a[href="/catalog"]').click()
    p.wait_for_url('**/catalog')
    assert not p.locator('.book-tile').count()
    assert p.locator('main nav[aria-label="Kitob janrlari"] a').count()==12
    for w in (320,360,390,640,768,1024,1280,1440,1920,2560):
        p.set_viewport_size(dict(width=w,height=880))
        p.wait_for_timeout(150)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        assert p.locator('main a:visible').evaluate_all('links=>links.every(a=>a.clientHeight>=44 && a.scrollWidth<=a.clientWidth+1)'),w
        if w in [390,1440]:p.screenshot(path=str(out/f'catalog{w}.png'))
    p.locator('main a[href="/catalog/sale"]').click()
    p.locator('#filter-sale[aria-pressed=true]').wait_for()
    p.locator('#filter-all').click()
    expect(p.locator('.book-tile h3')).to_have_count(2,timeout=20000)
    print('PASS catalog navigation, genres, all listings and 10 screen widths')
    b.close()
