"""Read-only browser checks against a local production build."""
from playwright.sync_api import sync_playwright
import sys
url='http://localhost:'+str(int(sys.argv[1]))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    t=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    t.route("https://telegram.org/**", lambda route: route.abort())
    t.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
    for method in ['GET','POST']:
        response=t.request.fetch(url+'/api/telegram-chat-notify',method=method)
        assert response.status==401,(method,response.status)
    assert t.request.post(url+'/api/telegram-webhook',data={}).status==403
    print('unauthenticated requests denied',flush=True)
    t.goto(url+'/catalog',wait_until='domcontentloaded')
    t.wait_for_function("document.querySelector('link[rel=manifest]') && navigator.serviceWorker.getRegistration().then(x=>!!x)")
    t.evaluate("navigator.serviceWorker.ready.then(()=>true)")
    assert t.request.get(url+'/manifest.webmanifest').json()['display']=='standalone'
    t.reload(wait_until='domcontentloaded')
    t.wait_for_function("!!navigator.serviceWorker.controller")
    t.context.set_offline(True)
    t.goto(url+'/faq',wait_until='domcontentloaded')
    assert 'Internetga ulanib' in t.locator('body').inner_text()
    print('PWA offline response PASS')
    b.close()
