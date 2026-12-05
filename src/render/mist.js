import{GFX,GROUND,H,W}from'../core/config.js';
// Nebel im Vordergrund (Gegenstück zu Rain/petals, Bildschirmraum, hinter dem HUD). Schwerpunkt Bodennähe: dicht am Boden, nach oben stark ausdünnend (vfade); mittlerer Layer hellblau.
// NEU: echte Schwaden statt Ovalen. Beim Start werden einmalig 3 Dichte-Texturen (256x128) aus fBm-Perlin-Noise mit Domain-Warping gerechnet (verwirbelt, horizontal gezogen,
// ausgefranster Rand, Alpha läuft nach außen weich auf 0 aus) und in zwei kühlen, entsättigten Tönen eingefärbt (Blau-Grau / Aubergine-Grau, nie reines Weiß).
// Gezeichnet wird NUR mit normalem Alpha-Blending (source-over, kein 'lighter'), je Schwade mit niedriger Deckkraft (~0,08-0,18) -> Überlagerung erhöht die Dichte, brennt aber nie aus.
// 3 Tiefenlayer (fern / mittel / nah) mit eigener Driftrichtung (gegenläufig), Geschwindigkeit, Größe, Deckkraft und Kamera-Parallax. Jede Schwade blendet langsam zwischen zwei
// Texturen über (gegenläufige Drehung, Skalierung und Versatz) -> sie verziehen und morphen sich ineinander. Weicher Fade an den Bildrändern (kein Aufploppen beim Umbrechen).
// Reaktiv wie zuvor: Kämpfer schieben den Nebel beim Laufen vor sich her und wirbeln ihn bei Landung/Dash auf; eine Spezialattacke fegt alles in Angriffsrichtung weg und lichtet ihn kurz,
// danach zieht er wieder zu. Zustand liegt in der Instanz; dt kommt aus game.frame (steht im Pausenmenü still). Pro Frame nur drawImage (kein ctx.filter, kein Blur im Loop).
const MIST_R=Math.random;
const TEX_W=256,TEX_H=128,TINTS=[[118,130,168],[130,116,158],[138,186,240]];   // kühles Blau-Grau / leichtes Aubergine-Grau / Hellblau (mittlerer Layer)
// Layer: Höhenband, Radius, Deckkraft, Drift (px/s, Vorzeichen = Richtung), Kamera-Parallax, vertikaler Boden-Parallax
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const LAYERS=[
 {y0:GROUND-230,y1:GROUND-110,r0:150,r1:260,a0:.07,a1:.11,sp0:3,sp1:5,dir:-1,par:.35,cap:.2,gs:300,gm:.1},                 // fern: groß, blass, langsam nach links (steht höher, wird nach oben dünn)
 {y0:GROUND-140,y1:GROUND-25,r0:110,r1:210,a0:.15,a1:.23,sp0:6,sp1:9,dir:1,par:.6,tint:2,cap:.34,gs:240,gm:.15},          // mittel: HELLBLAU, nach rechts
 {y0:GROUND-60,y1:GROUND+32,r0:100,r1:200,a0:.24,a1:.36,sp0:9,sp1:13,dir:-1,par:.9,cap:.46,gs:190,gm:.42}];             // nah: sehr dicht am Boden, schneller, wieder gegenläufig
const LMAP=[2,2,1,2,0,2,1,2];   // Verteilung der Schwaden: ~60 % direkt am Boden, 25 % mittel, nur jede achte weit oben
const GN=mkNoise(4242);   // Laufzeit-Noise für das dynamische Lückenmuster (Löcher im Nebel, wandern langsam mit dem Layer)
// Höhenfalloff: am Boden volle Dichte, nach oben stark ausdünnend (ab ~80 px über dem Boden bis ~300 px darüber nur noch 12 %)
const vfade=y=>(.12+.88*(1-sstep(GROUND-80,GROUND-300,y)))*(1+.45*(1-sstep(GROUND-30,GROUND-140,y)));   // + Verdichtung direkt über dem Boden (bis x1,45)
// Perlin-Gradient-Noise (deterministisch je Seed)
function mkNoise(seed){const p=new Uint8Array(512);let s=(seed>>>0)||1;const rnd=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296};
 const a=[];for(let i=0;i<256;i++)a.push(i);for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}for(let i=0;i<512;i++)p[i]=a[i&255];
 const gd=(h,x,y)=>{switch(h&7){case 0:return x+y;case 1:return x-y;case 2:return -x+y;case 3:return -x-y;case 4:return x;case 5:return -x;case 6:return y;default:return -y}};
 const fd=t=>t*t*t*(t*(t*6-15)+10),lp=(a,b,t)=>a+(b-a)*t;
 return(x,y)=>{const fx=Math.floor(x),fy=Math.floor(y),X=fx&255,Y=fy&255;x-=fx;y-=fy;const u=fd(x),v=fd(y),aa=p[p[X]+Y],ab=p[p[X]+Y+1],ba=p[p[X+1]+Y],bb=p[p[X+1]+Y+1];
  return lp(lp(gd(aa,x,y),gd(ba,x-1,y),u),lp(gd(ab,x,y-1),gd(bb,x-1,y-1),u),v)*1.4}}
