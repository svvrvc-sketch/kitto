"""Two simulated Telegram launches sharing one WebView. Only use a local test server."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':375,'height':812})
    page.route('https://**/*',lambda r:r.abort())
    page.route('http://127.0.0.1:5557/**',lambda r:r.fulfill(json=[],headers={'Access-Control-Allow-Origin':'*'}))
    page.add_init_script("""
      const launch = new URL(location).searchParams.get('test');
      const session = id => JSON.stringify({
        access_token:'test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,
        user:{id:'reader-'+id,user_metadata:{full_name:'Reader'+id},
              app_metadata:{kitto_telegram:String(id),kitto_phone:'+998900000000'}}});
      localStorage.kitto_user=JSON.stringify({id:'reader-1',name:'Reader1'});
      localStorage.kitto_geo_prompt_dismissed='true';
      if(launch==='guest'){localStorage.removeItem('sb-127-auth-token');}
      else {
        localStorage.setItem('sb-127-auth-token',session(1));
        const id=launch==='first'?1:2;
        const tag=(id===1?'a':'b').repeat(64);
        const initData=new URLSearchParams({user:JSON.stringify({id}),hash:tag}).toString();
        window.Telegram={WebApp:{initData,ready(){},expand(){}}};
        if(launch!=='fresh')sessionStorage.setItem('kitto-tg-'+tag,session(launch==='wrong'?1:id));
      }
      window.exposed=false;
      new MutationObserver(()=>{
        if(launch!=='first' && document.body?.innerText.includes('Reader1'))window.exposed=true;
      }).observe(document,{childList:true,subtree:true});
    """)
    for case,name in [('first','Reader1'),('fresh',None),('wrong',None),('second','Reader2'),('guest',None)]:
        page.goto('http://localhost:'+sys.argv[1]+'/cabinet?test='+case, wait_until='domcontentloaded')
        if name:
            expect(page.locator('main.dashboard .identity')).to_contain_text(name,timeout=12000)
        else:
            expect(page.get_by_role('button',name='Kirish',exact=True).last).to_be_visible()
        page.wait_for_timeout(900)
        assert not page.evaluate('window.exposed'),case
        print('PASS',case)
    browser.close()
