"""Saved listings and history regression on an offline local build."""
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
        expect(p.get_by_role("heading",name="Saqlangan e’lonlar",exact=True)).to_be_visible()
        expect(p.locator('.reading-tools summary')).to_have_count(1)
        expect(p.locator('.reading-list')).to_have_count(0)
        expect(p.get_by_text("Mutolaa ·",exact=False)).to_have_count(0)
        assert p.evaluate("JSON.parse(localStorage.kitto_user).wishlistBooks.length")==1
        for width in [390,1440]:
            p.set_viewport_size({'width':width,'height':844})
            p.screenshot(path=f'/workspace/saved-{theme}-{width}.png')
        for el in p.locator('.reading-tools summary').all():
            el.click()
        for w in [320,360,390,768,900,1024,1440,2560]:
            p.set_viewport_size({'width':w,'height':844})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert p.locator('.reading-tools, .reading-tools details').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth+1)'),(theme,w)
        print(theme,'PASS',flush=True)
        p.close()
    browser.close()
