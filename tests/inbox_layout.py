"""Run on the local build with the stub project at port 5557."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

def api(route):
    path = urlsplit(route.request.url).path.split('/')[-1]
    data = []
    if path == 'books':
        data = [dict(id=title,title=title,author='Test',owner_id='peer',owner_name='Salima',status='active')
                for title in ['Ufq','Nomus']]
    if path == 'chats':
        data = [dict(id='demo',owner_id='me',initiator_id='peer',book_id='ufq',book_title='Ufq',
                     initiator_name='Salima',owner_name='Kitobxon',messages=[])]
    route.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':1359,'height':641})
    p.route('https://**/*',lambda r:r.abort())
    p.route('http://127.0.0.1:5557/**',api)
    p.add_init_script("""localStorage.kitto_theme='dark';localStorage.kitto_geo_prompt_dismissed='true';
    localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:'test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'me',app_metadata:{kitto_telegram:'77',kitto_phone:'+998900000000'}}}));""")
    p.goto('http://localhost:'+str(int(sys.argv[1]))+'/messages?thread=demo',timeout=60000)
    p.set_default_timeout(20000)
    box=p.get_by_label('Xabar yozing',exact=True)
    expect(box).to_be_visible()
    expect(p.get_by_label('Qoralamalar',exact=True)).to_have_count(0)
    for w in [1359,1024,768,360,320,1440]:
        p.set_viewport_size({'width':w,'height':641})
        p.wait_for_timeout(350)
        assert p.evaluate("""[...document.querySelectorAll('.chat-layout,.conversation-head,.thread-heading,.kit-thread-tabs,form')].every(el=>el.scrollWidth<=el.clientWidth+1)"""),w
        p.screenshot(path=f'/tmp/thread-{w}.png')
    p.get_by_label('Suhbatlar menyusi',exact=True).first.click()
    p.locator('dialog[open]').get_by_text('Yangi suhbat').click()
    rows=p.locator('.reader-results button')
    expect(rows).to_have_count(1)
    expect(rows.first).to_contain_text('Salima')
    expect(p.get_by_text('Oxirgi suhbatlar')).to_be_visible()
    search=p.get_by_label('Kitobxon ismi',exact=True)
    search.fill('Ufq')
    expect(rows).to_have_count(0)
    for query in ['S','Sa','Sal','Sa']:
        search.fill(query)
        expect(rows).to_have_count(1)
        expect(rows.first).to_contain_text('2 ta faol kitob')
    search.clear()
    expect(p.get_by_text('Oxirgi suhbatlar')).to_be_visible()
    search.fill('Sal')
    rows.first.click()
    expect(rows).to_have_count(2)
    rows.filter(has_text='Nomus').click()
    expect(p.locator('.conversation-head')).to_contain_text('Nomus')
    print('PASS')
