# Prüft im Canvas-Editor: Frame 2 des Moves „Schlag“ (H!T) durch ein Original-Frame aus der Galerie ersetzen, dann löschen/rückgängig. python3 .shots/check_moves_replace.py
import pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent;URL=(ROOT/'dist'/'hitisop.html').as_uri();OUT=ROOT/'.shots'
J="[...document.querySelectorAll('#mv-strip .mv-th')]"
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_context(viewport={'width':1280,'height':900}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto(URL);pg.wait_for_timeout(1500);pg.keyboard.press('Enter');pg.wait_for_timeout(900)
    pg.evaluate("document.getElementById('btn-studio').click()");pg.wait_for_timeout(1200)
    pg.evaluate("()=>{const s=document.getElementById('st-fig');s.value='base:tiger';s.dispatchEvent(new Event('change',{bubbles:true}))}");pg.wait_for_timeout(2500)
    for _ in range(3):pg.keyboard.press('Tab');pg.wait_for_timeout(250)
    pg.wait_for_timeout(2500)
    def key(k,n=1,w=150):
        for _ in range(n):pg.keyboard.press(k);pg.wait_for_timeout(w)
    key('ArrowDown',3);key('ArrowRight');pg.wait_for_timeout(500)
    sel=lambda:pg.evaluate("("+J+").findIndex(d=>d.classList.contains('sel'))")
    n0=pg.evaluate(J+".length");print('Frames',n0,'gewählt',sel())
    key('ArrowDown',13);key('ArrowRight');pg.wait_for_timeout(300)
    print('Modus:',pg.evaluate("document.querySelector('[name=mv-galmode]:checked').value"))
    key('ArrowDown');key('ArrowRight',2);key('Enter');pg.wait_for_timeout(2500)
    print('Status:',pg.evaluate("document.getElementById('st-status').textContent"))
    print('Frames nachher',pg.evaluate(J+".length"),'gewählt',sel(),'| Chip eigen:',pg.evaluate("document.querySelector('#st-pane-moves .mv-chip.on').className"))
    pg.screenshot(path=str(OUT/'replace1.png'))
    # Rückgängig per Strg+Z
    pg.keyboard.press('Control+KeyZ');pg.wait_for_timeout(1500)
    print('nach Undo Chip:',pg.evaluate("document.querySelector('#st-pane-moves .mv-chip.on').className"))
    print('errors:',errs[:6]);b.close()
