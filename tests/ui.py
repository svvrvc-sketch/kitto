"""Local-only UI regression. python tests/ui.py 3101 /tmp/screens"""
import json,sys,pathlib
from playwright.sync_api import sync_playwright
base = 'http://localhost:'+str(int(sys.argv[1]))
out = pathlib.Path(sys.argv[2])
out.mkdir(exist_ok=True,parents=True)
paths = sorted(str(p.parent.relative_to('src/app')).replace('[id]','unavailable') for p in pathlib.Path('src/app').rglob('page.tsx'))
checks=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for n,path in enumerate(paths+['messages','cabinet','add-book']):
  signed=n>=len(paths)
  prefix=('local-' if signed else '')+path.replace('/','_').replace('.','home')
  t=b.new_page()
  events=[]
  t.on('pageerror',lambda e: events.append('JS '+str(e)[:135]))
  t.on('console',lambda m:events.append(m.type+' '+m.text[:115]) if m.type in ['warning','error'] else None)
  t.on('response',lambda r:events.append(str(r.status)+' '+r.url.split('?')[0][:100]) if r.status>=400 else None)
  t.on('requestfailed',lambda r:events.append(str(r.failure)+' '+r.url.split('?')[0][:100]))
  t.add_init_script("localStorage.setItem('kitto_geo_prompt_dismissed','true');localStorage.setItem('kitto_theme','"+('dark' if signed else 'light')+"')")
  if signed:
   t.add_init_script("""localStorage.setItem('kitto_user', JSON.stringify({id:'local-audit',name:'Test Kitobxon',contact:'+998900000000',provider:'guest',wishlistBooks:[],trustScore:5}))""")
  t.set_viewport_size({'width':375,'height':850})
  try:
   t.goto(base+'/'+path,wait_until='domcontentloaded',timeout=35000)
   t.wait_for_timeout(800)
   for w in [360,390,768,1024,1280,1440,1920,2560]:
    t.set_viewport_size({'width':w,'height':850 if w<600 else 1000})
    t.wait_for_timeout(140)
    measures=t.evaluate("""() => {
      const nodes=[...document.querySelectorAll('a,button,input,select,textarea,[role=button]')];
      const visible=nodes.filter(el=>el.getClientRects().length && getComputedStyle(el).visibility!=='hidden');
      const outside=visible.filter(el=>{
        const b=el.getBoundingClientRect();
        return b.left < -1 || b.right > innerWidth+1;
      });
      return {width:innerWidth, overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
        controls:visible.length, outside:outside.map(el=>[el.tagName,el.id,el.innerText.slice(0,22)])};
    }""")
    checks.append(dict(page=prefix,**measures))
    delta=measures['overflow']
    if delta>0: events.append('overflow '+str((w,delta)))
    t.screenshot(animations='disabled',path=str(out/(prefix+'-'+str(w)+'.png')),timeout=10000)
  except Exception as exc: events.append('FAILED '+str(exc)[:80])
  print(prefix,t.url.split('?')[0],json.dumps(sorted(set(events))),flush=True)
  t.close()
 b.close()
(out/'metrics.json').write_text(json.dumps(checks,indent=2,ensure_ascii=False))
assert len(checks)==(len(paths)+3)*8
assert not any(c['overflow']>0 for c in checks)
