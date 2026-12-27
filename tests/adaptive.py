"""Local UI regression using a stubbed Supabase project and simulated Mini App launches."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright,expect
base='http://localhost:'+str(int(sys.argv[1]))
messages=[dict(id='other',text='Salom',senderId='peer',isRead=True),dict(id='mine',text='Assalomu alaykum',senderId='me',isRead=True)]
thread=dict(id='demo',owner_id='me',initiator_id='peer',book_id='ufq',book_title='Ufq',initiator_name='Ismi uzun kitobxon',owner_name='Kitobxon',messages=messages)
def api(r):
 t=urlsplit(r.request.url).path.split('/')[-1]
 data=[]
 if t=='chats':data=[thread]
 if t=='profiles': data=[dict(id='me',name='IsmFamiliya'*4,contact='+998900000000')]
 if t=='bookshops':data=[dict(owner_id='peer',name='Ziyo Kitoblari',published=True,city='Toshkent',format='Onlayn',genres=[],delivery=['Olib ketish'])]
 if t=='kitto_shop_counts':data=[dict(shop_id='peer',total=15)]
 if t=='kitto_change_message':
  req=r.request.post_data_json
  assert req['p_id']=='mine'
  if req['p_text'] is None:messages.pop()
  else:messages[-1].update(text=req['p_text'],editedAt='2026-12-28T10:00:00Z')
  data=messages
 r.fulfill(json=data,headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for platform,w,h in [('ios',375,812),('android',320,680),('desktop',1366,820)]:
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<600,is_mobile=w<600,color_scheme='dark' if platform!='ios' else 'light')
  p.set_default_timeout(12000)
  p.route('https://**/*',lambda r:r.abort())
  p.route('http://127.0.0.1:5557/**',api)
  p.add_init_script("""const platform='PLATFORM',tag='c'.repeat(64);
    const mobile=platform!=='desktop';
    if(mobile)window.Telegram={WebApp:{platform,initData:new URLSearchParams({hash:tag,user:JSON.stringify({id:77})}).toString(),ready(){},expand(){}}};
    if(mobile)document.addEventListener('DOMContentLoaded',()=>{
      document.documentElement.style.setProperty('--tg-safe-area-inset-top','28px');
      document.documentElement.style.setProperty('--tg-content-safe-area-inset-top','16px');
      document.documentElement.style.setProperty('--tg-safe-area-inset-bottom','22px');
    });
    localStorage.kitto_geo_prompt_dismissed='true';
    (mobile?sessionStorage:localStorage).setItem(mobile?'kitto-tg-'+tag:'sb-127-auth-token',JSON.stringify({access_token:'test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'me',app_metadata:{kitto_telegram:'77',kitto_phone:'+998900000000'}}}));
    localStorage.setItem('kitto:library:me',JSON.stringify({views:[{id:'one',title:'Ufq',author:'Said Ahmad'}],queries:[],goals:{},items:[]}));""".replace('PLATFORM',platform))
  def go(path):
   p.goto(base+path,wait_until='domcontentloaded')
   p.wait_for_timeout(600)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(platform,path)
  go('/')
  p.locator('#user-profile-menu-btn').click()
  menu=p.locator('#kit-profile-links')
  expect(menu).to_be_visible()
  assert menu.evaluate('e=>e.getBoundingClientRect().left>=0 && e.getBoundingClientRect().right<=innerWidth+1'),platform
  p.keyboard.press('Escape')
  p.screenshot(path='/tmp/home-'+platform+'.png',full_page=True)
  go('/shops')
  expect(p.get_by_text('15 ta kitob')).to_be_visible()
  go('/wishlist')
  expect(p.get_by_text("Oxirgi ko‘rilganlar",exact=False)).to_have_count(0)
  go('/cabinet')
  p.locator('button[aria-label="Tahrirlash"]').first.click()
  expect(p.locator('form[aria-label="Profilni tahrirlash"]')).to_be_visible()
  go('/messages?thread=demo')
  expect(p.locator('#chat-msg-mine')).to_be_visible()
  if w<600:
   p.locator('.chat-layout textarea').focus()
   p.set_viewport_size({'width':w,'height':420})
   p.wait_for_function("""visualViewport.scale===1 && scrollY===0 &&
    document.querySelector('.conversation-head').getBoundingClientRect().top>=0 &&
    document.querySelector('.chat-layout textarea').getBoundingClientRect().bottom<=visualViewport.height""")
   p.set_viewport_size({'width':w,'height':h})
  assert not p.locator('[title*="Uchrashuv"]').count()
  p.locator('#chat-msg-other button.message-more').click()
  expect(p.locator('.message-options')).not_to_contain_text('Tahrirlash')
  p.locator('#chat-msg-mine button.message-more').click()
  opts=p.locator('.message-options')
  assert opts.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  p.screenshot(path='/tmp/chat-'+platform+'.png')
  opts.get_by_text('Tahrirlash').click()
  p.locator('.chat-layout textarea').fill('Tuzatilgan')
  p.locator('button[title="Saqlash"]').click()
  expect(p.locator('#chat-msg-mine')).to_contain_text('Tahrirlangan')
  if platform=='desktop':
   p.once('dialog',lambda d:d.accept())
   p.locator('#chat-msg-mine button.message-more').click()
   opts.get_by_text('O‘chirish').click()
   expect(p.locator('#chat-msg-mine')).to_have_count(0)
  go('/user/peer')
  p.locator('.reader-more').click()
  p.wait_for_timeout(400)
  p.screenshot(path='/tmp/actions-'+platform+'.png')
  d=p.locator('dialog[open]')
  d.get_by_text('Shikoyat qilish',exact=True).click()
  d.get_by_text('Spam va reklama').click()
  d.get_by_text('Shikoyatni yuborish').click()
  expect(d).to_have_count(0)
  p.locator('.reader-more').click()
  d.get_by_text('Bloklash',exact=True).click()
  d.get_by_text('Bekor qilish').click()
  p.close()
  print('PASS',platform)
