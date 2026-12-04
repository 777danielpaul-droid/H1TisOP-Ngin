import sys, pathlib
from playwright.sync_api import sync_playwright
# Logo-Ausschnitte (2x): Startseite und Auswahlmenü -> .shots/logo_<name>_start.jpg / _select.jpg    Aufruf: python3 tests/_shot_logo.py vorher
ROOT=pathlib.Path(__file__).resolve().parent.parent
URL=(ROOT/'dist'/'hitisop.html').as_uri()
OUT=ROOT/'.shots'
name=sys.argv[1] if len(sys.argv)>1 else 'test'
CL={'x':430,'y':30,'width':420,'height':110}
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    pg=b.new_context(viewport={'width':1280,'height':720},device_scale_factor=2).new_page()
    pg.goto(URL);pg.wait_for_timeout(1500)
    pg.keyboard.press('Enter');pg.wait_for_timeout(1200)
    pg.mouse.move(120,300);pg.wait_for_timeout(300);pg.mouse.move(140,320);pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT/f'logo_{name}_start.jpg'),type='jpeg',quality=85,clip=CL)
    pg.locator('#start .modes button').first.click();pg.wait_for_timeout(3000)
    pg.screenshot(path=str(OUT/f'logo_{name}_select.jpg'),type='jpeg',quality=85,clip=CL)
    b.close()
