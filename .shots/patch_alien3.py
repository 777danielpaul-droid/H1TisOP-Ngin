p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
a="// Feuerballen, wachsen nach vorn\n"
assert s.count(a)==1
b=a+"""  g.globalCompositeOperation='lighter';for(let j=0;j<10;j++){const p=(j/10+t*.1)%1,x=mx+p*Lm*.8,y=my+p*Lm*slope+Math.sin(t*.35+j*2)*p*10;blob(x,y,5+p*18,spit*(1-p)*.55,2.2)}g.globalCompositeOperation='source-over';   // heißer Kern im Strahl (nur nahe am Maul hell)
  for(let j=0;j<14;j++){const p=(j/14+t*.12+hh(j+70)*.2)%1,x=mx+p*Lm*.9,y=my+p*Lm*slope+(hh(j+80)-.5)*(20+p*60);g.save();g.translate(x,y);g.rotate(Math.PI/2);tongue(0,0,30+hh(j+90)*50,6+p*9,spit*(1-p)*.75,Math.sin(t*.4+j)*8);g.restore()}   // züngelnde Flammenzungen nach vorn
"""
s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s);print('ok')
