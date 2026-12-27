"""Two simulated Telegram launches sharing one WebView. Only use a local test server."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':375,'height':812})
    page.route('https://**/*',lambda r:r.abort())
    page.route('http://127.0.0.1:5557/**',lambda r:r.fulfill(json=[],headers={'Access-Control-Allow-Origin':'*'}))
    def verify(route):
        import json
        from urllib.parse import parse_qs
        data=route.request.post_data_json
        assert data['verifyOnly']
        route.fulfill(json={'id':json.loads(parse_qs(data['initData'])['user'][0])['id']})
    page.route('**/api/auth/mini-app',verify)
    page.add_init_script("""
      const launch = new URL(location).searchParams.get('test');
      const session = id => JSON.stringify({
        access_token:'test',refresh_token:'test',expires_at:Math.floor(Date.now()/1000)+3600,
        user:{last_sign_in_at:new Date(Date.now()-(launch.endsWith('expired')?16:14)*86400000).toISOString(),id:'reader-'+id,user_metadata:{full_name:'Reader'+id},
              app_metadata:{kitto_telegram:String(id),kitto_phone:'+998900000000'}}});
      localStorage.kitto_user=JSON.stringify({id:'reader-1',name:'Reader1'});
      localStorage.kitto_geo_prompt_dismissed='true';
      if(launch==='guest'){localStorage.removeItem('sb-127-auth-token');}
      else if(launch.startsWith('web')){localStorage.setItem('sb-127-auth-token',session(3));}
      else {
        localStorage.setItem('sb-127-auth-token',session(1));
        const id=['first','reopen'].includes(launch)?1:2;
        const tag=(launch==='reopen'?'c':id===1?'a':'b').repeat(64);
        const initData=new URLSearchParams({user:JSON.stringify({id}),hash:tag}).toString();
        window.Telegram={WebApp:{initData,ready(){},expand(){}}};
        if(!['fresh','reopen'].includes(launch))localStorage.setItem('kitto-mini-'+id,session(launch==='wrong'?1:id));
      }
      window.exposed=false;
      new MutationObserver(()=>{
        if(!['first','reopen'].includes(launch) && document.body?.innerText.includes('Reader1'))window.exposed=true;
      }).observe(document,{childList:true,subtree:true});
    """)
    for case,name in [('first','Reader1'),('reopen','Reader1'),('fresh',None),('wrong',None),('second','Reader2'),('expired',None),('web','Reader3'),('web-expired',None),('guest',None)]:
        page.goto('http://localhost:'+sys.argv[1]+'/cabinet?test='+case, wait_until='domcontentloaded')
        if name:
            expect(page.locator('main.dashboard .identity')).to_contain_text(name,timeout=45000)
        else:
            expect(page.get_by_role('button',name='Kirish',exact=True).last).to_be_visible()
        page.wait_for_timeout(900)
        assert not page.evaluate('window.exposed'),case
        print('PASS',case)
    browser.close()
