import sys, pathlib
from playwright.sync_api import sync_playwright
# Screenshots der Startseite (Startmenü mit Demokampf) als Ausschnitt (2x): Ruhe, Hover auf "STORY", später (anderer Puls-Zeitpunkt), Ecken-Knöpfe
# -> .shots/start_<name>_*.jpg     Aufruf: python3 tests/_shot_start.py vorher
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
name=sys.argv[1] if len(sys.argv)>1 else 'test'
CL={'x':430,'y':150,'width':420,'height':440}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    pg=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=2).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1500)
    pg.keyboard.press('Enter');pg.wait_for_timeout(1200)
    pg.mouse.move(120,300);pg.wait_for_timeout(300);pg.mouse.move(140,320);pg.wait_for_timeout(900)
    pg.screenshot(path=str(OUT/f'start_{name}_a.jpg'),type='jpeg',quality=80,clip=CL)
    try:
        pg.locator('#start .modes button').nth(1).hover(timeout=4000)
    except Exception as e:
        print('hover:',str(e)[:80])
    pg.wait_for_timeout(700)
    pg.screenshot(path=str(OUT/f'start_{name}_hover.jpg'),type='jpeg',quality=80,clip=CL)
    pg.mouse.move(140,320);pg.wait_for_timeout(1300)
    pg.screenshot(path=str(OUT/f'start_{name}_b.jpg'),type='jpeg',quality=80,clip=CL)
    pg.screenshot(path=str(OUT/f'start_{name}_ecken.jpg'),type='jpeg',quality=70,clip={'x':900,'y':0,'width':380,'height':70})
    print('errors:',errs)
    b.close()
