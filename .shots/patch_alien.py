R='/Users/danielpaul/Desktop/hitisop/'
def edit(path,old,new):
    s=open(R+path,encoding='utf-8').read()
    assert s.count(old)==1,(path,old[:70],s.count(old))
    open(R+path,'w',encoding='utf-8').write(s.replace(old,new))

# 1) Importer: Maulposition je Spuck-Pose (Pixel im fertigen, skalierten Frame) in meta.json ablegen
edit('tools/import-cyberdemon-sheets.py',"def main():\n    cells = {}",
"""# Maulposition (Mitte der Maulöffnung) der Spuck-Posen e_0..e_7, in Pixeln des fertigen Frames (k=1.14) -> meta.frames[n].mouth; das Spuck-Feuer (rig.js spitFireFx) tritt genau dort aus
MOUTH = {'e_0': (243, 92), 'e_1': (200, 50), 'e_2': (177, 40), 'e_3': (226, 80), 'e_4': (253, 89), 'e_5': (240, 91), 'e_6': (236, 91), 'e_7': (232, 94)}

def main():
    cells = {}""")
edit('tools/import-cyberdemon-sheets.py',"    atlas, meta = T.pack(frames)\n","    atlas, meta = T.pack(frames)\n    for n_, mo_ in MOUTH.items(): meta[n_]['mouth'] = list(mo_)\n")

# 2) Sprites: Animation + Mundposition an den Effekt übergeben
edit('src/render/sprites.js'," hyper:{frames:['a_4','a_5','a_6','a_7','a_6','a_7','a_6','a_7','a_6','a_7','a_6','a_7','a_5','i_0']},   // Blutrausch: Gegenhand-/Haupthand-Hiebe im Wechsel",
" hyper:{frames:['e_0','e_0','e_0','e_1','e_1','e_1','e_2','e_2','e_2','e_3','e_3',   // Blutrausch (Dez 2026): rotes Feuer spucken. Aufladen (Startup, 22 Frames) ...\n  'e_4','e_5','e_6','e_7','e_4','e_5','e_6','e_7','e_4','e_5','e_6','e_7','e_4','e_5','e_6','e_7','e_4','e_5','e_6','e_7','e_4','e_5','e_6',   // ... Maul offen speien (aktiv, 46 Frames) ...\n  'e_3','e_3','e_2','e_1','e_1','e_1','e_0','e_0','e_0','e_0','e_0','e_0','e_0','e_0']},   // ... zurück in die Grundhaltung (Erholung)")
edit('src/render/sprites.js'," attackFx(g,f,fs===1?C.fist:[C.fist[0]*fs,C.fist[1]*fs],f.char.glow);",
" f._mouth=fr.mouth?[(fr.ox+fr.mouth[0])*k*(a.flip?-1:1),(fr.oy+fr.mouth[1])*k]:null;   // Maulposition dieser Pose in Figur-Koordinaten (vorn = +x), für Effekte wie spitFireFx\n attackFx(g,f,fs===1?C.fist:[C.fist[0]*fs,C.fist[1]*fs],f.char.glow);")

# 3) Hyper-Daten
edit('src/core/movesets.js',"fx:'breath',fxAt:[78,-132],fxLen:.72,fxSize:.75,fxAlpha:.8,fxSlope:.06,fxPal:['#ffe6e6','#ff5a6a','#c0122acc','#40000000'],label:'Blutrausch',info:'HYPER: Klauenhagel mit beiden Händen – 8 Treffer + Launcher'",
"fx:'spitfire',fxAt:[78,-132],fxSlope:.05,fxPal:['#ffd9a0','#ff4a2a','#c0122acc','#40000000'],label:'Blutrausch',info:'HYPER: Speit rotes Feuer aus dem Maul, roter Flammennebel um ihn – 8 Treffer + Launcher'")

# 4) Ton wie bei den anderen Atem-Effekten
edit('src/core/fighter.js',"(m.fx==='breath'||m.fx==='shockfire')","(m.fx==='breath'||m.fx==='shockfire'||m.fx==='spitfire')")

