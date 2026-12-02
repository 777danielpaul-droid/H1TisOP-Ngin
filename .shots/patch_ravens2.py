import re
p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
pat1=re.compile(r"  const P=new Path2D\(\);   // Raben-Silhouette nur als Linien.*?\n(?=  g\.globalAlpha=a\*\.28)",re.S)
assert len(pat1.findall(s))==1
new1="""  const P=new Path2D(),Q=new Path2D(),ph=t*.62+i*2.1;   // Raben-Silhouette nur als Linien: schlanker Körper + Flügel aus Knochen und einzelnen Schwungfedern; P = nahe Seite, Q = ferner Flügel (zarter)
  const wingP=(Pt,off,sq)=>{const u1=(Math.sin(ph+off)*.85+.12)*sq,u2=(Math.sin(ph+off-.85)*1.05+.1)*sq,sx=s*.04,sy=-s*.02,a1=Math.PI+u1,bx=Math.cos(a1)*s*.58,by=Math.sin(a1)*s*.58,wx=sx+bx,wy=sy+by;
   Pt.moveTo(sx,sy);Pt.quadraticCurveTo(sx+bx*.5-Math.sin(a1)*s*.07,sy+by*.5+Math.cos(a1)*s*.07,wx,wy);   // Flügelknochen (leicht gebogen)
   for(let k=-2;k<=2;k++){const a2=Math.PI+u2+k*.2,L=s*(.66-Math.abs(k)*.07+(k<0?.05:0)),c=Math.cos(a2),d=Math.sin(a2),tx=wx+c*L,ty=wy+d*L;   // 5 Handschwingen, nach hinten gefächert
    Pt.moveTo(wx,wy);Pt.quadraticCurveTo(wx+c*L*.55-d*L*.1*(u2>0?1:-1),wy+d*L*.55+c*L*.1*(u2>0?1:-1),tx,ty)}
   for(let k=0;k<3;k++){const f=.3+k*.25,px=sx+bx*f,py=sy+by*f,a3=Math.PI+u1*.8+u2*.2-.12-k*.05,L=s*(.4-k*.04);Pt.moveTo(px,py);Pt.lineTo(px+Math.cos(a3)*L,py+Math.sin(a3)*L)}};   // 3 Armschwingen
  wingP(P,0,1);wingP(Q,.5,.85);
  P.moveTo(-s*.42,s*.01);P.quadraticCurveTo(-s*.05,-s*.17,s*.3,-s*.1);P.arc(s*.37,-s*.07,s*.1,-2.7,.5);P.lineTo(s*.7,-s*.03);P.lineTo(s*.45,s*.01);P.quadraticCurveTo(s*.1,s*.16,-s*.42,s*.01);   // schlanker Körper, Kopf, Schnabel
  P.moveTo(-s*.4,-s*.02);P.lineTo(-s*1.0,-s*.16);P.moveTo(-s*.4,s*.01);P.lineTo(-s*1.08,-s*.01);P.moveTo(-s*.4,s*.04);P.lineTo(-s*1.0,s*.15);   // Schwanzfedern
"""
s=pat1.sub(lambda m:new1,s)
pat2=re.compile(r"  g\.globalAlpha=a\*\.28;g\.strokeStyle=VIO;g\.lineWidth=9;g\.stroke\(P\);.*?// heißer Laserkern\n",re.S)
assert len(pat2.findall(s))==1
new2="""  for(const[PP,m]of[[P,1],[Q,.5]]){g.globalAlpha=a*.26*m;g.strokeStyle=VIO;g.lineWidth=7;g.stroke(PP);       // weiter Glow
   g.globalAlpha=a*.7*m;g.strokeStyle=VIO;g.lineWidth=2.5;g.stroke(PP);      // Neon-Körper (dünner = filigraner)
   g.globalAlpha=a*m;g.strokeStyle=HOT;g.lineWidth=1.05;g.stroke(PP)}         // heißer Laserkern
"""
s=pat2.sub(lambda m:new2,s)
open(p,'w',encoding='utf-8').write(s);print('ok')
