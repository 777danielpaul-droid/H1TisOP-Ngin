import pathlib
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
cases=[('kd',0),('kd',1),('wakeup',0),('wakeup',.3),('wakeup',.6),('wakeup',1),('defeat',0),('defeat',1),('hyper',.05),('hyper',.25),('hyper',.45),('hyper',.65),('hit',.2),('block',0)]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(1500)
    for _ in range(3):pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    pg.evaluate("__arcade.start('rabe')");pg.wait_for_timeout(3500)
    pg.evaluate("(()=>{const g=__game,f=g.p1,o=g.p2;o.x=f.x+700;f.state='idle';g.hitstop=1e6})()")
    info=pg.evaluate("(()=>{const f=__game.p1;return JSON.stringify({id:f.char.id,sprites:f.char.sprites,x:f.x,y:f.y})})()");print(info)
    names=[]
    for i,(an,u) in enumerate(cases):
        nm=pg.evaluate(f"""(()=>{{const f=__game.p1;f.state='idle';f.anim='{an}';f.animU={u};f.facing=1;
          const C=window.__SPRITES__&&window.__SPRITES__.rabe;return 1}})()""")
        pg.wait_for_timeout(120)
        pg.screenshot(path=str(OUT/f'cv_{i}.png'))
    print('errors',errs[:3]);b.close()
ims=[Image.open(OUT/f'cv_{i}.png').convert('RGB').crop((60,230,560,700)).resize((300,282)) for i in range(len(cases))]
cols=5;W,H=ims[0].size;rows=(len(ims)+cols-1)//cols
s=Image.new('RGB',(W*cols,H*rows))
from PIL import ImageDraw
d=ImageDraw.Draw(s)
for i,im in enumerate(ims):
    s.paste(im,((i%cols)*W,(i//cols)*H));d.text(((i%cols)*W+6,(i//cols)*H+6),f'{cases[i][0]} {cases[i][1]}',fill=(255,255,0))
s.save(OUT/'corvus_poses.jpg',quality=80);print(s.size)
