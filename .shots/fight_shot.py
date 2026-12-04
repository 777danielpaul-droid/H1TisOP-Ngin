import pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri();OUT=ROOT/'.shots'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1200)
    pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    pg.mouse.move(120,300);pg.wait_for_timeout(300);pg.mouse.move(140,320);pg.wait_for_timeout(800)
    pg.locator('#start .modes button').first.click();pg.wait_for_timeout(2500)
    pg.keyboard.press('Enter');pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT/'fight_a.jpg'),type='jpeg',quality=75)
    pg.wait_for_timeout(6500)
    pg.screenshot(path=str(OUT/'fight_b.jpg'),type='jpeg',quality=75)
    print('errors:',errs);b.close()
