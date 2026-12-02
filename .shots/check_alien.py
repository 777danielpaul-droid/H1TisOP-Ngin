import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
tag=sys.argv[1]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(1500)
    for _ in range(3):pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    for cid in ('cyberdemon','alien'):
        pg.evaluate(f"__arcade.start('{cid}')");pg.wait_for_timeout(3000)
        who=pg.evaluate("__game.p1.char&&__game.p1.char.id")
        if who==cid:break
    print('p1',who)
    pg.evaluate("(()=>{const g=__game,f=g.p1,o=g.p2;f.facing=1;o.x=f.x+470;f.state='idle';f.meter=300;f.startMove('super',g)})()")
    want=[6,14,24,30,40,52];k=0
    for i in range(600):
        pg.wait_for_timeout(8)
        mf=pg.evaluate("(()=>{const f=__game.p1;return f.state==='attack'?f.mf:-1})()")
        if k<len(want) and mf>=want[k]:
            pg.screenshot(path=str(OUT/f'rv_{tag}_{k}.png'));k+=1
        if k>=len(want):break
    print('shots',k,'errors',errs[:3]);b.close()
