"""Local browser contract test. Use the same offline test build as tests/shops.py."""
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlparse,parse_qs
import sys
base='http://localhost:'+str(int(sys.argv[1]))
cart=[]
follows=[]
user=dict(id='buyer',name='Reader',contact='+998900000000',provider='guest',wishlist_books=['O‘tkan kunlar'])
books=[dict(id='one',owner_id='seller',owner_name='Kitobxon',title='O‘tkan kunlar',author='Abdulla Qodiriy',swap_term=dict(type='sale',priceUZS=50000),status='active',city='Toshkent',created_at='2026-01-01'),dict(id='two',owner_id='seller',owner_name='Kitobxon',title='Ufq',author='Said Ahmad',swap_term=dict(type='sale',priceUZS=20000),status='active',city='Toshkent',created_at='2026-02-01')]
notes=[dict(id='n',kind='wish',title='Ufq',book='two',seen=False,created_at='2026-01-01')]
errors=[]
def api(route):
    r=route.request
    path=urlparse(r.url)
    name=path.path.split('/')[-1]
    q=parse_qs(path.query)
    result=[]
    if name=='chats':
        result=[dict(id='test',owner_id='seller',initiator_id='buyer',book_title='Ufq',owner_name='Sinov',messages=[dict(id='m',text='Do‘kon ochiq',senderId='seller',createdAt='2026-01-01T09:00:00',isRead=False),dict(id='m2',text='Kitobni ertaga olsam bo‘ladimi?',senderId='buyer',createdAt='2026-01-01T09:03:00',isRead=True),dict(id='m3',text='Albatta. Soat o‘nda kutaman.',senderId='seller',createdAt='2026-01-02T09:07:00',isRead=True)])]
        result.append(dict(id='second',owner_id='other',initiator_id='buyer',book_title='Dunyoning ishlari',owner_name='Malika',messages=[]))
    if name=='book_requests':
        result=[dict(id='req',owner_id='seller',reader_id='buyer',book='two',title='Ijara kitobi',kind='rent',state='reading',due_at='2020-01-01',total=6000,days=3)]
    if name=='profiles' and 'in.' in path.query:
        result=[dict(id='seller',name='Kitobxon',avatar_url='/icon.png')]
    elif name=='profiles':
        result=user if q.get('id')==['eq.buyer'] else dict(user,id='seller',name='Kitobxon')
    if name=='books':result=books
    if name=='reader_cart':
        if r.method=='POST':cart.append(r.post_data_json['book'])
        if r.method=='DELETE':cart.remove(q['book'][0][3:])
        result=[dict(book=x,books=next(b for b in books if b['id']==x)) for x in cart]
    if name=='reader_follows':
        if r.method=='POST': follows.append(r.post_data_json['target'])
        if r.method=='DELETE': follows.clear()
        result=[dict(target=x) for x in follows]
    if name=='checkout_books':
        assert r.post_data_json['selection']=={'one':50000}
        cart.clear()
        result=1
    if name=='reader_activity':
        if r.method=='PATCH':notes[0]['seen']=True
        result=notes
    route.fulfill(json=result,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':844})
    p.set_default_timeout(18000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',lambda r:r.abort())
    p.route('http://127.0.0.1:5557/**',api)
    p.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'; localStorage.kitto_user=JSON.stringify({id:'buyer',name:'Reader',contact:'+998900000000',provider:'guest',wishlistBooks:['O‘tkan kunlar']})")
    def go(path):
        p.goto(base+path,wait_until='domcontentloaded')
    def btn(name):
        p.get_by_role('button',name=name,exact=True).click()
    def check(path):
        for w in [320,360,390,768,1024,1440,1920]:
            p.set_viewport_size({'width':w,'height':844});p.wait_for_timeout(90)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(path,w)
        p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(400)
        print(path,'PASS',flush=True)
    go('/')
    expect(p.get_by_text('O‘tkan kunlar',exact=True).first).to_be_visible()
    check('home')
    go('/catalog/sale')
    p.locator('.catalog-search input').first.fill('qodiriy otkan')
    expect(p.locator('.book-tile')).to_have_count(1)
    check('search')
    go('/book/one')
    btn('Savatchaga qo‘shish')
    expect(p.get_by_text('Savatcha →')).to_be_visible()
    check('book')
    go('/cart')
    expect(p.get_by_text('Jami 50 000 so‘m')).to_be_visible()
    check('cart')
    btn('Xarid so‘rovlarini yuborish (1)')
    expect(p.get_by_text('So‘rovlar yuborildi.',exact=False)).to_be_visible()
    assert not cart
    go('/activity')
    expect(p.get_by_text('O‘qilmagan (1)')).to_be_visible()
    btn("O‘qildi deb belgilash")
    expect(p.get_by_text("O‘qilmagan (0)")).to_have_count(0)
    p.locator('a[href="/activity/requests"]').first.click()
    expect(p.get_by_text('Muddat o‘tgan',exact=False)).to_be_visible()
    btn('Kelgan')
    expect(p.get_by_text('Ijara kitobi',exact=False)).to_have_count(0)
    btn('Yuborilgan')
    expect(p.get_by_text('Ijara kitobi',exact=False)).to_be_visible()
    check('activity')
    notes.clear()
    go('/activity')
    expect(p.get_by_text('Sizda bildirishnoma mavjud emas')).to_be_visible()
    go('/user/seller')
    btn('Obuna bo‘lish')
    expect(p.get_by_text('Obunani bekor qilish')).to_be_visible()
    assert follows==['seller']
    btn('Obunani bekor qilish')
    expect(p.get_by_text('Obuna bo‘lish')).to_be_visible()
    assert not follows
    check('profile')
    go('/messages')
    p.locator('.thread-list [role=button]').first.wait_for()
    for theme in ('dark','light'):
        p.evaluate("theme=>document.documentElement.classList.toggle('dark',theme==='dark')",theme)
        for w in (360,768,1024,1920):
            p.set_viewport_size({'width':w,'height':900})
            p.wait_for_timeout(250)
            panels=p.locator('.chat-layout > div:visible')
            assert panels.count()==(3 if w>=1024 else 2 if w>=768 else 1)
            assert panels.evaluate_all('''els=>els.every(el=>{
              const css=getComputedStyle(el), box=el.getBoundingClientRect()
              const first=els[0].getBoundingClientRect()
              return css.overflow==='hidden' && box.top===first.top && box.bottom===first.bottom &&
                css.borderRadius===(innerWidth>=768?'18px':'0px') &&
                css.borderRightWidth===(innerWidth>=768?'1px':'0px') &&
                css.borderColor===getComputedStyle(els[0]).borderColor
            })'''), (theme,w)
            if w==1920:
                p.screenshot(path='/workspace/chat-lines-'+theme+'.png')
                p.locator('.chat-rail [title^="Menyuni kengaytirish"]').click()
                assert p.locator('.chat-rail aside').evaluate("el=>getComputedStyle(el).borderRightWidth==='0px'")
                p.locator('.chat-rail [title^="Menyuni ixchamlash"]').click()
    p.set_viewport_size({'width':390,'height':844})
    p.get_by_label('Suhbat qidirish').fill('dokon ochiq')
    expect(p.locator('.thread-list').get_by_text('Ufq')).to_be_visible()
    p.get_by_label('Suhbat qidirish').fill('missing')
    expect(p.locator('.thread-list').get_by_text('Ufq')).to_have_count(0)
    check('messages')
    p.get_by_label('Suhbat qidirish').fill('')
    p.locator('.thread-list').get_by_text('Ufq').click()
    expect(p.locator('.chat-row')).to_have_count(3)
    expect(p.locator('.chat-day')).to_have_text(['1 yanvar 2026','2 yanvar 2026'])
    expect(p.locator('.chat-log')).to_have_css('animation-name','pageReveal')
    check('chat')
    expect(p.locator('.chat-peer')).to_have_attribute('href','/user/seller')
    expect(p.locator('.chat-peer img')).to_be_visible()
    p.wait_for_function("document.querySelector('.chat-peer img')?.naturalWidth > 0")
    expect(p.locator('.thread-list .chat-avatar img')).to_have_count(1)
    p.screenshot(path='/workspace/chat-compact.png')
    btn('Suhbatni mahkamlash')
    btn('Xabarlardan izlash')
    p.get_by_label('Suhbat ichida qidirish').fill('o')
    expect(p.locator('[data-match=true]')).to_have_id('chat-msg-m')
    btn('Keyingi natija')
    expect(p.locator('[data-match=true]')).to_have_id('chat-msg-m2')
    btn('Izlashni yopish')
    composer=p.get_by_label('Xabar yozing',exact=True)
    composer.fill('Rahmat, soat o‘nda boraman.')
    btn('Suhbatlarga qaytish')
    expect(p.locator('.thread-list')).to_contain_text('Qoralama')
    p.screenshot(path='/workspace/chat-list.png')
    p.locator('.thread-list').get_by_text('Malika').click()
    expect(composer).to_have_value('')
    btn('Suhbatlarga qaytish')
    p.reload()
    btn('Mahkamlangan suhbatlar')
    expect(p.locator('.thread-list [role=button]')).to_have_count(1)
    p.locator('.thread-list').get_by_text('Ufq').click()
    expect(composer).to_have_value('Rahmat, soat o‘nda boraman.')
    p.context.grant_permissions(['clipboard-read','clipboard-write'])
    p.locator('.message-more').first.click()
    btn('Nusxalash')
    p.wait_for_timeout(350)
    assert p.evaluate('navigator.clipboard.readText()')=='Do‘kon ochiq'
    p.locator('.message-more').last.click()
    btn('Javob')
    expect(p.locator('.reply-preview')).to_contain_text('Albatta')
    with p.expect_request(lambda r:r.method=='POST' and '/rest/v1/chats' in r.url) as write:
        btn('Yuborish')
    assert write.value.post_data_json['messages'][-1]['replyTo']=='m3'
    expect(p.locator('.message-quote')).to_contain_text('Albatta')
    expect(composer).to_have_value('')
    p.locator('.message-quote').click()
    expect(p.locator('#chat-msg-m3')).to_be_focused()
    print('PASS reply, pin, draft isolation, reload, search, clipboard',flush=True)
    for w in [390,1440]:
        p.set_viewport_size({'width':w,'height':844})
        p.wait_for_timeout(450)
        p.screenshot(path='/workspace/chat-tools-'+str(w)+'.png')
    p.emulate_media(reduced_motion='reduce')
    expect(p.locator('.chat-log')).to_have_css('animation-name','none')
    assert not errors,errors
    b.close()
