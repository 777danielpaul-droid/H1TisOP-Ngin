# Prüft den Move-Editor im Canvas-Menü: Frame-Leiste, Auswahl per Taste/Maus, Galerie. Aufruf: python3 .shots/check_moves_canvas.py
import pathlib,sys
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;URL=(ROOT/'dist'/'hitisop.html').as_uri();OUT=ROOT/'.shots'
base=sys.argv[1] if len(sys.argv)>1 else 'tiger'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':900}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1500);pg.keyboard.press('Enter');pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('btn-studio').click()");pg.wait_for_timeout(1200)
    pg.evaluate("(id)=>{const s=document.getElementById('st-fig');s.value='base:'+id;s.dispatchEvent(new Event('change',{bubbles:true}))}",base);pg.wait_for_timeout(2500)
    for _ in range(3):pg.keyboard.press('Tab');pg.wait_for_timeout(300)
    pg.wait_for_timeout(2500)
    print('tab moves on:',pg.evaluate("document.getElementById('st-tab-moves').classList.contains('on')"))
    print('thumbs:',pg.evaluate("document.querySelectorAll('#mv-strip .mv-th').length"),'sel:',pg.evaluate("[...document.querySelectorAll('#mv-strip .mv-th')].findIndex(d=>d.classList.contains('sel'))"))
    pg.screenshot(path=str(OUT/'moves1.png'))
    # Zeile "Frame-Leiste" erreichen: Pfeil runter bis sie aktiv ist (Gruppe, Move, Leiste)
    for _ in range(3):pg.keyboard.press('ArrowDown');pg.wait_for_timeout(120)
    pg.keyboard.press('ArrowRight');pg.wait_for_timeout(500);pg.keyboard.press('ArrowRight');pg.wait_for_timeout(800)
    print('sel nach 2x →:',pg.evaluate("[...document.querySelectorAll('#mv-strip .mv-th')].findIndex(d=>d.classList.contains('sel'))"))
    pg.screenshot(path=str(OUT/'moves2.png'))
    for _ in range(11+3):pg.keyboard.press('ArrowDown');pg.wait_for_timeout(60)
    pg.wait_for_timeout(1500);pg.screenshot(path=str(OUT/'moves4.png'))
    for _ in range(12):pg.keyboard.press('ArrowDown');pg.wait_for_timeout(60)
    pg.wait_for_timeout(800);pg.screenshot(path=str(OUT/'moves3.png'))
    print('galerie:',pg.evaluate("document.querySelectorAll('#mv-galbody .mv-gth').length"),'Gruppen',pg.evaluate("document.querySelectorAll('#mv-galbody .mv-gg').length"))
    print('status:',pg.evaluate("document.getElementById('st-status').textContent"))
    print('errors:',errs[:8])
    b.close()
