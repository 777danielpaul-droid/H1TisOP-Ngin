import re
p='/Users/danielpaul/Desktop/hitisop/src/core/movesets.js'
s=open(p,encoding='utf-8').read()
PAL="['#fff0c8','#ff9a30','#d2401acc','#7a1a0a00']"
# 1) Erdschock (normale Spezialtaste) wiederherstellen
L=s.split('\n')
i=[k for k,l in enumerate(L) if l.startswith(" fireball:{label:'Flammenfaust'")][0]
orig=[
" fireball:{label:'Erdschock',info:'Schockwelle am Boden: J = schnell, L = stark',su:10,rc:17,proj:P({frame:10,y:-70,vx:8.5,w:112,h:64,dmg:56,hs:17,bs:10,life:74,look:'fire',pal:"+PAL+"}),",
"  v:{L:{su:8,rc:14,proj:P({frame:8,y:-70,vx:9.5,w:92,h:52,dmg:44,hs:15,bs:9,life:60,look:'fire',pal:"+PAL+"})},",
"     H:{su:14,rc:23,proj:P({frame:14,y:-70,vx:7.5,w:140,h:80,dmg:80,hs:21,bs:14,life:100,look:'fire',pal:"+PAL+"})}}},"]
L[i:i+1]=orig
# 2) Ursus-Hyper: unblockbare Feuerfaust statt Flammenstrom
j=[k for k,l in enumerate(L) if l.startswith(" super:{fx:'breath',fxAt:[64,-150]")][0]
L[j]=" super:{fx:'fistfire',fxPal:"+PAL+",fxSize:1.5,unblockable:true,label:'Bärenzorn',info:'HYPER: Unblockbare Feuerfaust – boxt den Gegner extrem weit weg, kein Fernangriff',anim:'hyper',beam:0,glow:0,dmg:260,su:19,ac:6,rc:34,lunge:9,box:[20,-170,170,150],launch:{vx:22,vy:-7},inv:[0,40],hstop:18,shake:14}};   // Ursus-Hyper (I): Nahkampf, kein Projektil/Strahl"
open(p,'w',encoding='utf-8').write('\n'.join(L))
# 3) Renderer: Größenfaktor + Aura für Hypers
r='/Users/danielpaul/Desktop/hitisop/src/render/rig.js'
t=open(r,encoding='utf-8').read()
a="function fistFireFx(g,f,m,fist){const t=f.mf,end=m.su+m.ac;"
assert a in t
t=t.replace(a,"function fistFireFx(g,f,m,fist){const t=f.mf,end=m.su+m.ac,Z=m.fxSize||1;")
b="flame(fist[0],fist[1],1.9*k);flame(10,fist[1]+16,1*k);"
assert b in t
t=t.replace(b,"if(m.super){const ag=g.createRadialGradient(0,-86,8,0,-86,120);ag.addColorStop(0,PAL[1]);ag.addColorStop(1,PAL[3]);g.globalAlpha=A*.35*(.8+.2*Math.sin(t*.7));g.fillStyle=ag;g.beginPath();g.ellipse(0,-86,70,100,0,0,7);g.fill()}   // Hyper: Feuer-Aura um den Körper\n flame(fist[0],fist[1],1.3*Z*k);flame(10,fist[1]+16,.7*Z*k);")
c="R=22+p*78;"
assert c in t
t=t.replace(c,"R=(22+p*78)*Z;")
open(r,'w',encoding='utf-8').write(t)
print('ok')
