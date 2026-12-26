"""Run against a local build without production credentials."""
from playwright.sync_api import sync_playwright, expect
import sys
import json

base = 'http://localhost:' + str(int(sys.argv[1]))
types = ['sale','gift','permanent','rent','temporary']
books = [dict(id=k,title='Kitob '+str(i),author='Muallif',ownerId='other',ownerName='Kitobxon',status='active',
              swapTerm=dict(type=k,durationLabel='12 000 so‘m' if k=='sale' else 'Ijara' if k=='rent' else 'Kitob',priceUZS=12000 if k in ('sale','rent') else None)) for i,k in enumerate(types)]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page.set_default_timeout(15000)
    page.route('https://**/*',lambda r:r.abort())
    page.add_init_script("localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_books="+json.dumps(json.dumps(books)))
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)[:100]))
    def go(path):
        page.goto(base+path,wait_until='domcontentloaded')
        page.wait_for_timeout(400)
    go('/')
    page.locator('a[href="/catalog/sale"]').first.click()
    page.locator('#filter-sale[aria-pressed=true]').wait_for()
    cards=page.locator('article.book-tile')
    for section in types:
        if section!='sale':
            page.locator('#filter-'+section).click()
            page.wait_for_url("**/catalog/"+section)
        expect(cards).to_have_count(1)
        assert cards.first.locator('h3').inner_text()=='Kitob '+str(types.index(section))
        page.wait_for_url("**/catalog/"+section)
        if section in ['sale','rent']:
            assert '12 000 so‘m' in cards.first.inner_text()
            assert not page.locator('[id^=book-swap-btn-]').count()
    page.locator('#filter-all').click()
    expect(cards).to_have_count(5)
    page.get_by_role('navigation',name='Kitob bo‘limlari').get_by_text('Kerakli kitoblar').click()
    page.wait_for_url('**/wishlist')
    for kind in ['sale','rent']:
        go('/book/'+kind)
        expect(page.locator("main")).to_contain_text("12 000 so‘m", timeout=15000)
        assert not page.get_by_text('Almashuvni taklif qilish').count()
        go('/add-book?section='+kind)
        page.locator('#swap-term-'+kind+'-btn[aria-pressed=true]').wait_for()
        price=page.locator('input[inputmode=numeric]').first
        for value,expected in [('0',False),('-12',False),('5 000',True),('12abc',False)]:
            price.fill(value)
            assert price.evaluate('e=>e.checkValidity()')==expected
        page.locator('#swap-term-temporary-btn').click()
        assert not price.count()
    go('/book/rent')
    days=page.get_by_role("spinbutton")
    days.fill("3")
    expect(page.locator('main')).to_contain_text('36 000 so‘m')
    page.evaluate("localStorage.kitto_user=JSON.stringify({id:'buyer',provider:'guest',name:'Reader',contact:'+998900000000',wishlistBooks:[]})")
    go('/wishlist')
    page.get_by_label('Kitob nomi',exact=True).fill('Kitob 1')
    page.get_by_role('button',name='Qo‘shish',exact=True).click()
    expect(page.get_by_text('Mos e’lonlar (1)')).to_be_visible()
    page.get_by_label('Kitob 1 kitobini olib tashlash').click()
    expect(page.get_by_text('Mos e’lonlar (1)')).to_have_count(0)
    print('PASS five listing types, wishlist, prices, links',flush=True)
    page.evaluate("localStorage.removeItem('kitto_user')")
    for path in ["/catalog/"+k for k in types]+["/","/shops","/activity","/cart",'/catalog','/wishlist','/add-book','/book/permanent','/messages','/cabinet','/login','/about','/faq','/safety','/how-it-works','/user/other','/admin']:
        go(path)
        assert page.locator('a[href="/seller"]').count()==int(page.url.split("?")[0].split("#")[0]==base+"/cabinet"),(path,page.url)
        for width in [320,360,390,768,1024,1280,1440,1920,2560]:
            page.set_viewport_size({'width':width,'height':850})
            page.wait_for_timeout(65)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(path,width)
            assert page.locator('nav[aria-label="Kitob bo‘limlari"]').evaluate_all('ns=>ns.every(n=>Array.from(n.children).every(c=>c.scrollWidth<=c.clientWidth+1&&c.clientHeight>=44))'), (path,width)
        print(path,'PASS',flush=True)
    assert not errors, errors
    browser.close()
