import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append('PAGEERR '+str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1500);pg.keyboard.press('Enter');pg.wait_for_timeout(800)
    print('globals',pg.evaluate("[typeof __arcade,typeof __game]"))
    def shoot(name,who,move,frames):
        pg.evaluate(f"__arcade.start('{who}')");pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{const g=__game;g.phase='fight';g.p1.meter=300})()")
        pg.wait_for_timeout(2500)
        m=pg.evaluate(f"(()=>{{const g=__game,f=g.p1;f.facing=1;g.p2.x=f.x+170;f.state='idle';f.startMove('{move}',g);return JSON.stringify({{unbl:f.move&&f.move.unblockable,fx:f.move&&f.move.fx,name:f.moveName}})}})()")
        print(name,m)
        for i,fr in enumerate(frames):
            pg.wait_for_timeout(fr)
            pg.screenshot(path=str(OUT/f'{name}_{i}.png'))
    shoot('ursus','bear','fireball',[250,120,120,200])
    shoot('leon_ball','leon','fireball',[350,200,200])
    shoot('leon_super','leon','super',[500,300,300])
    print('errors',errs[:5])
    b.close()
