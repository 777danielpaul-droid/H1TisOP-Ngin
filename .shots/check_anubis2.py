import pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page()
    pg.goto(URL);pg.wait_for_timeout(1500)
    for _ in range(3):pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    pg.evaluate("__arcade.start('anubis')");pg.wait_for_timeout(3500)
    pg.evaluate("(()=>{const g=__game,f=g.p1,o=g.p2;f.facing=1;o.x=f.x+420;f.state='idle';f.meter=300;window.__hp0=o.hp;f.startMove('super',g)})()")
    got={'orb':0,'hit':0,'hit2':0}
    for i in range(400):
        pg.wait_for_timeout(10)
        s=pg.evaluate("(()=>{const g=__game,o=g.p2,pr=g.projectiles[0];return [pr?pr.age:-1,pr?Math.round(pr.x-o.x):0,window.__hp0-o.hp]})()")
        if s[0]>=14 and not got['orb']:pg.screenshot(path=str(OUT/'ao_orb.png'));got['orb']=1
        if s[2]>0 and not got['hit']:pg.screenshot(path=str(OUT/'ao_hit.png'));got['hit']=1;n=0
        elif got['hit'] and not got['hit2']:
            n+=1
            if n>=2:pg.screenshot(path=str(OUT/'ao_hit2.png'));got['hit2']=1
        if all(got.values()):break
    print(got);b.close()
