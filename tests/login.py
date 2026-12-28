"""UI check with isolated Telegram and login adapters."""
from playwright.sync_api import sync_playwright, expect
import sys
base=sys.argv[1]
if base.isdigit():base='http://localhost:'+base
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for mini,width in [(False,320),(False,1280),(True,390)]:
  page=b.new_page(viewport={'width':width,'height':800})
  page.route('https://telegram.org/**',lambda r:r.abort())
  page.route('https://t.me/**',lambda r:r.abort())
  page.route('**/api/auth/send-telegram-code?mode=browser',lambda r:r.fulfill(json={'link':'https://t.me/kittouzbot?start=web_test','challenge':'test'}))
  page.route('**/api/auth/browser-login',lambda r:r.fulfill(status=403,json={'error':'Kirish rad etildi.'}))
  if mini:
   page.add_init_script("""window.Telegram={WebApp:{initData:'mock',ready(){},requestContact(cb){cb(false)}}}""")
   page.route('**/api/auth/mini-app',lambda r:r.fulfill(status=202,json={'contactRequired':True}))
  page.goto(base+'/login',wait_until='domcontentloaded')
  action=page.get_by_text('Davom etish',exact=True)
  expect(action).to_be_visible(timeout=15000)
  assert not page.locator('#telegram-code').count()
  expect(page.get_by_text('Botdagi belgilar',exact=False)).to_have_count(0)
  if not mini:
   page.locator('a[href*="t.me/kittouzbot"]').evaluate("e=>e.addEventListener('click',ev=>ev.preventDefault())")
  action.click()
  expect(page.locator('[role=alert]:not(#__next-route-announcer__)')).to_contain_text('Raqam ulashilmadi' if mini else 'Kirish rad etildi.',timeout=12000)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.close()
  print('PASS',mini,width)
 b.close()
