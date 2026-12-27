"""Check local production builds for flat surfaces and keyboard outlines."""
import sys
from playwright.sync_api import sync_playwright
base='http://localhost:'+str(int(sys.argv[1]))
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':360,'height':820})
    page.route('https://**/*',lambda r:r.abort())
    page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_theme='light'")
    for path in ['/','/catalog','/catalog/sale','/cart','/activity','/wishlist','/shops','/seller','/add-book']:
        page.goto(base+path,wait_until='domcontentloaded')
        page.wait_for_timeout(550)
        for width,dark in [(360,False),(390,True),(768,False),(1440,False)]:
            page.set_viewport_size({'width':width,'height':820})
            page.evaluate('dark=>document.documentElement.classList.toggle("dark",dark)',dark)
            page.mouse.move(0,0)
            page.wait_for_timeout(260)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(path,width)
            shadows=page.evaluate("""()=>Array.from(document.querySelectorAll('button,div,a,section,article,nav,header')).filter(e=>e.getClientRects().length&&getComputedStyle(e).boxShadow!=='none').map(e=>e.className)""")
            assert not shadows,(path,shadows[:3])
            if path in ['/','/catalog','/catalog/sale']:
                tiles=page.get_by_role('navigation',name='Kitob bo‘limlari')
                tiles.wait_for()
                # The catalog directory is a link list, not a second grid of outlined cards.
                border='0px' if path=='/catalog' else '1px'
                assert tiles.evaluate("""(e,border)=>e.children.length===6&&[...e.children].every(c=>getComputedStyle(c).borderWidth===border&&getComputedStyle(c.querySelector('span')).borderWidth==='0px')""",border)
                if len(sys.argv)>2 and path=='/':
                    tiles.screenshot(path=sys.argv[2]+'/kitto-lines-'+str(width)+'.png')
                tile=tiles.locator(':scope > *').first
                tile.hover()
                assert tile.evaluate("e=>getComputedStyle(e).boxShadow==='none'")
                page.keyboard.press('Tab')
                tile.focus()
                assert tile.evaluate("e=>getComputedStyle(e).outlineStyle!=='none'")
                tile.blur()
        print(path,'PASS',flush=True)
    browser.close()
