import sys, pathlib, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path('/Users/danielpaul/Desktop/hitisop')
URL=(ROOT/'dist'/'hitisop.html').as_uri()
def run(label,args=[]):
  with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=args)
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page()
    pg.goto(URL);pg.wait_for_timeout(1500)
    pg.keyboard.press('Enter');pg.wait_for_timeout(2500)
    pg.evaluate("()=>document.querySelector('button[data-mode=arcade]').click()");pg.wait_for_timeout(3500)
    pg.evaluate("""()=>{window.__e=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__e.push([e.name,Math.round(e.duration),Math.round(e.processingStart-e.startTime),Math.round(e.processingEnd-e.processingStart),Math.round(e.startTime+e.duration-e.processingEnd)])}).observe({type:'event',durationThreshold:16,buffered:false})}""")
    cv=pg.evaluate("()=>{const c=document.querySelector('canvas');const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}")
    X=lambda lx:cv[0]+lx/960*cv[2];Y=lambda ly:cv[1]+ly/540*cv[3]
    for k in range(3):
        pg.keyboard.press('ArrowRight');pg.wait_for_timeout(500)
        pg.mouse.click(X(246),Y(330));pg.wait_for_timeout(600)
        pg.mouse.move(X(300),Y(300));pg.wait_for_timeout(300)
        pg.keyboard.press('Tab');pg.wait_for_timeout(700)
        pg.keyboard.press('Tab');pg.wait_for_timeout(700)
    ev=pg.evaluate("()=>window.__e")
    print(label,'events',len(ev),'worst(total,inputDelay,processing,presentation):',sorted(ev,key=lambda e:-e[1])[:5])
    b.close()
run('baseline')
