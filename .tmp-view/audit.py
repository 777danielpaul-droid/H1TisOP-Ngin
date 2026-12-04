import pathlib, json
from playwright.sync_api import sync_playwright
URL=(pathlib.Path('/Users/danielpaul/Desktop/hitisop')/'dist'/'hitisop.html').as_uri()
JS="""()=>{const out=[];const els=[...document.querySelectorAll('*')].filter(e=>{const cs=getComputedStyle(e);return e.tagName==='BUTTON'||e.getAttribute('role')==='button'||(cs.cursor==='pointer'&&!['HTML','BODY','CANVAS'].includes(e.tagName))});
for(const e of els){const cs=getComputedStyle(e);const cp=cs.clipPath,an=cs.animationName,bg=cs.backgroundImage;
 const ok=/polygon\\(/.test(cp)&&/btnLaserPulse/.test(an);
 if(!ok){let id=e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\\s+/).join('.'):'');
  out.push([id,(e.textContent||'').trim().slice(0,22),cp.slice(0,40),an.slice(0,40),(e.closest('[id]')||{}).id||''])}}
return {total:els.length,bad:out}}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');pg=b.new_context(viewport={'width':1280,'height':720}).new_page()
    pg.goto(URL);pg.wait_for_timeout(1500);pg.keyboard.press('Enter');pg.wait_for_timeout(2500)
    r=pg.evaluate(JS);print('geprüft',r['total'],'abweichend',len(r['bad']))
    for x in r['bad']:print('  ',x)
    b.close()
