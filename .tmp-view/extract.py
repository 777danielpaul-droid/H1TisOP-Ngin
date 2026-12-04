import json, pathlib
from playwright.sync_api import sync_playwright
URL=(pathlib.Path('/Users/danielpaul/Desktop/hitisop')/'dist'/'hitisop.html').as_uri()
PROPS=['display','position','width','minHeight','height','padding','margin','textAlign','background','backgroundColor','backgroundImage','border','borderRadius','clipPath','boxShadow','filter','transform','opacity','color','font','fontFamily','fontSize','fontWeight','letterSpacing','textTransform','textShadow','animation','transition','cursor','overflow','zIndex','top','left','right','bottom','inset','content','backdropFilter','mixBlendMode','lineHeight','outline']
JS="""(args)=>{const [sel,pseudo,props]=args;const e=document.querySelector(sel);if(!e)return null;const cs=getComputedStyle(e,pseudo||null);const o={};for(const p of props){o[p]=cs[p]}o['--h']=cs.getPropertyValue('--h');o['--i']=cs.getPropertyValue('--i');return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome');pg=b.new_context(viewport={'width':1280,'height':720}).new_page()
    pg.goto(URL);pg.wait_for_timeout(1500);pg.keyboard.press('Enter');pg.wait_for_timeout(2500)
    for i in range(6): pg.mouse.move(500+i*30,420+i*10);pg.wait_for_timeout(200)
    pg.wait_for_timeout(1500);print('min?',pg.evaluate("()=>document.querySelector('#start').className"))
    out={}
    for name,sel in [('btn1','#start .modes button:nth-child(1)'),('btn2','#start .modes button:nth-child(2)'),('name','#start .modes button:nth-child(1) .mname'),('name2','#start .modes button:nth-child(2) .mname')]:
        out[name]=pg.evaluate(JS,[sel,None,PROPS])
    for name,sel,ps in [('btn1::before','#start .modes button:nth-child(1)','::before'),('btn1::after','#start .modes button:nth-child(1)','::after'),('btn2::before','#start .modes button:nth-child(2)','::before'),('btn2::after','#start .modes button:nth-child(2)','::after')]:
        out[name]=pg.evaluate(JS,[sel,ps,PROPS])
    pg.hover('#start .modes button:nth-child(3)');pg.wait_for_timeout(700)
    out['btn3:hover']=pg.evaluate(JS,['#start .modes button:nth-child(3)',None,PROPS])
    out['btn3:hover::before']=pg.evaluate(JS,['#start .modes button:nth-child(3)','::before',PROPS])
    out['btn3:hover::after']=pg.evaluate(JS,['#start .modes button:nth-child(3)','::after',PROPS])
    out['btn3:hover name']=pg.evaluate(JS,['#start .modes button:nth-child(3) .mname',None,PROPS])
    out['btn1.on']=pg.evaluate(JS,['#start .modes button.on',None,PROPS])
    json.dump(out,open('/Users/danielpaul/Desktop/hitisop/.tmp-view/startbtn.json','w'),indent=1,ensure_ascii=False)
    for k,v in out.items():
        print('==',k)
        if v:
            for pk,pv in v.items():
                if pv and pv not in ('none','normal','auto','0px','static','visible','0s','all','rgba(0, 0, 0, 0)','start'): print('  ',pk,':',str(pv)[:230])
    b.close()
