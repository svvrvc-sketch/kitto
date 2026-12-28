"""Verify banner motion, wrapping and touch on a local build or public homepage."""
import sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(viewport={'width': 1280, 'height': 820}, has_touch=True)
    p.add_init_script("localStorage.kitto_geo_prompt_dismissed='true'")
    p.goto(sys.argv[1], wait_until='load')
    window = p.locator('.banner-window')
    window.wait_for()
    active = p.locator('.banner-slide[aria-hidden=false]')
    p.wait_for_timeout(500)
    def change(button, target, direction):
        button.click()
        expect(active.locator('a')).to_have_attribute('href',target)
        p.wait_for_timeout(155)
        delta = active.bounding_box()['x'] - window.bounding_box()['x']
        assert 0 < delta*direction < window.bounding_box()['width'], delta
        p.wait_for_timeout(625)
        assert abs(active.bounding_box()['x'] - window.bounding_box()['x']) < 1
    change(p.get_by_label('Keyingi banner'),'/catalog/permanent',1)
    change(p.get_by_label('Oldingi banner'),'/catalog',-1)
    change(p.get_by_label('Oldingi banner'),'https://t.me/kitto_support',-1)
    change(p.locator('.market-dots button').first,'/catalog',1)
    p.set_viewport_size({'width':390,'height':844})
    p.wait_for_timeout(200)
    def touch(event, x, y=90):
        window.evaluate("""(el, [type,clientX,clientY])=>{
          const t=new Touch({identifier:1,target:el,clientX,clientY});
          el.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:type==='touchend'?[]:[t],changedTouches:[t]}))
        }""",[event,x,y])
    touch('touchstart',270)
    touch('touchmove',190)
    assert abs(active.bounding_box()['x']-window.bounding_box()['x']+80)<1
    assert window.evaluate('e=>Math.abs(e.children[0].getBoundingClientRect().right-e.children[1].getBoundingClientRect().left)<1')
    touch('touchend',160)
    expect(active.locator('a')).to_have_attribute('href','/catalog/permanent')
    p.wait_for_timeout(780)
    touch('touchstart',180)
    touch('touchend',175,250)
    expect(active.locator('a')).to_have_attribute('href','/catalog/permanent')
    p.emulate_media(reduced_motion='reduce')
    for w in (320,360,390,768,960,1440,1920):
        p.set_viewport_size({'width':w,'height':820})
        assert window.evaluate('e=>Math.abs(e.clientWidth-e.parentElement.clientWidth)<=1 && Math.abs(e.clientHeight-e.parentElement.clientHeight)<=1'), w
        for dot in p.locator('.market-dots button').all():
            dot.click()
            assert active.evaluate("e=>getComputedStyle(e).transitionDuration==='0s' && e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1"), w
            assert abs(active.bounding_box()['x']-window.bounding_box()['x'])<1
    print('PASS slide, wrap, dots, touch drag, vertical gesture, reduced motion and 7 widths')
    b.close()
