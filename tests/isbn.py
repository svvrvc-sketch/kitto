"""Offline UI regression for the ISBN helper."""
from playwright.sync_api import sync_playwright,expect
import sys
from pathlib import Path
base='http://localhost:'+str(int(sys.argv[1]))
out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.route('https://**/*',lambda r:r.abort())
 p.add_init_script("localStorage.kitto_theme='dark';localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_user=JSON.stringify({id:'test',name:'Sinov',contact:'+998900000000',provider:'guest'})")
 p.goto(base+'/add-book',wait_until='domcontentloaded')
 box=p.locator('.isbn-lookup')
 box.locator('summary').click()
 field=box.locator('input')
 notice=box.locator('[role=status]')
 field.fill('9789910953324')
 field.press('Enter')
 expect(notice).to_contain_text('tekshiring')
 for status,text in [(503,'yakunlab'),(404,'kataloglarda'),(200,'tekshiring')]:
  p.route('**/api/isbn?*',lambda r:r.fulfill(status=status,json={'title':'Test','author':'Test author','source':'Open Library'}))
  field.fill('9789910953323')
  box.locator('button').click()
  expect(notice).to_contain_text(text)
  p.unroute('**/api/isbn?*')
 expect(p.locator('input[placeholder*="Said Ahmad"]')).to_have_value('Test author')
 p.evaluate("""localStorage.setItem('kitto:isbn:test:9789910953323',JSON.stringify({title:'Test 2',author:'Writer'}))""")
 field.press('Enter')
 expect(notice).to_contain_text('avvalgi')
 expect(p.locator('input[placeholder*="Said Ahmad"]')).to_have_value('Writer')
 field.fill('')
 for w in [320,360,390,768,1024,1440]:
  p.set_viewport_size({'width':w,'height':800})
  box.scroll_into_view_if_needed()
  assert box.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  assert box.locator('button').bounding_box()['y']==field.bounding_box()['y']
  if w in [390,1440]:box.screenshot(path=str(out/f'isbn-{w}.png'))
 print('PASS input validation, timeout, miss, fill, local reuse, 6 widths')
 b.close()
