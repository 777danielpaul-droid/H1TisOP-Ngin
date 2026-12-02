import pathlib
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
    print('arcade.state before',pg.evaluate("__arcade.state"), 'p1',pg.evaluate("__game.p1.char&&__game.p1.char.id"))
    pg.evaluate("__arcade.start('anubis')");pg.wait_for_timeout(3000)
    print('after start: state',pg.evaluate("__arcade.state"),'p1',pg.evaluate("__game.p1.char&&__game.p1.char.id"),'phase',pg.evaluate("__game.phase"),'p2',pg.evaluate("__game.p2.char&&__game.p2.char.id"))
    pg.screenshot(path=str(OUT/'ursus_a.png'))
    pg.evaluate("(()=>{const g=__game,f=g.p1;f.facing=1;g.p2.x=f.x+360;f.state='idle';f.startMove('super',g)})()")
    for i,w in enumerate([150,200,250,300,300,300]):
        pg.wait_for_timeout(w);pg.screenshot(path=str(OUT/f'ursus_b{i}.png'))
    print('errors',errs[:5])
    b.close()
