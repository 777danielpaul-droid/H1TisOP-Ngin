p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:50]
    s=s.replace(a,b)
rep("R=(8+k*d.h*.42)*(1+.06*Math.sin(t*1.3))","R=(8+k*d.h*.32)*(1+.06*Math.sin(t*1.3))")
rep("gr.addColorStop(0,PAL[0]);gr.addColorStop(.35,PAL[1]);gr.addColorStop(.7,PAL[2]);gr.addColorStop(1,PAL[3]);\n g.globalAlpha=fade*(.4+.6*k);",
    "gr.addColorStop(0,PAL[0]);gr.addColorStop(.14,PAL[0]);gr.addColorStop(.45,PAL[1]);gr.addColorStop(.8,PAL[2]);gr.addColorStop(1,PAL[3]);\n g.globalAlpha=fade*(.25+.5*k);")
open(p,'w',encoding='utf-8').write(s);print('ok')
