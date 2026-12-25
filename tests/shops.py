"""Run on a local build with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:5557 and a dummy anon key."""
from playwright.sync_api import sync_playwright,expect
import sys
from urllib.parse import urlparse,parse_qs
base='http://localhost:'+str(int(sys.argv[1]))
shops=[]
errors=[]
def api(route):
    req=route.request
    u=urlparse(req.url)
    q=parse_qs(u.query)
    result=[]
    if u.path.endswith('/bookshops'):
        if req.method in ['POST','PATCH']:
            shops[:]=[dict(req.post_data_json,owner_id='seller')]
            result=shops[0]
        else:
            result=[s for s in shops if s['published'] or 'published' not in q]
    if u.path.endswith('/books') and 'owner_id' in q:
        assert q['swap_term->>type']==['eq.sale'] and q['owner_id']==['eq.seller']
        result=[dict(id='b',title='Ufq',author='Said Ahmad',status='active',swap_term=dict(type='sale',priceUZS=50000))]
        if 'status' not in q:
            result.append(dict(result[0],id='old',title='Nomus',status='swapped'))
    if u.path.endswith('/profiles'):
        result=dict(id='seller',name='Sinov',contact='+998900000000')
    route.fulfill(json=result,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':360,'height':820})
    p.set_default_timeout(15000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',lambda r:r.abort())
    p.route('http://127.0.0.1:5557/**',api)
    p.add_init_script("localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_user=JSON.stringify({id:'seller',name:'Sinov',contact:'+998900000000',provider:'guest'})")
    def visit(path):
        p.goto(base+path,wait_until='domcontentloaded')
    def button(name):
        p.get_by_role('button',name=name,exact=True).click()
    def widths():
        for w in [320,360,390,768,1024,1440,1920]:
            p.set_viewport_size({'width':w,'height':820})
            p.wait_for_timeout(100)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
    visit('/seller')
    p.locator('[name=name]').fill('Ziyo kitoblari')
    p.locator('[name=city]').fill('Toshkent')
    widths()
    button('Do‘kon ochish')
    expect(p.get_by_text('Nomus')).to_be_visible()
    widths()
    button('Tahrirlash')
    p.locator('[name=published]').uncheck()
    button('Saqlash')
    expect(p.get_by_text('Ziyo kitoblari · Yashirilgan')).to_be_visible()
    visit('/shops/seller')
    expect(p.get_by_text('Do‘kon topilmadi yoki yashirilgan.')).to_be_visible()
    visit('/seller')
    button('Tahrirlash')
    p.locator('[name=published]').check()
    button('Saqlash')
    p.get_by_text('Do‘konni ko‘rish').click()
    expect(p.get_by_text('Ufq')).to_be_visible()
    expect(p.get_by_text('Nomus')).to_have_count(0)
    widths()
    visit('/shops')
    expect(p.get_by_text('Ziyo kitoblari')).to_be_visible()
    widths()
    p.get_by_label('Qidirish',exact=True).fill('Buxoro')
    expect(p.get_by_text('Mos do‘kon topilmadi.')).to_be_visible()
    assert not errors,errors
    print('PASS shop creation, editing, catalog, visibility and responsive layouts')
    b.close()
