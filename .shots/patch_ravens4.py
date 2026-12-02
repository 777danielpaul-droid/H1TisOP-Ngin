p='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,a[:60]
    s=s.replace(a,b)
rep("L=s*(.66-Math.abs(k)*.07+(k<0?.05:0))","L=s*(.5-Math.abs(k)*.11)")        # kürzere Federn, Mitte am längsten -> spitze Flügelspitze
rep("a2=Math.PI+u2+k*.26,","a2=Math.PI+u2+k*.15,")                                  # enger gefächert
rep("L=s*(.4-k*.04);Pt.moveTo","L=s*(.27-k*.04);Pt.moveTo")                          # Armschwingen kürzer
rep("createRadialGradient(-s*.15,-s*.05,s*.05,-s*.15,-s*.05,s*1.75)","createRadialGradient(-s*.15,-s*.05,s*.05,-s*.15,-s*.05,s*2.2)")
rep("g.globalAlpha=a*.26;g.fillStyle=hz;g.beginPath();g.arc(-s*.15,-s*.05,s*1.75,0,7)","g.globalAlpha=a*.42;g.fillStyle=hz;g.beginPath();g.arc(-s*.15,-s*.05,s*2.2,0,7)")
rep("g.scale(2.4,.55);","g.scale(2.8,.7);")
rep("g.globalAlpha=a*.2;g.fillStyle=tz;","g.globalAlpha=a*.32;g.fillStyle=tz;")
open(p,'w',encoding='utf-8').write(s);print('ok')
