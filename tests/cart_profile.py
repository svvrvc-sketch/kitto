"""Local configured test build with isolated Supabase responses, like hub.py."""
from playwright.sync_api import sync_playwright,expect
from urllib.parse import urlsplit
import sys
base='http://localhost:'+str(int(sys.argv[1]))
reader=dict(id='local-ui',name='Kitobxon',contact='+998900000000',provider='telegram',telegram_username='kitobxon_test',city='O‘zbekiston')
writes=[]
def api(route):
 request=route.request
 result=[]
 if urlsplit(request.url).path.endswith('/profiles'):
  result=reader
  if request.method=='PATCH':
   writes.append(request.post_data_json)
   if len(writes)==1:
    route.fulfill(status=403,json={'message':'denied'})
    return
   reader.update(writes[-1])
   result={'id':reader['id']}
 route.fulfill(json=result,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':800})
 p.set_default_timeout(12000)
 p.add_init_script("""localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_theme='dark';
 localStorage.kitto_user=JSON.stringify({id:'local-ui',name:'Kitobxon',contact:'+998900000000',telegramUsername:'kitobxon_test',provider:'telegram',city:'O‘zbekiston'})""")
 p.route('https://**/*',lambda r:r.abort())
 p.route('http://127.0.0.1:5557/**',api)
 p.goto(base+'/cart')
 heading=p.get_by_role('heading',name='Savatingiz hozircha bo‘sh')
 expect(heading).to_be_visible()
 icon=p.locator('main div:has(> h2) > svg[viewBox]')
 expect(icon).to_be_visible()
 link=p.get_by_role('link',name='Kitob tanlash')
 expect(link).to_have_attribute('href','/catalog/sale')
 for w in (320,360,390,768,1024,1440):
  p.set_viewport_size({'width':w,'height':800})
  p.wait_for_timeout(300)
  rect=icon.bounding_box()
  assert abs(rect['x']+rect['width']/2-w/2)<6 and abs((rect['y']+link.bounding_box()['y']+44)/2-400)<50,(w,rect)
  assert rect['y']+rect['height']<=heading.bounding_box()['y']<link.bounding_box()['y']
  if w in (360,1440):
   p.screenshot(path=f'/workspace/empty-cart-{w}.png')
 link.click()
 p.wait_for_url('**/catalog/sale')
 print('PASS centered empty cart and link',flush=True)
 p.goto(base+'/cabinet')
 p.get_by_role('button',name='Tahrirlash',exact=True).first.click()
 f=p.get_by_role('form',name='Profilni tahrirlash')
 f.locator('textarea').fill('Kitoblar')
 f.get_by_text('Saqlash',exact=True).click()
 expect(f.get_by_role('alert')).to_be_visible()
 f.get_by_text('Saqlash',exact=True).click()
 expect(f).to_have_count(0)
 assert len(writes)==2 and all(set(x)=={'bio','age','name','city','favorite_genres'} for x in writes),writes
 p.reload()
 p.get_by_role('button',name='Tahrirlash',exact=True).first.click()
 expect(f.locator('textarea')).to_have_value('Kitoblar')
 print('PASS rejected update, retry, reload and immutable contact fields',flush=True)
 b.close()
