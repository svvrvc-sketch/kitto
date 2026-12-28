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
        result=[dict(id='b',title='Ufq',author='Said Ahmad',category='Badiiy adabiyot',condition='yangi',status='active',swap_term=dict(type='sale',priceUZS=50000))]
        if 'status' not in q:
            result.append(dict(result[0],id='old',title='Nomus',status='swapped',category='Boshqa',condition='yaxshi',swap_term=dict(type='sale',priceUZS=25000)))
    if u.path.endswith('/kitto_shop_counts'):result=[dict(shop_id='seller',total=1)]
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
    p.add_init_script("""localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:'test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'seller',app_metadata:{kitto_telegram:'77',kitto_phone:'+998900000000'}}}));""")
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
    p.locator('[name=region]').select_option('Toshkent shahri')
    p.locator('[name=format]').select_option('Onlayn')
    p.locator('[name=hours]').fill('09:00–18:00')
    p.get_by_label('Olib ketish').check()
    p.get_by_text('Kitob yo‘nalishlari').click()
    p.get_by_label('Badiiy adabiyot').check()
    widths()
    p.get_by_text('Kitob yo‘nalishlari').click()
    if len(sys.argv)>2:p.locator('form').screenshot(path=sys.argv[2]+'/shop-settings.png')
    button('Do‘kon ochish')
    expect(p.get_by_text('Nomus')).to_be_visible()
    p.get_by_text('Filtrlar',exact=True).click()
    p.get_by_label('E’lon holati').select_option('Sotuvda')
    expect(p.get_by_text('Nomus')).to_have_count(0)
    p.get_by_label('Kitob holati').select_option('Yangi')
    p.get_by_label('Janr').select_option('Badiiy adabiyot')
    p.get_by_label('Eng kam narx').fill('45000')
    expect(p.get_by_text('Ufq')).to_be_visible()
    widths()
    if len(sys.argv)>2:p.locator('#shop-filters').screenshot(path=sys.argv[2]+'/shop-stock.png')
    p.get_by_label('Eng yuqori narx').fill('40000')
    expect(p.locator('main [role=alert]')).to_be_visible()
    button('Tozalash')
    p.locator('#shop-filters').get_by_label('Saralash').select_option('Avval arzonlari')
    expect(p.locator('main h3').first).to_have_text('Nomus')
    button('Tozalash')
    button('Tahrirlash')
    expect(p.get_by_label('Olib ketish')).to_be_checked()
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
    expect(p.get_by_text('1 ta kitob',exact=True)).to_be_visible()
    p.get_by_text('Filtrlar').click()
    p.get_by_label('Viloyat').select_option('Toshkent shahri')
    p.get_by_label('Do‘kon turi').select_option('Onlayn')
    p.get_by_label('Yetkazib berish').select_option('Olib ketish')
    p.get_by_label('Yo‘nalish').select_option('Badiiy adabiyot')
    expect(p.get_by_text('Ziyo kitoblari')).to_be_visible()
    p.get_by_label('Yo‘nalish').select_option('Boshqa')
    expect(p.get_by_text('Mos do‘kon topilmadi.')).to_be_visible()
    button('Tozalash')
    p.get_by_label('Qidirish',exact=True).fill('Buxoro')
    expect(p.get_by_text('Mos do‘kon topilmadi.')).to_be_visible()
    assert not errors,errors
    print('PASS shop creation, editing, catalog, visibility and responsive layouts')
    b.close()
