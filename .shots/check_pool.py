# Prüft den Frame-Pool: zwei Test-Sheets hochladen, im Moves-Reiter ein Frame eines anderen Sheets in „Schlag“ übernehmen. python3 .shots/check_pool.py
import pathlib,tempfile
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;URL=(ROOT/'dist'/'hitisop.html').as_uri();OUT=ROOT/'.shots';TMP=pathlib.Path(tempfile.mkdtemp())
COL=[(210,40,40),(40,70,220),(230,200,30),(170,40,200),(240,120,20),(240,80,160)]
def sheet(path,arms,cols=3,rows=2,cw=420,ch=520):
    im=Image.new('RGB',(cols*cw,rows*ch),(0,255,0));d=ImageDraw.Draw(im)
    for i,arm in enumerate(arms):
        x0=(i%cols)*cw;y0=(i//cols)*ch;cx=x0+cw//2;base=y0+ch-50;c=COL[i%6]
        d.rectangle([cx-55,base-300,cx+55,base],fill=c);d.ellipse([cx-40,base-370,cx+40,base-290],fill=c)
        if arm:d.rectangle([cx+55,base-250,cx+55+arm,base-210],fill=c)
    im.save(path)
sheet(TMP/'idle_1.png',[0]*6);sheet(TMP/'punch.png',[0,40,80,120,160,200])
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':900}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1500);pg.keyboard.press('Enter');pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('btn-studio').click()");pg.wait_for_timeout(1200)
    pg.set_input_files('#st-files',[str(TMP/'idle_1.png'),str(TMP/'punch.png')]);pg.wait_for_timeout(4000)
    print('Status nach Import:',pg.evaluate("document.getElementById('st-status').textContent"))
    for _ in range(3):pg.keyboard.press('Tab');pg.wait_for_timeout(250)
    pg.wait_for_timeout(2500)
    def key(k,n=1,w=150):
        for _ in range(n):pg.keyboard.press(k);pg.wait_for_timeout(w)
    key('ArrowDown',17)  # bis zur Pool-Leiste (Gruppe, Move, Leiste, 11 Werkzeuge, Pool-Sheet, Modus, Leiste)
    pg.wait_for_timeout(1500)
    print('Pool-Frames:',pg.evaluate("document.querySelectorAll('#mv-galbody .mv-gth').length"),'Gruppen:',pg.evaluate("[...document.querySelectorAll('#mv-galbody .mv-gg .st-h')].map(x=>x.textContent)"))
    pg.screenshot(path=str(OUT/'pool1.png'))
    key('Enter');pg.wait_for_timeout(2500)
    print('Status:',pg.evaluate("document.getElementById('st-status').textContent"))
    print('Chip:',pg.evaluate("document.querySelector('#st-pane-moves .mv-chip.on').className"),'Frames:',pg.evaluate("document.querySelectorAll('#mv-strip .mv-th').length"))
    print('errors:',errs[:6]);b.close()
