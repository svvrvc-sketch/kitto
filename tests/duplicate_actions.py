"""Run against a local offline build with python tests/duplicate_actions.py PORT OUT."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
base='http://localhost:'+str(int(sys.argv[1]))
out=Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1280,'height':860})
 t.set_default_timeout(10000)
 def go(path):
  t.goto(base+path,wait_until='domcontentloaded')
  t.wait_for_timeout(850)
 def check(selector):
  n=t.locator(selector+':visible').count()
  assert n==1,(selector,n,t.url)
 go('/')
 check('#header-login-btn')
 assert t.get_by_role('button',name='Kirish',exact=True).count()==1
 t.evaluate("""localStorage.setItem('kitto_user',JSON.stringify({id:'local-ui',name:'Test',contact:'+998900000000',provider:'guest',wishlistBooks:[],trustScore:5}))""")
 for path in ['/messages','/cabinet','/']:
  go(path)
  for w in [360,768,1280]:
   t.set_viewport_size({'width':w,'height':840})
   t.wait_for_timeout(250)
   assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if path=='/messages':
    check('button[aria-label="Yangi suhbat"]')
    check('a[href="/catalog"]')
    assert not t.get_by_role('button',name='Yangi suhbat boshlash').count()
   if path=='/cabinet':
    check('a[href="/add-book"]')
    if w>=1024:
     check('button[title="Chiqish"]')
     check('a[href="/messages"]')
     check('a[href="/wishlist"]')
     assert not t.locator('aside a[href="/cabinet?tab=my_books"]:visible').count()
   if path=='/':
    check('a[href="/messages"]')
    t.locator('#user-profile-menu-btn').click()
    check('#kit-profile-links a[href="/cabinet"]')
    assert not t.locator('#kit-profile-links a[href="/cabinet?tab=my_books"]').count()
    t.keyboard.press('Escape')
   t.screenshot(path=str(out/f'{path[1:] or "home"}-{w}.png'))
   print('PASS',path,w,flush=True)
 b.close()
