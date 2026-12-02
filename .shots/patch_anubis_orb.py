R='/Users/danielpaul/Desktop/hitisop/src/'
def edit(path,old,new,count=1):
    s=open(R+path,encoding='utf-8').read()
    assert s.count(old)==count,(path,old[:60],s.count(old))
    open(R+path,'w',encoding='utf-8').write(s.replace(old,new))

# 1) Projektil: Explosions-Flag durchreichen
edit('core/projectile.js',"multi:0,minScale:d.minScale||0}}","multi:0,minScale:d.minScale||0,explode:!!d.explode}}")

# 2) Effekt: Explosion
edit('core/effects.js'," slam(x,y,color){const ps=this.ps;",
" explode(x,y,color,k=1){const ps=this.ps;ps.shock(x,y,color,300*k,26);ps.shock(x,y,'#ffffff',190*k,18);ps.ring(x,y,'#ffffff',150*k);ps.ring(x,y,color,230*k);ps.starburst(x,y,color,Math.round(26*k));ps.spark(x,y,'#ffffff',Math.round(24*k),14)}   // große Energie-Explosion (Projektil mit explode:true)\n slam(x,y,color){const ps=this.ps;")

# 3) Kampf: Explosion bei Treffer (voll) und bei Block (kleiner)
edit('core/combat.js'," if(slam){game.camera.kick(.05);game.kickY+=6}",
" if(slam){game.camera.kick(.05);game.kickY+=6}\n if(mv.explode){game.fx.explode(sx,sy,col,1);game.camera.kick(.07);game.sfx('heavy_hit_full',{vol:1});game.sfx('ground_slam',{vol:.8})}   // Energiekugel: Explosion beim Treffer")
edit('core/combat.js',"game.fx.block(sx,sy,col);game.sfx('block_guard');","game.fx.block(sx,sy,col);game.sfx('block_guard');if(mv.explode)game.fx.explode(sx,sy,col,.6);")

# 4) Anubis-Hyper: langsame Energiekugel
L=open(R+'core/movesets.js',encoding='utf-8').read().split('\n')
j=[k for k,l in enumerate(L) if l.startswith(" super:{label:'Urteil der Maat'")][0]
PAL="['#ffffff','#9ff3ff','#3a8cff','#10208a00']"
L[j]=" super:{label:'Urteil der Maat',info:'HYPER: Langsame Energiekugel – verheerender Schaden und Explosion beim Treffer (ausweichbar)',anim:'hyper',fx:'orbcharge',beam:0,glow:0,dmg:320,box:null,multi:0,minScale:0,launch:null,su:20,ac:2,rc:34,inv:[0,34],hstop:2,shake:6,\n  proj:P({frame:20,ox:70,y:-120,vx:3.2,w:150,h:160,dmg:320,hs:34,bs:22,life:260,look:'orb',pal:"+PAL+",launch:{vx:9,vy:-15},hard:true,hstop:22,shake:18,minScale:1,explode:true})}};   // Anubis-Hyper (I): Kugel statt Flammenstrahl"
open(R+'core/movesets.js','w',encoding='utf-8').write('\n'.join(L))

