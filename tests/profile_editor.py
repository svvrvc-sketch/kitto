"""Use the local offline build. Tests only a synthetic reader."""
import sys
from playwright.sync_api import sync_playwright,expect
base='http://localhost:'+str(int(sys.argv[1]))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':360,'height':850})
 p.set_default_timeout(35000)
 p.route('https://**/*',lambda r:r.abort())
 p.route("http://127.0.0.1:5557/**",lambda r:r.fulfill(json={"id":"local-ui"} if r.request.method=="PATCH" else None,body=None if r.request.method=="PATCH" else "null",headers={"Access-Control-Allow-Origin":"*"}))
 p.add_init_script("""localStorage.kitto_geo_prompt_dismissed='true';localStorage.kitto_theme='dark';
 if(!localStorage.kitto_user)localStorage.kitto_user=JSON.stringify({id:'local-ui',name:'Kitobxon',contact:'+998900000000',telegramUsername:'kitobxon_test',provider:'telegram',city:'O‘zbekiston',favoriteGenres:['Fantastika']})""")
 p.goto(base+'/cabinet')
 expect(p.locator('.account-tabs')).to_have_count(0)
 expect(p.locator('.reader-totals')).to_contain_text('Faol kitoblar')
 expect(p.get_by_role('button',name='Profilni ulashish')).to_be_visible()
 p.locator('.reader-totals > button').click()
 expect(p.get_by_role('dialog',name='Baholar va sharhlar')).to_be_visible()
 p.keyboard.press('Escape')
 p.locator('.cabinet-bar button[title="Menyu"]').click()
 p.locator('.drawer a[href="/cabinet?tab=profile"]').click()
 form=p.get_by_role('form',name='Profilni tahrirlash')
 expect(form.locator('.contact-fields input')).to_have_count(0)
 expect(form.locator('select')).to_have_value('O‘zbekiston')
 form.get_by_label('Ism va familiya').fill('Sinov')
 form.get_by_text('Bekor qilish').click()
 expect(form.get_by_label('Ism va familiya')).to_have_value('Kitobxon')
 form.get_by_label('Yosh').fill('26')
 form.locator('select').select_option(label='Toshkent shahri')
 form.locator('textarea').fill('Tarixiy romanlarni yaxshi ko‘raman.')
 form.locator('summary').click()
 form.get_by_text('Psixologiya',exact=True).click()
 form.locator('summary').click()
 for w in (320,360,390,768,1024,1440):
  p.set_viewport_size({'width':w,'height':930})
  p.wait_for_timeout(300)
  assert form.evaluate('e=>e.scrollWidth<=e.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth'),w
  if w in (360,1440):
   p.locator('.identity').first.screenshot(path=f'/workspace/profile-edit-{w}.png')
 form.get_by_text('Saqlash',exact=True).click()
 expect(form.get_by_text('Saqlash',exact=True)).to_be_enabled()
 u=p.evaluate('JSON.parse(localStorage.kitto_user)')
 assert u['age']==26 and 'Psixologiya' in u['favoriteGenres'] and u['telegramUsername']=='kitobxon_test' and u['contact']=='+998900000000'
 p.goto(base+'/cabinet?tab=profile')
 expect(form.locator('textarea')).to_have_value(u['bio'])
 expect(form).to_have_count(1)
 print('PASS layout, locked contacts, cancel, save, settings')
 b.close()