const fbm=(n,x,y,o)=>{let s=0,am=.5,f=1,t=0;for(let i=0;i<o;i++){s+=am*n(x*f,y*f);t+=am;am*=.5;f*=2.02}return s/t};
// Dichte-Textur: domain-gewarptes fBm, horizontal gezogene Schlieren, ausgefranster Rand, weich auslaufende Alpha-Maske
function density(seed){const n=mkNoise(seed),d=new Float32Array(TEX_W*TEX_H);
 for(let y=0;y<TEX_H;y++){const v=y/TEX_H;for(let x=0;x<TEX_W;x++){const u=x/TEX_W,px=u*2.4,py=v*6.5;
  const qx=fbm(n,px,py,3),qy=fbm(n,px+5.2,py+1.3,3),w=fbm(n,px+2.6*qx+1.7,py+2.6*qy+9.2,4),dens=sstep(.26,.7,w*.5+.5);
  const e=fbm(n,u*3+7,v*6+3,3)*.5,ex=(u-.5)*2,ey=(v-.5)*2,rr=Math.sqrt(ex*ex+ey*ey)+e*.38,mask=1-sstep(.4,1,rr);
  const hole=.1+.9*sstep(.38,.6,fbm(n,u*3.4+11,v*7.5+5,3)*.5+.5),bm=sstep(0,.12,u)*sstep(0,.12,1-u)*sstep(0,.2,v)*sstep(0,.2,1-v);
  d[y*TEX_W+x]=Math.pow(dens*mask*bm*hole,1.1)}}
 return d}
