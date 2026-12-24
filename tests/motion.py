"""Local-only touch/scroll regressions; uses offline fixtures, no live writes."""
import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

origin = f'http://localhost:{int(sys.argv[1])}'
out = Path(sys.argv[2]); out.mkdir(exist_ok=True, parents=True)
fixture = """localStorage.setItem('kitto_geo_prompt_dismissed','true');
localStorage.setItem('kitto_theme','light');
localStorage.setItem('kitto_user', JSON.stringify({id:'local-motion',name:'Test Kitobxon',contact:'+998900000000',provider:'guest',wishlistBooks:[],trustScore:5}));
localStorage.setItem('kitto_books',JSON.stringify(Array.from({length:16},(_,i)=>({id:'motion'+i,title:'Sinov kitobi '+i,author:'Test muallif',ownerId:'other',ownerName:'Kitobxon',status:'active',condition:'Yaxshi',description:'Mahalliy sinov uchun kitob tavsifi. '.repeat(30)}))));"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH", "/usr/bin/chromium"),args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':390,'height':780},has_touch=True,is_mobile=True)
    page.route('https://**/*', lambda route: route.abort())
    page.add_init_script(fixture)
    page.set_default_navigation_timeout(120000)
    page.goto(origin+'/catalog',wait_until='domcontentloaded'); page.locator('.book-tile').first.wait_for()
    assert page.evaluate("getComputedStyle(document.documentElement).overscrollBehavior")=='none'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.evaluate("getComputedStyle(document.documentElement).scrollBehavior")=='auto'
    page.locator('.book-tile').nth(8).locator('button.text-left').click()
    page.wait_for_url('**/book/**')
    trigger=page.get_by_text('Almashishni taklif qilish',exact=True)
    page.set_viewport_size({'width':390,'height':550})
    trigger.scroll_into_view_if_needed(); page.wait_for_timeout(200)
    position=page.evaluate('window.scrollY'); assert position>0, position
    trigger.evaluate('e=>e.click()')
    dialog=page.locator('[data-layer][aria-label="Almashuv taklifi"]')
    dialog.wait_for(); page.wait_for_timeout(250)
    assert page.evaluate('document.body.style.position')=='fixed'
    assert abs(float(page.evaluate('parseFloat(document.body.style.top)'))+position)<2
    assert dialog.evaluate('e=>getComputedStyle(e).overflow')=='hidden'
    panel=dialog.locator(':scope > div').first
    assert panel.evaluate('e=>getComputedStyle(e).overscrollBehaviorY')=='none'
    box=panel.bounding_box(); assert box['x']>=0 and box['x']+box['width']<=391,box
    page.screenshot(path=str(out/'mobile-dialog.png'))
    # A drag ending on the backdrop must not be treated as a dismissal click.
    startx=box['x']+box['width']/2; starty=box['y']+20
    endy=max(2,box['y']-12)
    page.mouse.move(startx,starty); page.mouse.down(); page.mouse.move(startx,endy,steps=8); page.mouse.up()
    page.wait_for_timeout(260); assert dialog.is_visible(), 'drag unexpectedly dismissed dialog'
    assert page.evaluate('document.body.style.position')=='fixed'
    page.keyboard.press('Escape')
    assert dialog.get_attribute('data-state')=='closing'
    dialog.wait_for(state='detached')
    assert page.evaluate('document.body.style.position')==''
    assert abs(page.evaluate('window.scrollY')-position)<3,(position,page.evaluate('window.scrollY'))
    # Nested book / share layers retain the scroll lock through the inner exit.
    page.goto(origin+'/catalog?book=motion8',wait_until='domcontentloaded')
    detail=page.locator('[data-layer][aria-label="Kitob haqida"]');detail.wait_for()
    page.get_by_title('Ulashish',exact=True).click()
    share=page.locator('[data-layer][aria-label="Ulashish"]'); share.wait_for()
    page.keyboard.press('Escape'); share.wait_for(state='detached')
    assert detail.is_visible() and page.evaluate('document.body.style.position')=='fixed'
    page.keyboard.press('Escape'); detail.wait_for(state='detached')
    assert page.evaluate('document.body.style.position')==''
    print('PASS mobile scroll lock, drag guard, nested layer and scroll restoration',flush=True)
    # Desktop keeps the normal document flow, with a small motion entrance/exit.
    desktop=browser.new_page(viewport={'width':1280,'height':800}); desktop.route('https://**/*',lambda route:route.abort()); desktop.add_init_script(fixture)
    desktop.goto(origin+'/catalog?book=motion0',wait_until='domcontentloaded')
    d=desktop.locator('[data-layer][aria-label="Kitob haqida"]');d.wait_for();desktop.wait_for_timeout(250)
    assert desktop.evaluate('document.body.style.position')==''
    assert d.locator(':scope > div').first.evaluate('e=>getComputedStyle(e).animationName')=='kittoModalEnter'
    desktop.screenshot(path=str(out/'desktop-dialog.png'))
    desktop.keyboard.press('Escape'); d.wait_for(state='detached')
    desktop.emulate_media(reduced_motion='reduce'); desktop.goto(origin+'/catalog?book=motion0',wait_until='domcontentloaded'); d.wait_for()
    assert d.evaluate('e=>getComputedStyle(e).animationName')=='none'
    desktop.keyboard.press('Escape'); d.wait_for(state='detached')
    print('PASS desktop entrance/exit and reduced motion',flush=True)
    # The Telegram host SDK is mocked locally; verify the global initializer calls
    # the supported gesture method on routes other than the catalog as well.
    tg=browser.new_page();tg.route('https://**/*',lambda route:route.abort())
    tg.add_init_script("window.Telegram={WebApp:{initData:'mock',ready(){},expand(){},enableClosingConfirmation(){},isVersionAtLeast(v){return v==='7.7'},disableVerticalSwipes(){window.__swipesDisabled=true}}};")
    tg.goto(origin+'/faq',wait_until='domcontentloaded');tg.wait_for_function('window.__swipesDisabled===true')
    print('PASS Telegram 7.7+ initialization',flush=True)
    browser.close()