# 5) Effekt
edit('src/render/rig.js',"else if(f.state==='attack'&&m&&m.fx==='orbcharge')orbChargeFx(g,f,m);","else if(f.state==='attack'&&m&&m.fx==='spitfire')spitFireFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='orbcharge')orbChargeFx(g,f,m);")
edit('src/render/rig.js',"// Energiekugel (Anubis-Hyper):",
"""// Feuer-Spucken (Alien/A1LIEN-Hyper): rotes Feuer tritt genau aus dem Maul (f._mouth, je Pose aus meta.mouth), dazu roter, flammenartiger Nebel um den Körper. Aufladen -> Speien (aktive Phase) -> Ausklingen.
function spitFireFx(g,f,m){const t=f.mf,t0=m.su-12,end=m.su+m.ac;if(t<t0||t>end+24)return;
 const mo=f._mouth||m.fxAt||[78,-132],mx=mo[0],my=mo[1],PAL=m.fxPal||['#ffd9a0','#ff4a2a','#c0122acc','#40000000'],slope=m.fxSlope||.05;
 const ramp=Math.min(1,Math.max(0,(t-t0)/(m.su+8-t0))),fade=t>end?Math.max(0,1-(t-end)/20):1,I=ramp*fade;   // Intensität: lädt auf, hält, klingt aus
 const spit=t>=m.su-2&&t<=end+6?Math.min(1,(t-m.su+2)/8)*(t>end?Math.max(0,1-(t-end)/6):1):0;   // Feuer nur in der aktiven Phase
 const hh=n=>{const q=Math.sin(n*12.9898+7.233)*43758.5453;return q-Math.floor(q)};
 const tongue=(x,y,h,w,al,sw)=>{const gr=g.createLinearGradient(0,y,0,y-h);gr.addColorStop(0,'rgba(255,80,50,.95)');gr.addColorStop(.45,'rgba(220,30,40,.5)');gr.addColorStop(1,'rgba(120,10,30,0)');g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.7,y-h*.55,x+sw,y-h);g.quadraticCurveTo(x+w*.7,y-h*.5,x+w,y);g.closePath();g.fill()};
 const blob=(x,y,r,al,sx)=>{const gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,PAL[0]);gr.addColorStop(.3,PAL[1]);gr.addColorStop(.7,PAL[2]);gr.addColorStop(1,PAL[3]);g.save();g.translate(x,y);g.scale(sx||1,1);g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()};
 g.save();g.globalCompositeOperation='lighter';
 // 1) roter, flammenartiger Nebel um den Körper: aufsteigende Flammenzungen + weiche Nebelwolken + Bodennebel
 for(let j=0;j<24;j++){const u=(j*.0417+t*.02+hh(j)*.6)%1,bx=-85+hh(j+3)*170,by=-8-hh(j+9)*190-u*60,h=(44+hh(j+5)*54)*(1-u*.35),w=11+hh(j+1)*12,sw=Math.sin(t*.13+j*1.7)*11;
  tongue(bx+Math.sin(t*.07+j)*8,by,h,w,I*.6*Math.pow(1-u,.8)*Math.min(1,u*7),sw)}
 for(let j=0;j<10;j++){const bx=-70+hh(j+20)*150,by=-20-hh(j+30)*190;blob(bx+Math.sin(t*.05+j*2)*10,by+Math.cos(t*.04+j)*8,38+hh(j+40)*38,I*.16*(.75+.25*Math.sin(t*.1+j)))}
 for(let j=0;j<4;j++)blob(-70+j*55+Math.sin(t*.06+j)*10,-10,70,I*.22,1.5);
 // 2) Maul: Aufladen-Leuchten + Feuerstrahl
 blob(mx,my,(12+spit*26)*(.85+.15*Math.sin(t*.9)),Math.min(1,I*.9));
 if(spit>0){const Lm=(m.box?m.box[2]:330)*.85*spit,ex=mx+Lm,ey=my+Lm*slope;
  const cg=g.createLinearGradient(mx,0,ex,0);cg.addColorStop(0,PAL[0]);cg.addColorStop(.25,PAL[1]);cg.addColorStop(1,'rgba(192,18,42,0)');
  g.globalAlpha=.5*spit;g.fillStyle=cg;g.beginPath();g.moveTo(mx,my-6);g.lineTo(ex,ey-56);g.lineTo(ex,ey+56);g.lineTo(mx,my+6);g.closePath();g.fill();   // Strahlkern (Kegel)
  for(let j=0;j<18;j++){const p=(j/18+t*.085)%1,x=mx+p*Lm,y=my+p*Lm*slope+Math.sin(t*.3+j*2.1)*p*20;blob(x,y,10+p*42,spit*Math.pow(1-p,.8)*Math.min(1,p*8),1.8)}   // Feuerballen, wachsen nach vorn
  for(let j=0;j<12;j++){const p=(j/12+t*.05+hh(j)*.3)%1,x=mx+p*Lm*1.05,y=my+p*Lm*slope-(hh(j+60)-.3)*70*p;g.globalAlpha=spit*(1-p);g.fillStyle=j%2?PAL[0]:PAL[1];g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}}   // Funken
 g.restore()}
// Energiekugel (Anubis-Hyper):""")
print('ok')
