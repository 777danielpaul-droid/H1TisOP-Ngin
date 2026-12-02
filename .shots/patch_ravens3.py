p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60]
    s=s.replace(a,b)
rep("Q=new Path2D(),wph=","Q=new Path2D(),B=new Path2D(),wph=")
rep("P.moveTo(-s*.42,s*.01);P.quadraticCurveTo(-s*.05,-s*.17,s*.3,-s*.1);P.arc(s*.37,-s*.07,s*.1,-2.7,.5);P.lineTo(s*.7,-s*.03);P.lineTo(s*.45,s*.01);P.quadraticCurveTo(s*.1,s*.16,-s*.42,s*.01);",
    "B.moveTo(-s*.42,s*.01);B.quadraticCurveTo(-s*.05,-s*.17,s*.3,-s*.1);B.arc(s*.37,-s*.07,s*.1,-2.7,.5);B.lineTo(s*.7,-s*.03);B.lineTo(s*.45,s*.01);B.quadraticCurveTo(s*.1,s*.16,-s*.42,s*.01);")
rep("a2=Math.PI+u2+k*.2,","a2=Math.PI+u2+k*.26,")
rep("for(let k=0;k<3;k++){const f=.3+k*.25","for(let k=0;k<2;k++){const f=.32+k*.3")
rep("hz.addColorStop(0,'rgba(236,217,255,.9)')","hz.addColorStop(0,'rgba(236,217,255,.5)')")
rep("g.globalAlpha=a*.3;g.fillStyle=hz;","g.globalAlpha=a*.26;g.fillStyle=hz;")
rep("g.lineWidth=1.05;g.stroke(PP)}","g.lineWidth=1.05;g.stroke(PP)}\n  g.globalAlpha=a*.3;g.strokeStyle=VIO;g.lineWidth=8;g.stroke(B);g.globalAlpha=a*.9;g.lineWidth=3.2;g.stroke(B);g.globalAlpha=a;g.strokeStyle=HOT;g.lineWidth=1.2;g.stroke(B);   // Körper kräftiger, damit der Vogel lesbar bleibt\n  ")
open(p,'w',encoding='utf-8').write(s);print('ok')
