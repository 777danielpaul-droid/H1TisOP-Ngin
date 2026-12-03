import sys, pathlib, json, collections
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path('/Users/danielpaul/Desktop/hitisop')
URL=(ROOT/'dist'/'hitisop.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome')
    pg=b.new_context(viewport={'width':1280,'height':720}).new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.wait_for_timeout(1500)
    pg.keyboard.press('Enter');pg.wait_for_timeout(2500)
    pg.evaluate("()=>document.querySelector('button[data-mode=arcade]').click()");pg.wait_for_timeout(3500)
    pg.evaluate("""()=>{window.__d=[];let l=performance.now();const f=n=>{window.__d.push(n-l);l=n;requestAnimationFrame(f)};requestAnimationFrame(f)}""")
    cdp=pg.context.new_cdp_session(pg)
    cdp.send('Profiler.enable');cdp.send('Profiler.setSamplingInterval',{'interval':200});cdp.send('Profiler.start')
    pg.mouse.move(300,300);pg.wait_for_timeout(1500)
    pg.mouse.move(700,300);pg.wait_for_timeout(1500)
    prof=cdp.send('Profiler.stop')['profile']
    d=pg.evaluate("()=>window.__d")
    d=sorted(d);n=len(d)
    print('frames',n,'avg %.1f ms'%(sum(d)/n),'median %.1f'%d[n//2],'p90 %.1f'%d[int(n*.9)],'max %.1f'%d[-1])
    nodes={x['id']:x for x in prof['nodes']};self=collections.Counter()
    dt=prof['timeDeltas'];tot=sum(dt)
    for sid,t in zip(prof['samples'],dt):
        cf=nodes[sid]['callFrame'];self[(cf['functionName'] or '(anon)',cf['lineNumber']+1,cf['columnNumber'])]+=t
    for (fn,ln,col),t in self.most_common(18):print('%5.1f%%  %s  L%d:%d'%(100*t/tot,fn,ln,col))
    print('errors',errs[:3])
    b.close()
