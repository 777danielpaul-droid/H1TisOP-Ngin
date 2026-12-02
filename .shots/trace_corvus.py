import pathlib, json, sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/sys.argv[1]).as_uri() if len(sys.argv)>1 else (ROOT/'index.html').as_uri()
JS_HOOK="""
window.__drawn=[];
const _d=CanvasRenderingContext2D.prototype.drawImage;
CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
  if(a.length>=8&&window.__rec){const S=window.__SPRITES__&&window.__SPRITES__.rabe;
    if(S&&S.meta){for(const [n,f] of Object.entries(S.meta.frames)){if(f.x===a[0]&&f.y===a[1]&&f.w===a[2]&&f.h===a[3]){window.__drawn.push(n);break}}}}
  return _d.call(this,img,...a)};
"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.add_init_script(JS_HOOK)
    pg.goto(URL);pg.wait_for_timeout(1500)
    for _ in range(3):pg.keyboard.press('Enter');pg.wait_for_timeout(500)
    pg.evaluate("__arcade.start('rabe')");pg.wait_for_timeout(3500)
    print('url',URL)
    print('atlas src:',pg.evaluate("(()=>{const S=window.__SPRITES__.rabe;return [typeof S.atlas==='string'?S.atlas.slice(0,60):typeof S.atlas, S.img&&S.img.src?S.img.src.slice(0,80):null, Object.keys(S.meta.frames).length, S.meta.atlas]})()"))
    def rec(label,js,ms):
        pg.evaluate("window.__drawn=[];window.__rec=false")
        pg.evaluate(js);pg.evaluate("window.__rec=true");pg.wait_for_timeout(ms);pg.evaluate("window.__rec=false")
        seq=pg.evaluate("window.__drawn");u=[]
        for n in seq:
            if not u or u[-1]!=n:u.append(n)
        print(label,'->',u[:40])
    rec('HYPER','(()=>{const g=__game,f=g.p1,o=g.p2;f.facing=1;o.x=f.x+420;f.state="idle";f.meter=300;f.startMove("super",g)})()',1900)
    rec('SPECIAL','(()=>{const g=__game,f=g.p1;f.state="idle";f.startMove("fireball",g)})()',800)
    rec('KNOCKDOWN','(()=>{const g=__game,f=g.p1;f.state="knockdown";f.sf=0;f.vx=0;f.grounded=true})()',1200)
    rec('WAKEUP','(()=>{const g=__game,f=g.p1;f.state="wakeup";f.sf=0})()',900)
    rec('KO','(()=>{const g=__game,f=g.p1;f.state="ko";f.sf=0;f.grounded=true;f.hp=0})()',900)
    print('errors',errs[:3]);b.close()