// Lückenmuster je Layer: langsames 2D-Noise (x, Zeit) -> Löcher/Lichtungen mit weichem Rand; wandert mit der Driftrichtung des Layers
const gap=(L,x,t)=>{const Y=LAYERS[L],v=GN(x/Y.gs+t*Y.dir*.018*Y.sp1/5+L*7.7,t*.045+L*3.1)*.5+.5;return Y.gm+(1-Y.gm)*sstep(.34,.58,v)};   // gm = Mindestdichte in den Lücken: am Boden kaum Löcher
export class Mist{
 constructor(){this.p=[];this.pf=null;this.pm=[];this.fs=[];this.clear=0;this.dy=0;this.pdx=null;this.t=0;this.tex=null;this.texTried=false;this.tex_()}
 // einmalig: 3 Dichtefelder -> je 2 Färbungen (Canvas). Ohne DOM (Tests/Server) bleibt tex = null -> weicher Ersatz
 tex_(){if(this.texTried)return this.tex;this.texTried=true;
  try{if(typeof document!=='undefined'){const out=TINTS.map(()=>[]);
   for(let s=0;s<3;s++){const d=density(1337+s*7919);
    for(let ti=0;ti<TINTS.length;ti++){const c=document.createElement('canvas');c.width=TEX_W;c.height=TEX_H;const x=c.getContext('2d'),im=x.createImageData(TEX_W,TEX_H),px=im.data,T=TINTS[ti];
     for(let i=0;i<d.length;i++){px[i*4]=T[0];px[i*4+1]=T[1];px[i*4+2]=T[2];px[i*4+3]=Math.round(255*Math.min(1,d[i]))}
     x.putImageData(im,0,0);out[ti].push(c)}}
   this.tex=out}}catch(e){this.tex=null}
  return this.tex}
 mk(i){const L=LMAP[i%8],Y=LAYERS[L],r=Y.r0+MIST_R()*(Y.r1-Y.r0);
  return{x:MIST_R()*(W+300)-150,by:Y.y0+MIST_R()*(Y.y1-Y.y0),oy:0,r,a:Y.a0+MIST_R()*(Y.a1-Y.a0),s:.7+MIST_R()*.6,ph:MIST_R()*6.28,vx:0,vy:0,
   L,sp:Y.dir*(Y.sp0+MIST_R()*(Y.sp1-Y.sp0)),ta:Math.floor(MIST_R()*3),tint:Y.tint!=null?Y.tint:(MIST_R()<.7?0:1),mr:.12+MIST_R()*.18,rot:(MIST_R()-.5)*.24,fl:MIST_R()<.5?1:-1,vs:.6+MIST_R()*.8,br:.18+MIST_R()*.25}}
 // Spezialattacke: Nebel wird in Blickrichtung weggefegt und gelichtet
 boom(dir){for(const q of this.p){q.vx+=dir*(420+MIST_R()*380);q.vy-=60+MIST_R()*140}this.clear=1}
 draw(g,game,oy=0,amt=1){const fr=game.frame,df=this.pf==null?1:Math.max(0,Math.min(4,fr-this.pf)),dt=df/60,cm=game.camera,cz=cm?(cm.z||1):1;this.pf=fr;
  const N=Math.round([10,16,24][Math.max(0,Math.min(2,GFX.level|0))]*amt),da=Math.min(1.5,.55+.45*amt);   // amt = Regler Nebeldichte: mehr/weniger Schwaden und kräftigerer/blasserer Nebel
  while(this.p.length<N)this.p.push(this.mk(this.p.length));if(this.p.length>N)this.p.length=N;
  const dy=this.dy=cm?(GROUND-cm.y)*cz+H/2-GROUND:0,camDx=cm?(W/2-cm.x)*cz:0,ddx=this.pdx==null?0:camDx-this.pdx;this.pdx=camDx;   // Nebel exakt an der Bodenlinie (kein Ref-Nachkriechen)
  let boom=0;const P=this.p;
  game.fighters.forEach((f,i)=>{const m=f.move&&f.moves&&f.moves[f.moveName],sp=m&&m.special?m:null;if(sp&&this.pm[i]!==sp)boom=f.facing<0?-1:1;this.pm[i]=sp;
   if(!cm||f.dead>0)return;const s=this.fs[i]||(this.fs[i]={air:false,vy:0}),gr=f.grounded,Q=cm.toScreen(f.x,f.floor),X=Q[0],Y=Q[1]+oy,land=gr&&s.air&&s.vy>5;
   if(dt>0||land)for(const q of P){const dx=q.x-X,ax=Math.abs(dx),Rw=q.r*.8+70,py=q.by+dy;if(ax>=Rw||Math.abs(py-Y)>q.r+90)continue;const k=1-ax/Rw;
    if(land){q.vx+=Math.sign(dx||1)*(60+s.vy*10)*k;q.vy-=(40+s.vy*6)*k}   // Landung: Nebel stiebt nach außen und hoch
    else if(gr||Math.abs(f.vx)>3){q.vx+=f.vx*cz*k*40*dt;q.vy-=Math.abs(f.vx)*k*6*dt*60*.25}}   // Lauf/Dash: Schleppe, Nebel wird mitgeschoben und leicht aufgewirbelt
   s.air=!gr;s.vy=f.vy});
  if(boom)this.boom(boom);
  if(dt>0){this.t+=dt;this.clear=Math.max(0,this.clear-dt/2.2);const dv=Math.exp(-1.5*dt),dw=Math.exp(-2*dt);
   for(const q of P){q.vx*=dv;q.vy*=dw;q.x+=(q.sp*q.s+q.vx)*dt+ddx*LAYERS[q.L].par;q.oy+=q.vy*dt;q.vy-=q.oy*4*dt;const wr=q.r*1.7+60;if(q.x<-wr)q.x=W+wr;else if(q.x>W+wr)q.x=-wr}}   // Feder zieht aufgewirbelte Schwaden zurück auf ihre Höhe
  const T=this.tex_(),k=1-.75*this.clear,t=this.t,two=(GFX.level|0)>0;g.save();g.globalCompositeOperation='source-over';g.imageSmoothingEnabled=true;
  for(let L=0;L<3;L++){const CAP=LAYERS[L].cap;
   for(const q of P){if(q.L!==L)continue;const hw=q.r*1.3,hh=hw*.5*q.vs,x=q.x,y=q.by+dy;   // Y fix am Boden: exakt wie die Pfützen (nur die Kamera-Bodenlinie dy, KEIN Schweben, kein Aufwirbeln, kein Parallax in Y)   // Schwade: Breite 2,6 r, Höhe 1,3 r (Textur 2:1)
    if(x+hw<0||x-hw>W||y-hh>H+40||y+hh<-40)continue;
    const ef=sstep(0,1,Math.min(x+hw*.6,W-x+hw*.6)/(hw*.8)),a=q.a*k*da*ef*vfade(y-dy)*gap(L,x,t)*(.6+.4*Math.sin(t*q.br+q.ph*2.1));if(a<=.002)continue;   // gap = wanderndes Lückenmuster, Sinus = Atmen je Schwade   // weicher Fade an den Bildrändern
    if(T){const wgt=.5+.5*Math.sin(t*q.mr+q.ph),A=T[q.tint][q.ta],B=T[q.tint][(q.ta+1)%3],sw=Math.sin(t*.13+q.ph)*q.r*.16;
     // Textur A: langsam drehend/atmend, Textur B gegenläufig und seitlich versetzt -> Schwaden verziehen und morphen ineinander
     g.save();g.translate(x-sw,y);g.rotate(q.rot+Math.sin(t*.05+q.ph)*.07);g.scale(q.fl*(1+.06*Math.sin(t*.11+q.ph)),1);g.globalAlpha=Math.min(CAP,a*(two?1-wgt:1));g.drawImage(A,-hw,-hh,hw*2,hh*2);g.restore();
     if(two){g.save();g.translate(x+sw,y);g.rotate(-q.rot*.7+Math.cos(t*.07+q.ph)*.08);g.scale(-q.fl*(1.08+.07*Math.cos(t*.09+q.ph*1.3)),1);g.globalAlpha=Math.min(CAP,a*wgt);g.drawImage(B,-hw,-hh,hw*2,hh*2);g.restore()}}
    else{g.globalAlpha=Math.min(CAP,a*.5);g.fillStyle='#7f89a8';g.beginPath();g.ellipse(x,y,hw,hh,0,0,7);g.fill()}}}   // Ersatz ohne Canvas-Texturen (Tests)
  g.restore()}
}
