from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':850})
 p.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
 p.route('**/search?format=jsonv2*',lambda r:r.fulfill(json=[dict(display_name='Registon',lat='39.65',lon='66.975')]))
 p.route('**/reverse?*',lambda r:r.fulfill(json=dict(address=dict(city='Samarqand'))))
 print(p.goto(sys.argv[1]+'/add-book',wait_until='domcontentloaded').status,flush=True)
 q=p.get_by_label('Xaritadan qidirish',exact=True)
 q.wait_for(timeout=18000)
 assert p.locator('#book-region option').count()==15
 assert not p.get_by_text('Tezkor tumanlar:').count()
 p.wait_for_timeout(2200)
 p.locator('#book-region').select_option('Samarqand viloyati')
 p.wait_for_timeout(1500)
 assert p.locator("#book-region").input_value()=="Samarqand viloyati"
 p.locator('#kitto-map-canvas img[src*="/12/2810/"]').first.wait_for(state='attached',timeout=12000)
 for w in [320,390,768,1440]:
  p.set_viewport_size({'width':w,'height':850})
  p.evaluate('dark=>document.documentElement.classList.toggle("dark",dark)',w==1440)
  p.wait_for_timeout(400)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert q.evaluate("e=>parseFloat(getComputedStyle(e).paddingLeft)>=34")
  assert abs(q.bounding_box()['y']-p.locator('#map-locate-gps-btn').bounding_box()['y'])<3
  if len(sys.argv)>2 and w in [390,1440]:p.get_by_text('Uchrashuv joyi',exact=True).locator('../..').screenshot(path=sys.argv[2]+'/joy-'+str(w)+'.png')
 q.fill('Registon')
 p.get_by_role('button',name='Registon',exact=True).wait_for(timeout=5000)
 q.press('Enter')
 assert not q.input_value()
 print('PASS location, search, layout')
 b.close()
