"""Two isolated local browser sessions. Intercept the test Supabase API."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
base='http://localhost:'+str(int(sys.argv[1]))
board=[]
def api(route,uid):
 r=route.request
 table=urlsplit(r.url).path.split('/')[-1]
 result=[]
 if table=='profiles':result=dict(id=uid,name='Kitobxon',provider='telegram',contact='+998900000000')
 if table=='wanted_listings':
  q=r.post_data_json
  result=[dict(x,mine=x['owner']==uid) for x in board if (not q['mine_only'] or x['owner']==uid) and q['search_text'].lower() in (x['title']+x['author']).lower()]
 if table=='wanted_books':
  if r.method=='POST':
   assert 'reader' not in r.post_data_json and 'contact' not in r.post_data_json
   board.insert(0,dict(id='one',owner=uid,**r.post_data_json))
  if r.method=='DELETE':
   assert 'reader=eq.first' in r.url and 'id=eq.one' in r.url and uid=='first'
   result=board.pop(0)
 route.fulfill(json=result,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 def reader(uid):
  p=b.new_page(viewport={'width':360,'height':800})
  p.set_default_timeout(15000)
  p.route('https://**/*',lambda r:r.abort())
  p.route('http://127.0.0.1:5557/**',lambda r:api(r,uid))
  p.add_init_script("""localStorage.kitto_geo_prompt_dismissed='true';localStorage.setItem('sb-127-auth-token',JSON.stringify({access_token:'test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'UID',app_metadata:{kitto_telegram:'UID',kitto_phone:'+998900000000'}}}))""".replace('UID',uid))
  p.goto(base+'/catalog',wait_until='domcontentloaded')
  expect(p.locator('header a[href="/wishlist"]')).to_be_visible()
  p.get_by_text('Izlanayotgan kitoblar',exact=True).first.click()
  p.wait_for_url('**/wanted')
  return p
 def btn(p,label):p.get_by_role('button',name=label,exact=True).click()
 def check(p,name):
  for w in (320,360,390,768,1024,1440,1920):
   p.set_viewport_size({'width':w,'height':800})
   p.wait_for_timeout(200)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,w)
   if w in (360,1440):p.screenshot(path=f'/workspace/{name}-{w}.png',full_page=True)
 p=reader('first')
 btn(p,'E’lon berish')
 p.wait_for_url('**/wanted/new')
 expect(p.get_by_role('button',name='Kitob izlayapman')).to_have_attribute('aria-pressed','true')
 p.get_by_label('Kitob nomi',exact=True).fill('Ufq')
 btn(p,'Bepul o‘qishga olish')
 btn(p,'1 oy')
 btn(p,'Kitobim bor')
 expect(p.locator('#swap-term-temporary-btn')).to_have_text('Bepul o‘qishga berish')
 btn(p,'Kitob izlayapman')
 expect(p.get_by_label('Kitob nomi',exact=True)).to_have_value('Ufq')
 expect(p.locator('[id^="swap-term-"]')).to_have_count(5)
 p.get_by_label('Muallif',exact=True).fill('Said Ahmad')
 p.get_by_label('Izoh',exact=True).fill('Lotin yozuvida')
 p.locator('#book-region').select_option(label='Toshkent shahri')
 p.locator('main input[inputmode=numeric]').first.fill('50000')
 p.evaluate('scrollTo(0,0)')
 check(p,'wanted-form')
 p.locator('main button[type=submit]').click()
 p.wait_for_url('**/wanted')
 expect(p.get_by_text('Ufq',exact=True)).to_be_visible()
 q=reader('second')
 expect(q.get_by_text('Ufq',exact=True)).to_be_visible()
 expect(q.get_by_text('Lotin yozuvida',exact=True)).to_be_visible()
 expect(q.locator('main')).to_contain_text('50 000')
 expect(q.get_by_text('Topdim',exact=True)).to_have_count(0)
 check(q,'wanted-board')
 btn(q,'Mening e’lonlarim')
 expect(q.get_by_text('Ufq',exact=True)).to_have_count(0)
 btn(q,'Barchasi')
 expect(q.get_by_text('Ufq',exact=True)).to_be_visible()
 q.get_by_label('E’lonlardan izlash').fill('Other')
 expect(q.get_by_text('Ufq',exact=True)).to_have_count(0)
 q.get_by_label('E’lonlardan izlash').fill('Ahmad')
 q.get_by_text('Menda bor',exact=True).click()
 expect(q.get_by_label('Kitob nomi',exact=True)).to_have_value('Ufq')
 expect(q.get_by_label('Muallif',exact=True)).to_have_value('Said Ahmad')
 expect(q.locator('#swap-term-sale-btn')).to_have_attribute('aria-pressed','true')
 btn(p,'Topdim')
 btn(p,'E’lonni yopish')
 expect(p.get_by_text('Ufq',exact=True)).to_have_count(0)
 assert not board
 print('PASS two readers, separate publisher, all and mine, details, responsive, search, offer, close')
 b.close()
