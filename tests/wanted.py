"""Offline configured build. Intercept the Supabase API without sending notifications."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
base='http://localhost:'+str(int(sys.argv[1]))
reader=dict(id='reader',name='Kitobxon',provider='telegram',contact='+998900000000')
board=[dict(id='a',title='O‘tkan kunlar',author='Abdulla Qodiriy',mine=False)]
def api(route):
 r=route.request
 table=urlsplit(r.url).path.split('/')[-1]
 result=[]
 if table=='profiles':result=reader
 if table=='wanted_board':
  q=r.post_data_json
  result=[x for x in board if (not q['mine_only'] or x['mine']) and q['search_text'].lower() in (x['title']+x['author']).lower()]
 if table=='wanted_books':
  if r.method=='POST':
   assert set(r.post_data_json)=={'title','author'}
   board.insert(0,dict(id='b',mine=True,**r.post_data_json))
  if r.method=='DELETE':
   assert 'reader=eq.reader' in r.url and 'id=eq.b' in r.url
   result=board.pop(0)
 route.fulfill(json=result,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':800})
 p.set_default_timeout(12000)
 p.route('https://**/*',lambda r:r.abort())
 p.route('http://127.0.0.1:5557/**',api)
 p.add_init_script("""localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_user=JSON.stringify({id:'reader',name:'Kitobxon',provider:'telegram',contact:'+998900000000'})""")
 p.goto(base+'/catalog')
 expect(p.locator('header a[href="/wishlist"]')).to_be_visible()
 p.get_by_text('Kerakli kitoblar',exact=True).first.click()
 p.wait_for_url('**/wanted')
 expect(p.get_by_text('O‘tkan kunlar')).to_be_visible()
 def btn(name): p.get_by_role('button',name=name,exact=True).click()
 btn('E’lon berish')
 p.get_by_label('Kitob nomi',exact=True).fill('Ufq')
 p.get_by_label('Muallif',exact=True).fill('Said Ahmad')
 p.locator('main form button').click()
 expect(p.get_by_text('Ufq',exact=True)).to_be_visible()
 expect(p.get_by_text('O‘tkan kunlar')).to_have_count(0)
 btn('Barchasi')
 expect(p.get_by_text('O‘tkan kunlar')).to_be_visible()
 p.get_by_label('E’lonlardan izlash').fill('Qodiriy')
 expect(p.get_by_text('Ufq',exact=True)).to_have_count(0)
 p.get_by_label('E’lonlardan izlash').fill('')
 expect(p.get_by_text('Ufq',exact=True)).to_be_visible()
 for w in (320,360,390,768,1024,1440,1920):
  p.set_viewport_size({'width':w,'height':800})
  p.wait_for_timeout(180)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
  if w in (360,1440):p.screenshot(path=f'/workspace/wanted-{w}.png')
 btn('Topdim')
 btn('E’lonni yopish')
 expect(p.get_by_text('Ufq',exact=True)).to_have_count(0)
 p.get_by_text('Menda bor',exact=True).click()
 expect(p.locator('main input[type=text]').first).to_have_value('O‘tkan kunlar')
 assert 'Abdulla Qodiriy' in p.locator('main input').evaluate_all('els=>els.map(e=>e.value)')
 print('PASS navigation, publish, mine, search, responsive, close, offer')
 b.close()
