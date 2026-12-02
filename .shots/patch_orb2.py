p='/Users/danielpaul/Desktop/hitisop/src/render/renderer.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:50]
    s=s.replace(a,b)
rep("const R=p.h/2,FP=p.def.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],pu=","const R=p.h/2*.85,FP=p.def.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],pu=")
rep("gr.addColorStop(0,s[0]);gr.addColorStop(.4,s[1]);gr.addColorStop(.75,s[2]);gr.addColorStop(1,s[3]);return gr};",
    "gr.addColorStop(0,s[0]);gr.addColorStop(.16,s[0]);gr.addColorStop(.48,s[1]);gr.addColorStop(.8,s[2]);gr.addColorStop(1,s[3]);return gr};")
rep("g.globalAlpha=a*.5;g.fillStyle=rg(R*2,[FP[1],FP[2],FP[2],FP[3]]);g.beginPath();g.arc(0,0,R*2,0,7);g.fill();   // Halo",
    "g.globalAlpha=a*.3;g.fillStyle=rg(R*1.7,[FP[2],FP[2],FP[2],FP[3]]);g.beginPath();g.arc(0,0,R*1.7,0,7);g.fill();   // Halo")
rep("g.globalAlpha=a*.28*(1-i*.2);g.fillStyle=rg(R*.8,FP)","g.globalAlpha=a*.14*(1-i*.2);g.fillStyle=rg(R*.8,FP)")
open(p,'w',encoding='utf-8').write(s);print('ok')