# 5) Darstellung der Kugel (Projektil-Look 'orb')
edit('render/renderer.js',"  else if(L==='fireshock'){",
"""  else if(L==='orb'){const R=p.h/2,FP=p.def.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],pu=1+.07*Math.sin(t*.35),d=Math.sign(p.vx)||1,a=Math.min(1,t/8);   // Energiekugel: heller Kern, kreisende Ringe, Funken, Zacken, kurzer Schweif
   const rg=(r,s)=>{const gr=g.createRadialGradient(0,0,r*.05,0,0,r);gr.addColorStop(0,s[0]);gr.addColorStop(.4,s[1]);gr.addColorStop(.75,s[2]);gr.addColorStop(1,s[3]);return gr};
   g.globalAlpha=a*.5;g.fillStyle=rg(R*2,[FP[1],FP[2],FP[2],FP[3]]);g.beginPath();g.arc(0,0,R*2,0,7);g.fill();   // Halo
   for(let i=4;i>=1;i--){g.globalAlpha=a*.28*(1-i*.2);g.fillStyle=rg(R*.8,FP);g.beginPath();g.arc(-d*i*R*.55,0,R*.8*(1-i*.14),0,7);g.fill()}   // Schweif
   g.globalAlpha=a;g.fillStyle=rg(R*pu,FP);g.beginPath();g.arc(0,0,R*pu,0,7);g.fill();   // Kern
   g.strokeStyle=FP[0];g.shadowColor=FP[1];g.shadowBlur=12;g.lineWidth=3;
   for(let j=0;j<3;j++){g.save();g.rotate(t*.12*(j%2?-1:1)+j*2.1);g.globalAlpha=a*.9;g.beginPath();g.arc(0,0,R*(.62+.14*j)*pu,0,2.2);g.stroke();g.restore()}   // kreisende Ringe
   g.shadowBlur=0;g.fillStyle=FP[0];
   for(let i=0;i<8;i++){const an=t*.09+i*.785,rr=R*(1.05+.25*Math.sin(t*.2+i));g.globalAlpha=a*.9;g.beginPath();g.arc(Math.cos(an)*rr,Math.sin(an)*rr,2.6,0,7);g.fill()}   // Funken
   g.strokeStyle=FP[1];g.lineWidth=2;const sd=Math.floor(t/2);
   for(let i=0;i<5;i++){const s=Math.sin(sd*12.9+i*78.2)*43758.5,an=(s-Math.floor(s))*6.283,r0=R*.95,r1=R*(1.3+.25*(((s*7)%1+1)%1)),m=(r0+r1)/2,j=((s*3)%1)*14-7;g.globalAlpha=a*.8;g.beginPath();g.moveTo(Math.cos(an)*r0,Math.sin(an)*r0);g.lineTo(Math.cos(an)*m-Math.sin(an)*j,Math.sin(an)*m+Math.cos(an)*j);g.lineTo(Math.cos(an)*r1,Math.sin(an)*r1);g.stroke()}}   // Zacken
  else if(L==='fireshock'){""")

# 6) Aufladen der Kugel vor dem Abschuss
edit('render/rig.js',"else if(f.state==='attack'&&m&&m.fx==='fistfire')","else if(f.state==='attack'&&m&&m.fx==='orbcharge')orbChargeFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='fistfire')")
edit('render/rig.js',"// Flammenfaust (Ursus-Special):",
"""// Energiekugel (Anubis-Hyper): vor dem Abschuss sammelt sich vor den Händen eine wachsende Kugel; beim Abschuss übernimmt das Projektil (look 'orb').
function orbChargeFx(g,f,m){const t=f.mf,d=m.proj;if(!d||t>d.frame+3)return;
 const PAL=d.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],k=Math.min(1,t/d.frame),fade=t>d.frame?Math.max(0,1-(t-d.frame)/3):1,R=(8+k*d.h*.42)*(1+.06*Math.sin(t*1.3)),x=d.ox||64,y=d.y;
 g.save();g.globalCompositeOperation='lighter';g.translate(x,y);
 const gr=g.createRadialGradient(0,0,R*.05,0,0,R*1.6);gr.addColorStop(0,PAL[0]);gr.addColorStop(.35,PAL[1]);gr.addColorStop(.7,PAL[2]);gr.addColorStop(1,PAL[3]);
 g.globalAlpha=fade*(.4+.6*k);g.fillStyle=gr;g.beginPath();g.arc(0,0,R*1.6,0,7);g.fill();
 g.strokeStyle=PAL[0];g.shadowColor=PAL[1];g.shadowBlur=10;g.lineWidth=2.4;
 for(let j=0;j<2;j++){g.save();g.rotate(t*.2*(j?-1:1)+j*2);g.globalAlpha=fade*k;g.beginPath();g.arc(0,0,R*(.9+.25*j),0,2.2);g.stroke();g.restore()}
 g.restore()}
// Flammenfaust (Ursus-Special):""")
print('ok')
