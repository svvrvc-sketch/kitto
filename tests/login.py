"""Offline UI check. Stubs only the local login endpoints, never Telegram."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
dest=Path(sys.argv[2])
dest.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,path in [(360,'/'),(1280,'/login'),(390,'/messages'),(375,'/cabinet')]:
  page=b.new_page(viewport={'width':w,'height':800})
  page.set_default_timeout(10000)
  page.route('**/api/auth/send-telegram-code',lambda r:r.fulfill(json={'link':'https://t.me/kittouzbot?start=login_test'}))
  page.route('**/api/auth/verify-telegram-code',lambda r:r.fulfill(status=400,json={'error':'Kod noto‘g‘ri yoki eskirgan.'}))
  page.goto('http://localhost:'+str(int(sys.argv[1]))+path,wait_until='domcontentloaded')
  if path=='/': page.locator('#header-login-btn').click()
  if path in ['/cabinet','/messages']: page.get_by_role('button',name='Kirish',exact=True).last.click()
  field=page.locator('#telegram-code')
  field.wait_for()
  page.wait_for_timeout(400)
  assert 'google' not in page.locator('body').inner_text().lower()
  assert not page.locator('input[type=tel]').count()
  assert page.locator('a[href*="t.me/kittouzbot"]').is_visible()
  page.screenshot(path=str(dest/f'login-{w}.png'))
  field.fill('123 456')
  assert field.input_value()=='123456'
  with page.expect_request('**/api/auth/verify-telegram-code') as sent:
   field.press('Enter')
  assert list(sent.value.post_data_json)==['code']
  page.get_by_text('Kod noto‘g‘ri yoki eskirgan.').wait_for()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  page.close()
  print('PASS',path,w)
 b.close()
