p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
a="  g.save();g.translate(x,y);\n  const P=new Path2D();   // Raben-Silhouette"
assert s.count(a)==1
b="""  g.save();g.translate(x,y);
  {const hz=g.createRadialGradient(-s*.15,-s*.05,s*.05,-s*.15,-s*.05,s*1.75);hz.addColorStop(0,'rgba(236,217,255,.9)');hz.addColorStop(.3,'rgba(181,124,255,.5)');hz.addColorStop(1,'rgba(181,124,255,0)');
   g.globalAlpha=a*.2;g.fillStyle=hz;g.beginPath();g.arc(-s*.15,-s*.05,s*1.75,0,7);g.fill();   // leuchtender Nebel um den Raben (bewusst zart)
   g.save();g.translate(-s*1.9,0);g.scale(2.4,.55);const tz=g.createRadialGradient(0,0,0,0,0,s);tz.addColorStop(0,'rgba(181,124,255,.6)');tz.addColorStop(1,'rgba(181,124,255,0)');
   g.globalAlpha=a*.13;g.fillStyle=tz;g.beginPath();g.arc(0,0,s,0,7);g.fill();g.restore()}   // weicher Nebelschweif dahinter
  const P=new Path2D();   // Raben-Silhouette"""
s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s);print('ok')
