"""Offline UI checks for catalog filters, mobile shortcuts and a compact cabinet."""
import os,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
base=f'http://localhost:{int(sys.argv[1])}'
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
fixture="""
localStorage.setItem('kitto_geo_prompt_dismissed','true');localStorage.setItem('kitto_theme','light');
localStorage.setItem('kitto_user',JSON.stringify({id:'local-workspace',name:'Sinov Kitobxon',contact:'+998900000000',provider:'guest',wishlistBooks:[],trustScore:4}));
localStorage.setItem('kitto_books',JSON.stringify([
{id:'w1',title:'Ziyo',author:'Test',ownerId:'other',ownerName:'Sinov',category:'Tarix',city:'Toshkent',status:'active',condition:'yangi',createdAt:'2025-01-01'},
{id:'w2',title:'Alifbo',author:'Test',ownerId:'other',ownerName:'Sinov',category:'Badiiy adabiyot',city:'Samarqand',status:'active',condition:'yaxshi',createdAt:'2025-02-01'},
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
  m.screenshot(path=str(out/(name+'.png')))
 go('/')
 assert m.locator('.kit-quick-actions a:visible').count()==4
 snap('mobile-home')
 m.locator('.kit-quick-actions a[href="/catalog"]').click();m.wait_for_url('**/catalog');m.locator('.book-tile').first.wait_for()
 assert m.locator('.book-tile').first.bounding_box()['y']<740
 snap('mobile-catalog')
 m.locator('#catalog-filters-toggle').click()
 m.locator('#catalog-category').select_option('Badiiy adabiyot');assert m.locator('.book-tile').count()==1
 assert m.locator('.book-tile h3').first.inner_text()=='Alifbo'
 m.locator('#catalog-city').select_option('Toshkent');m.locator('#empty-reset-filters-btn').wait_for()
 m.locator('#empty-reset-filters-btn').click();m.locator('.book-tile').first.wait_for();assert m.locator('.book-tile').count()>=4
 m.locator('#catalog-sort').select_option('title');assert m.locator('.book-tile h3').first.inner_text()=='Alifbo'
 snap('mobile-filters');m.locator('#catalog-filters-toggle').click()
 print('PASS mobile home, catalog category/location/sort and reset',flush=True)
 go('/cabinet');m.locator('.kit-cabinet-actions').wait_for();assert m.locator('.kit-cabinet-metrics').count()==0;assert m.locator('.kit-cabinet-actions :is(button,a):visible').count()==4
 m.locator('.library').get_by_role('button',name='Faol (1)').click();m.locator('.library').wait_for();assert m.get_by_text('Javon faol',exact=True).is_visible();assert not m.get_by_text('Javon almashilgan',exact=True).is_visible()
 snap('mobile-cabinet')
 print('PASS compact cabinet and functional shortcuts',flush=True)
 go('/messages');m.locator('.thread-list [role="button"]').first.wait_for();assert m.locator('.thread-list [role="button"]').count()==2
 m.locator('.kit-thread-tabs button').nth(1).click();assert m.locator('.thread-list [role="button"]').count()==1
 assert m.locator('.thread-list').get_by_text('Ziyo').is_visible();snap('mobile-messages')
 print('PASS unread chat filter',flush=True)
 desktop=b.new_page(viewport={'width':1280,'height':800});desktop.add_init_script(fixture);desktop.route('https://**/*',lambda route:route.abort())
 desktop.goto(base+'/catalog',wait_until='domcontentloaded'); desktop.locator('.book-tile h3 button').first.wait_for(timeout=50000)
 assert desktop.evaluate('document.documentElement.scrollWidth<=innerWidth');assert desktop.locator('.book-tile').first.bounding_box()['y']<550
 desktop.screenshot(path=str(out/'desktop-catalog.png'))
 desktop.goto(base+'/',wait_until='domcontentloaded');desktop.locator('.kit-action-tile').first.wait_for();desktop.screenshot(path=str(out/'desktop-home.png'))
 print('PASS desktop home and catalog layouts',flush=True)
 b.close()
