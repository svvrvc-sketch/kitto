"""Offline UI checks for catalog filters, mobile shortcuts and a compact cabinet."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=f'http://localhost:{int(sys.argv[1])}'
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
fixture="""
localStorage.setItem('kitto_geo_prompt_dismissed','true');localStorage.setItem('kitto_theme','light');sessionStorage.setItem('kitto_user_coords',JSON.stringify({lat:41.30,lng:69.23}));
localStorage.setItem('kitto_user',JSON.stringify({id:'local-workspace',name:'Sinov Kitobxon',contact:'+998900000000',provider:'guest',wishlistBooks:[],trustScore:4}));
localStorage.setItem('kitto_books',JSON.stringify([
{id:'w1',title:'Ziyo',author:'Test',ownerId:'other',ownerName:'Sinov',category:'Tarix',city:'Toshkent',location:{lat:41.31,lng:69.21,addressText:'O‘zbekiston',coordinatesConfirmed:true},status:'active',condition:'yangi',createdAt:'2025-01-01'},
{id:'w2',title:'Alifbo',author:'Test',ownerId:'other',ownerName:'Sinov',category:'Badiiy adabiyot',city:'O‘zbekiston',location:{lat:40.998,lng:71.672,addressText:'O‘zbekiston',coordinatesConfirmed:true},status:'active',condition:'yaxshi',createdAt:'2025-02-01'},
{id:'w3',title:'Oydin',author:'Test',ownerId:'other',ownerName:'Sinov',category:'Tarix',city:'Samarqand',status:'active',condition:'yaxshi',createdAt:'2025-03-01'},
{id:'mine1',title:'Javon faol',author:'Test',ownerId:'local-workspace',ownerName:'Sinov Kitobxon',category:'Tarix',city:'Toshkent',status:'active',condition:'yaxshi',createdAt:'2025-04-01'},
{id:'mine2',title:'Javon almashilgan',author:'Test',ownerId:'local-workspace',ownerName:'Sinov Kitobxon',category:'Tarix',city:'Toshkent',status:'swapped',condition:'yaxshi',createdAt:'2025-01-01'},
{id:'mine3',title:'Javon o‘qishda',author:'Test',ownerId:'local-workspace',ownerName:'Sinov Kitobxon',category:'Tarix',city:'Toshkent',status:'temporarily_given',condition:'yaxshi',createdAt:'2025-01-01'}]));
localStorage.setItem('kitto_chats',JSON.stringify([
{id:'t1',ownerId:'other',ownerName:'Sinov boshqa',initiatorId:'local-workspace',initiatorName:'Sinov Kitobxon',bookTitle:'Ziyo',bookId:'w1',messages:[{id:'a',senderId:'other',text:'Yangi salom',createdAt:'2025-01-01',isRead:false}],updatedAt:'2025-01-01'},
{id:'t2',ownerId:'other2',ownerName:'Sinov ikkinchi',initiatorId:'local-workspace',initiatorName:'Sinov Kitobxon',bookTitle:'Alifbo',bookId:'w2',messages:[{id:'b',senderId:'other2',text:'O‘qilgan salom',createdAt:'2025-01-01',isRead:true}],updatedAt:'2025-01-01'}]));
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 m=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 m.route('https://**/*',lambda route:route.abort());m.add_init_script(fixture);m.set_default_timeout(50000);m.set_default_navigation_timeout(120000)
 def go(path): m.goto(base+path,wait_until='domcontentloaded'); m.wait_for_timeout(400)
 def snap(name):
  assert m.evaluate('document.documentElement.scrollWidth<=innerWidth'), name
  assert m.evaluate("""()=>Array.from(document.querySelectorAll('body *')).filter(e=>e.getClientRects().length && Array.from(e.childNodes).some(n=>n.nodeType===3 && n.textContent.trim()) && Number(getComputedStyle(e).fontWeight)>450).map(e=>e.textContent.trim().slice(0,40))""")==[], name
  m.screenshot(path=str(out/(name+'.png')))
 go('/')
 assert m.locator('.kit-dock a:visible').count()==5
 assert m.locator('.kit-footer nav a').count()==4
 assert m.locator('.kit-footer nav a[href="/catalog"],.kit-footer nav a[href="/cabinet"],.kit-footer nav a[href="/add-book"],.kit-footer nav a[href="/messages"],.kit-footer nav a[href="/wishlist"]').count()==0
 assert not m.locator('.kit-quick-actions').count()
 snap('mobile-home')
 m.locator('.kit-dock a[href="/catalog"]').click();m.wait_for_url('**/catalog');m.locator('.book-tile h3 button').first.wait_for()
 assert m.locator('.book-tile').first.bounding_box()['y']<740
 assert m.locator('.book-tile').first.evaluate('e=>getComputedStyle(e).borderTopColor')=='rgb(214, 206, 189)'
 assert m.locator('.catalog-search').evaluate('e=>getComputedStyle(e).borderTopColor')=='rgb(181, 173, 155)'
 assert m.get_by_role('navigation',name='Kitob bo‘limlari').locator('button').count()==5
 assert m.locator('#filter-all').get_attribute('aria-pressed')=='true'
 assert 'Toshkent' in m.locator('.book-tile').filter(has_text='Ziyo').locator('.book-location').inner_text()
 assert 'O‘zbekiston' not in m.locator('.book-tile').filter(has_text='Ziyo').locator('.book-location').inner_text()
 assert 'Namangan viloyati' in m.locator('.book-tile').filter(has_text='Alifbo').locator('.book-location').inner_text()
 snap('mobile-catalog')
 m.locator('#catalog-filters-toggle').click()
 assert m.locator('#catalog-category option').count()>=13
 assert m.locator('#catalog-city option').count()==15
 m.locator('#catalog-city').select_option('Namangan viloyati');assert m.locator('.book-tile').count()==1
 m.locator('#catalog-city').select_option('')
 m.locator('#catalog-condition').select_option('Yangi');assert m.locator('.book-tile').count()==1
 m.locator('#catalog-condition').select_option('')
 assert m.locator('#catalog-availability').count()==0
 m.locator('#catalog-distance').select_option('5');assert m.locator('.book-tile').count()==1
 m.locator('#catalog-distance').select_option('')
 m.locator('#catalog-category').select_option('Badiiy adabiyot');assert m.locator('.book-tile').count()==1
 assert m.locator('.book-tile h3').first.inner_text()=='Alifbo'
 m.locator('#catalog-city').select_option('Toshkent shahri');m.locator('#empty-reset-filters-btn').wait_for()
 m.locator('#empty-reset-filters-btn').click();m.locator('.book-tile').first.wait_for();assert m.locator('.book-tile').count()>=4
 m.locator('#catalog-sort').select_option('title');assert m.locator('.book-tile h3').first.inner_text()=='Alifbo'
 assert m.locator('#catalog-category').evaluate('e=>getComputedStyle(e).borderTopColor')=='rgb(181, 173, 155)'
 snap('mobile-filters');m.locator('#catalog-filters-toggle').click()
 print('PASS mobile home, catalog category/location/sort and reset',flush=True)
 go('/cabinet');m.locator('.account-tabs').wait_for();m.locator('.library').wait_for();assert m.locator('.kit-cabinet-metrics').count()==0;assert m.locator('.kit-cabinet-actions').count()==0
 assert m.locator('.account-tabs').evaluate('e=>getComputedStyle(e).borderTopLeftRadius')=='16px'
 assert m.locator('.account-tabs button[aria-pressed=true]').evaluate('e=>getComputedStyle(e).borderTopLeftRadius')=='11px'
 assert m.locator('.account-tabs button[aria-pressed=true]').evaluate('e=>getComputedStyle(e).borderTopWidth')=='0px'
 m.locator('.library').get_by_role('button',name='Faol (1)').click();m.locator('.library').wait_for();assert m.get_by_text('Javon faol',exact=True).is_visible();assert not m.get_by_text('Javon almashilgan',exact=True).is_visible()
 snap('mobile-cabinet')
 assert m.locator('a[href="/seller"]:visible').count()==1
 print('PASS compact cabinet without duplicated shortcuts',flush=True)
 go('/messages');m.locator('.thread-list [role="button"]').first.wait_for();assert m.locator('.thread-list [role="button"]').count()==2
 m.locator('.kit-thread-tabs button').nth(1).click();assert m.locator('.thread-list [role="button"]').count()==1
 assert m.locator('.thread-list').get_by_text('Ziyo').is_visible();snap('mobile-messages')
 m.get_by_label('Suhbat qidirish').fill('Yangi salom')
 assert m.locator('.thread-list').get_by_text('Ziyo').is_visible()
 m.get_by_label('Suhbat qidirish').fill('yoq123')
 assert not m.locator('.thread-list').get_by_text('Ziyo').is_visible()
 print('PASS message search and unread chat filter',flush=True)
 go('/add-book');m.locator('#book-region').wait_for();assert m.locator('#book-region option').count()==15
 assert m.locator('#book-region').input_value()==''
 m.locator('#book-region').select_option('Namangan viloyati');assert m.locator('#book-region').input_value()=='Namangan viloyati'
 print('PASS book publication requires a specific region',flush=True)
 desktop=b.new_page(viewport={'width':1280,'height':800});desktop.add_init_script(fixture);desktop.route('https://**/*',lambda route:route.abort())
 desktop.goto(base+'/catalog',wait_until='domcontentloaded'); desktop.locator('.book-tile h3 button').first.wait_for(timeout=50000)
 assert desktop.evaluate('document.documentElement.scrollWidth<=innerWidth');assert desktop.locator('.book-tile').first.bounding_box()['y']<550
 nav=desktop.locator('.kit-primary-nav:visible');assert nav.locator('a').count()==5;assert nav.locator('[aria-current=page]').inner_text()=='Katalog'
 assert float(nav.locator('a').first.evaluate('e=>getComputedStyle(e).fontWeight'))<=500
 assert nav.locator('[aria-current=page]').evaluate('e=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
 assert nav.locator('[aria-current=page]').evaluate("e=>getComputedStyle(e,'::after').height")=='2px'
 desktop.screenshot(path=str(out/'desktop-catalog.png'))
 desktop.goto(base+'/',wait_until='domcontentloaded');desktop.locator('#landing-hero-catalog-btn').wait_for();desktop.screenshot(path=str(out/'desktop-home.png'))
 desktop.set_viewport_size({'width':768,'height':800});desktop.locator('.kit-primary-nav:visible').wait_for();assert desktop.locator('.kit-primary-nav:visible [aria-current=page]').inner_text()=='Bosh sahifa'
 assert desktop.evaluate('document.documentElement.scrollWidth<=innerWidth')
 desktop.screenshot(path=str(out/'tablet-navigation.png'))
 print('PASS desktop home and catalog layouts',flush=True)
 single=b.new_page(viewport={'width':320,'height':640},is_mobile=True,has_touch=True);single.route('https://**/*',lambda route:route.abort())
 single.add_init_script("localStorage.setItem('kitto_geo_prompt_dismissed','true');localStorage.setItem('kitto_theme','dark');localStorage.setItem('kitto_books',JSON.stringify([{id:'one',title:'Nomus',author:'Test',category:'Detektiv',city:'O‘zbekiston',status:'active',condition:'yaxshi',ownerId:'other'}]));")
 single.goto(base+'/catalog',wait_until='domcontentloaded');single.locator('.book-tile h3 button').first.wait_for(timeout=50000)
 for width in [320,390,768,920,1440,1920]:
  single.set_viewport_size({'width':width,'height':820})
  single.wait_for_timeout(120)
  tile=single.locator('.book-tile').first
  assert tile.bounding_box()['width']<=530
  assert tile.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  assert tile.locator('.cover-distance,.cover-condition').count()==0
 single.set_viewport_size({'width':320,'height':640})
 assert single.locator('#catalog-filters-toggle').count()==0
 assert 'Hudud ko‘rsatilmagan' in single.locator('.book-location').inner_text()
 assert 'Sizdan' not in single.locator('.book-location').inner_text()
 assert single.locator('.kit-results-row p').inner_text().startswith('1 ')
 assert single.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert single.locator('.book-tile').first.evaluate('e=>getComputedStyle(e).borderTopColor')=='rgb(48, 53, 45)'
 single.screenshot(path=str(out/'single-book-catalog.png'))
 print('PASS single-book catalog without meaningless filters',flush=True)
 b.close()
