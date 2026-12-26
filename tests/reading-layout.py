"""Responsive reading list regression on an offline local build."""
import sys
from playwright.sync_api import sync_playwright, expect
base = 'http://localhost:' + str(int(sys.argv[1]))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for theme in ['light','dark']:
        p = browser.new_page(viewport={'width':390,'height':844})
        p.route('https://**/*',lambda r:r.abort())
        p.add_init_script(f'localStorage.kitto_theme="{theme}"')
        p.add_init_script("""localStorage.kitto_geo_prompt_dismissed='true';
        localStorage.kitto_user=JSON.stringify({id:'reader',provider:'guest',name:'Reader',contact:'+998900000000',wishlistBooks:['O‘tkan kunlar']});
        localStorage['kitto:library:reader']=JSON.stringify({items:[],queries:[],goals:{},views:[{id:'1',title:'Ufq',author:'Said Ahmad'}]})""")
        p.goto(base+'/wishlist')
        expect(p.locator('.reading-slots i[data-used=true]')).to_have_count(1)
        expect(p.locator('.reading-tools summary')).to_have_count(2)
        for width in [390,1440]:
            p.set_viewport_size({'width':width,'height':844})
            p.screenshot(path=f'/workspace/list-{theme}-{width}.png')
        p.get_by_label('Kitob nomi',exact=True).fill('A'*140)
        p.locator('.reading-list form button').click()
        expect(p.locator('.reading-list li')).to_have_count(2)
        for el in p.locator('.reading-tools summary').all():
            el.click()
        for w in [320,360,390,768,900,1024,1440,2560]:
            p.set_viewport_size({'width':w,'height':844})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.locator('.reading-layout, .reading-list, .reading-tools, .reading-list li, .reading-tools details').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)'),(theme,w)
        print(theme,'PASS',flush=True)
        p.close()
    browser.close()
