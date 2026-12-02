p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:70],s.count(a))
    s=s.replace(a,b)
rep("g.quadraticCurveTo(x+w*.7,y-h*.5,x+w,y);g.closePath();g.fill()};","g.quadraticCurveTo(x+w*.7,y-h*.5,x+w,y);g.closePath();g.shadowColor='rgba(255,70,40,.9)';g.shadowBlur=14;g.fill();g.shadowBlur=0};   // weiche Kanten")
rep("by=-8-hh(j+9)*190-u*60,h=(44+hh(j+5)*54)*(1-u*.35)","by=-8-hh(j+9)*150-u*40,h=(30+hh(j+5)*36)*(1-u*.35)")
rep("tongue(0,0,30+hh(j+90)*50,6+p*9,spit*(1-p)*.75,Math.sin(t*.4+j)*8)","tongue(0,0,30+hh(j+90)*50,4+p*8,spit*Math.sin(p*Math.PI)*.6,Math.sin(t*.4+j)*8)")
open(p,'w',encoding='utf-8').write(s);print('ok')
