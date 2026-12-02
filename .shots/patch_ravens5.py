import re
p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a))
    s=s.replace(a,b)
# 1) Nebel pro Rabe entfernen
pat=re.compile(r"  \{const hz=g\.createRadialGradient.*?// weicher Nebelschweif dahinter\n",re.S)
assert len(pat.findall(s))==1
s=pat.sub("",s)
# 2) Positionen der Raben sammeln
rep("N=11,oy=-92,VIO='#b57cff',HOT='#ecd9ff';","N=11,oy=-92,VIO='#b57cff',HOT='#ecd9ff',pts=[];")
rep("  g.save();g.translate(x,y);\n","  pts.push([x,y,s,Math.min(1,u*5)*(1-Math.max(0,u-.85)/.15)*fade]);g.save();g.translate(x,y);\n")
# 3) Nebel zwischen den Raben + lockere Nebelbank
rep("// Auge\n  g.restore()}\n g.restore()}",
"""// Auge
  g.restore()}
 pts.sort((p,q)=>p[0]-q[0]);   // Nebel ZWISCHEN den Raben (nicht um jeden einzelnen): weiche Wolken in den Lücken + lockere Bank entlang des Schwarms
 const puff=(x,y,r,al)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(200,150,255,.55)');gr.addColorStop(.5,'rgba(170,110,255,.22)');gr.addColorStop(1,'rgba(170,110,255,0)');g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 for(let j=0;j<pts.length-1;j++){const A=pts[j],Bp=pts[j+1],al=Math.min(A[3],Bp[3]);if(al<.05)continue;puff((A[0]+Bp[0])/2+Math.sin(t*.07+j*3)*16,(A[1]+Bp[1])/2+Math.cos(t*.06+j*2)*12,60+H(j*4.1)*55,al*.6*(.75+.25*Math.sin(t*.1+j)))}
 for(let q=0;q<6;q++){const u=q/5;puff(40+u*L*grow+Math.sin(t*.05+q)*20,oy+Math.sin(q*2.3+t*.04)*50,95+H(q*2.7)*35,fade*.22*Math.min(1,grow*1.5))}
 g.restore()}""")
open(p,'w',encoding='utf-8').write(s);print('ok')
