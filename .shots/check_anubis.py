import pathlib, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)))
    pg.goto(URL);pg.wait_for_timeout(1500)
    for _ in range(3):pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    pg.evaluate("__arcade.start('anubis')");pg.wait_for_timeout(3500)
    pg.evaluate("(()=>{const g=__game,f=g.p1,o=g.p2;f.facing=1;o.x=f.x+420;f.state='idle';f.meter=300;o.hp=o.hp;window.__hp0=o.hp;f.startMove('super',g)})()")
    for i in range(16):
        pg.wait_for_timeout(110)
        info=pg.evaluate("(()=>{const g=__game,f=g.p1,o=g.p2;return JSON.stringify({st:f.state,mv:f.moveName,mf:f.mf,pr:g.projectiles.map(p=>[p.def.look,Math.round(p.x),+p.vx.toFixed(1),p.age]),o:[Math.round(o.x),o.state,window.__hp0-o.hp]})})()")
        print(i,info)
        if i in (4,7,9,11,13):pg.screenshot(path=str(OUT/f'an_{i}.png'))
    print('errors',errs[:5]);b.close()
