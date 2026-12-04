import{GFX,H,W}from'../core/config.js';
// Dynamischer, glitzernder Nachthimmel mit eigenem detailliertem Vollmond (fBm-Mondmeere & Krater),
// Sternschnuppen und mehrschichtigen Parallax-Wolken. Liegt hinter der freigestellten Startseiten-Skyline
// (assets/bg/start.webp): beim Schwenken & Hochfahren der Kamera entsteht echte 4-Ebenen-Tiefenparallaxe.
const SKY_H=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const SKY_H2=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const SKY_N2=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const a=SKY_H2(ix,iy),b=SKY_H2(ix+1,iy),c=SKY_H2(ix,iy+1),d=SKY_H2(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy};
const SKY_FBM=(x,y)=>{let v=0,a=.5,f=1;for(let i=0;i<5;i++){v+=a*SKY_N2(x*f,y*f);f*=2.05;a*=.5}return v};
const SKY_WRAP=(v,span)=>((v%span)+span)%span;
const SKY_RGB=c=>{let h=String(c||'').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');if(!/^[0-9a-f]{6}$/i.test(h))return[200,230,255];return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};

export class NightSky{
 constructor(){
  this.t=0;this.pf=null;this.moonCv=null;this.moonTried=false;this.cloudSpr=null;this.cloudTried=false;this.moonCol='#c8e6ff';this.moonGlow=1;this.shoots=[];this.nextShoot=2.2;
  // 3 glitzernde Sternen-Ebenen (Fern, Mittel, große 4-Zacken-Funkelsterne) – endlos gewrappt in X & Y
  this.stars=[];
  const cols=['#ffffff','#d8f2ff','#b4dcff','#e8ccff','#fff4da','#9ee6ff'];
  for(let i=0;i<220;i++)this.stars.push({l:0,x:SKY_H(i*3.1)*W,y:SKY_H(i*5.7)*H,r:.45+SKY_H(i*7.3)*.85,ph:SKY_H(i*11.1)*6.283,sp:1.2+SKY_H(i*13.7)*2.4,c:cols[i%cols.length],a:.35+SKY_H(i*17.9)*.5});
  for(let i=0;i<95;i++)this.stars.push({l:1,x:SKY_H(i*4.3+200)*W,y:SKY_H(i*6.9+200)*H,r:.8+SKY_H(i*8.7+200)*1.05,ph:SKY_H(i*12.3+200)*6.283,sp:1.8+SKY_H(i*15.1+200)*3.0,c:cols[(i+1)%cols.length],a:.52+SKY_H(i*19.3+200)*.44});
  for(let i=0;i<24;i++)this.stars.push({l:2,x:SKY_H(i*5.9+500)*W,y:SKY_H(i*9.1+500)*H,r:1.15+SKY_H(i*14.3+500)*1.15,ph:SKY_H(i*18.7+500)*6.283,sp:1.5+SKY_H(i*21.1+500)*2.5,c:i%3===0?'#b4f0ff':i%3===1?'#e8ceff':'#ffffff',a:.78+SKY_H(i*23.7+500)*.22});
  // 2 organische Wolken-Ebenen (hinten = hinter dem Mond, vorn = vor dem Mond-Rand & hinter der Skyline)
  const mkCloud=(i,front)=>{
   const puffs=[],n=front?10:8,baseW=front?175+SKY_H(i*7.7)*115:210+SKY_H(i*6.3)*120;
   for(let k=0;k<n;k++){const u=(k/(n-1)-.5)*2,arch=1-u*u;
    puffs.push({ox:u*baseW*.52+(SKY_H(i*13+k*3)-.5)*26,oy:-arch*(front?18:22)+(SKY_H(i*17+k*5)-.5)*14,rx:baseW*(.18+.16*arch)+SKY_H(i*23+k*7)*14,ry:(front?14:18)+arch*(front?18:22)+SKY_H(i*19+k*7)*8})}
   return{x:SKY_H(i*9.3+(front?700:300))*(W+480)-240,y:(front?170:115)+SKY_H(i*11.7+(front?700:300))*(front?120:135),sp:(front?9.2:4.6)+SKY_H(i*15.3+(front?700:300))*(front?5.5:3.5),a:(front?.84:.62)+SKY_H(i*21.9)*.16,puffs}};
  this.cloudsBack=[];for(let i=0;i<7;i++)this.cloudsBack.push(mkCloud(i,false));
  this.cloudsFront=[];for(let i=0;i<8;i++)this.cloudsFront.push(mkCloud(i,true));
 }
 setMoon(col,glow){
  if(col!=null&&/^#[0-9a-f]{6}$/i.test(col)&&col.toLowerCase()!==this.moonCol.toLowerCase()){
   this.moonCol=col;this.moonTried=false;this.moonCv=null;this.cloudTried=false;this.cloudSpr=null}
  if(glow!=null&&Number.isFinite(+glow))this.moonGlow=Math.max(0,Math.min(2.5,+glow))}
 // Realistisch texturierter Vollmond (einmalig per fBm-Noise + 3D-Kugelschattierung vorgerendert)
 moonSprite(){
  if(this.moonTried)return this.moonCv;this.moonTried=true;
  try{
   if(typeof document==='undefined')return null;
   const S=320,R=116,cx=S/2,cy=S/2,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');
   const[mr,mg0,mb]=SKY_RGB(this.moonCol);
   // Pixel-genaue Mondoberfläche (organische dunkle Mare + feiner Regolith-Staub + sanfte 3D-Kugelbeleuchtung)
   const mc=document.createElement('canvas');mc.width=mc.height=S;const mg=mc.getContext('2d'),img=mg.createImageData(S,S),d=img.data;
   const tr=.55+.45*(mr/255),tg=.55+.45*(mg0/255),tb=.55+.45*(mb/255);
   for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const dx=(x-cx)/R,dy=(y-cy)/R,rr=dx*dx+dy*dy;
    if(rr>1.02)continue;
    const dist=Math.sqrt(rr),edge=Math.max(0,Math.min(1,(1.01-dist)/.025));
    const nz=Math.sqrt(Math.max(0,1-Math.min(1,rr)));
    // Sphärisch projizierte Koordinaten -> echte gewölbte Mondmeere statt flacher Textur
    const sx=dx/(nz+.62)*2.6+4.2,sy=dy/(nz+.62)*2.6+2.7;
    const mareN=SKY_FBM(sx*.75,sy*.75),detail=SKY_FBM(sx*2.6+11,sy*2.6+7),micro=SKY_N2(sx*9+3,sy*9+5);
    // Kontrastreiche, organische dunkle Mare (Maria) wie beim echten Vollmond
    const mare=Math.max(0,Math.min(1,(mareN-.44)/.26));
    const shade=.86-.48*mare+.16*(detail-.5)+.06*(micro-.5);
    // Leichte 3D-Kugelbeleuchtung (oben-links heller) + farbiger Randglanz
    const light=.82+.22*(nz*.65-dx*.28-dy*.28),rim=Math.pow(dist,4)*.24;
    const v=Math.max(.18,Math.min(1.06,shade*light+rim));
    const idx=(y*S+x)*4;
    d[idx]=Math.min(255,Math.round(v*250*tr));
    d[idx+1]=Math.min(255,Math.round(v*250*tg));
    d[idx+2]=Math.min(255,Math.round(v*255*tb));
    d[idx+3]=Math.round(edge*255)}
   mg.putImageData(img,0,0);
   // Ein paar sehr subtile, weiche Strahlenkrater (Tycho/Copernicus-Anmutung)
   mg.save();mg.beginPath();mg.arc(cx,cy,R-1,0,6.283);mg.clip();
   for(const[kx,ky,kr,al]of[[.16,.54,9,.22],[-.38,-.06,7,.16],[.42,-.22,6,.14],[-.12,.28,5,.12]]){
    const x=cx+kx*R,y=cy+ky*R,rg=mg.createRadialGradient(x,y,1,x,y,kr*3.2);
    rg.addColorStop(0,`rgba(255,255,255,${al})`);rg.addColorStop(.35,`rgba(${mr},${mg0},${mb},${al*.45})`);rg.addColorStop(1,`rgba(${mr},${mg0},${mb},0)`);
    mg.fillStyle=rg;mg.beginPath();mg.arc(x,y,kr*3.2,0,6.283);mg.fill()}
   mg.restore();
   g.drawImage(mc,0,0);
   this.moonCv=cv;return cv
  }catch(e){return null}
 }
 // Vorgerenderte weiche Wolken-Sprites (spart ~270 Radial-Gradients pro Frame -> flüssige 60 FPS)
 cloudSprites(){
  if(this.cloudTried)return this.cloudSpr;this.cloudTried=true;
  try{
   if(typeof document==='undefined')return null;
   const[mr,mg0,mb]=SKY_RGB(this.moonCol);
   const mk=(c0,c1,c2)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,32);
    gr.addColorStop(0,c0);gr.addColorStop(.55,c1);gr.addColorStop(1,c2);x.fillStyle=gr;x.fillRect(0,0,64,64);return c};
   this.cloudSpr={rim:mk(`rgba(${mr},${mg0},${mb},1)`,`rgba(${Math.round(mr*.72)},${Math.round(mg0*.72)},${Math.round(mb*.92)},.45)`,`rgba(${Math.round(mr*.4)},${Math.round(mg0*.4)},${Math.round(mb*.75)},0)`),
    front:mk('rgba(22,25,58,.92)','rgba(13,15,40,.65)','rgba(8,8,26,0)'),
    back:mk('rgba(28,28,68,.85)','rgba(15,16,44,.55)','rgba(10,9,30,0)')};
   return this.cloudSpr}catch(e){return null}}
 drawCloud(g,cl,cx,cy,mx,my,front){
  const sp=this.cloudSprites(),gl=this.moonGlow;
  const mdx=mx-cx,mdy=my-cy,md=Math.hypot(mdx,mdy),near=Math.max(0,1-md/380);
  const lx=md>1?mdx/md:0,ly=md>1?mdy/md:-1;
  g.save();
  if(sp){
   if(near>.02&&gl>.01){g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,(.22+.36*near)*cl.a*gl);
    for(const p of cl.puffs){const rx=p.rx*1.05,ry=p.ry*1.02;g.drawImage(sp.rim,cx+p.ox+lx*5.5-rx,cy+p.oy+ly*4.5-ry,rx*2,ry*2)}
    g.globalCompositeOperation='source-over'}
   const img=front?sp.front:sp.back;g.globalAlpha=(front?.76:.58)*cl.a;
   for(const p of cl.puffs)g.drawImage(img,cx+p.ox-p.rx,cy+p.oy-p.ry,p.rx*2,p.ry*2)}
  g.restore()}
 draw(g,W0,H0,game){
  const fr=game?game.frame:0,df=this.pf==null?1:Math.max(0,Math.min(4,fr-this.pf)),dt=df/60;this.pf=fr;this.t+=dt;
  const cm=game&&game.camera,cx=cm?cm.x:W/2,cy=cm?cm.y:H/2,cz=cm?(cm.z||1):1;
  const dx=W/2-cx,dy=H/2-cy,t=this.t,lv=GFX.level|0;
  // 1) Tiefer kosmischer Nachthimmel-Gradient (wird beim Hochfahren noch tiefer & sternenklarer)
  const lift=Math.max(0,Math.min(1,dy/260));
  const bg=g.createLinearGradient(0,0,0,H0);
  bg.addColorStop(0,'#020310');
  bg.addColorStop(.32,lift>.4?'#04071d':'#070a24');
  bg.addColorStop(.68,'#100e38');
  bg.addColorStop(1,'#1d124a');
  g.fillStyle=bg;g.fillRect(0,0,W0,H0);
  // Dezente kosmische Nebel-/Aurora-Schleier (sehr tiefe Parallaxe)
  g.save();g.globalCompositeOperation='lighter';
  const neb=[[W0*.24+dx*.05+Math.sin(t*.12)*18,H0*.22+dy*.12,280,115,'rgba(84,38,235,.09)','rgba(45,100,255,.04)'],
   [W0*.76+dx*.06+Math.cos(t*.1)*22,H0*.26+dy*.14,300,125,'rgba(40,145,255,.08)','rgba(110,45,245,.04)'],
   [W0*.50+dx*.08,H0*.40+dy*.18,370,155,'rgba(120,70,255,.10)','rgba(65,175,255,.04)']];
  for(const[nx,ny,rx,ry,c0,c1]of neb){
   g.save();g.translate(nx,ny);g.scale(rx,ry);
   const ng=g.createRadialGradient(0,0,0,0,0,1);ng.addColorStop(0,c0);ng.addColorStop(.5,c1);ng.addColorStop(1,'rgba(0,0,0,0)');
   g.fillStyle=ng;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore()}
  g.restore();
  // 2) Glitzernder Sternenhimmel (3 Parallax-Schichten, endlos in X & Y gewrappt -> beim Hochfahren immer voller Sterne!)
  const parX=[.55,.62,.70],parY=[.45,.52,.60],step=lv===0?2:1;
  g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<this.stars.length;i+=step){
   const s=this.stars[i],px=parX[s.l],py=parY[s.l];
   const sx=SKY_WRAP(s.x+dx*px+t*(s.l===0?.25:s.l===1?.5:.8),W0);
   const sy=SKY_WRAP(s.y+dy*py,H0);
   const tw=.5+.5*Math.sin(t*s.sp+s.ph),glint=tw*tw,al=s.a*(.25+.75*glint);
   if(s.l<2){
    g.globalAlpha=al;g.fillStyle=s.c;g.beginPath();g.arc(sx,sy,s.r*(.75+.3*glint),0,6.283);g.fill();
    if(s.l===1&&glint>.75){g.globalAlpha=al*.22;g.beginPath();g.arc(sx,sy,s.r*2.6,0,6.283);g.fill()}}
   else{
    // Feine 4-Zacken-Glitzersterne mit weichem Lichthof
    const R=s.r*(.8+.4*glint),arm=R*(3.4+3.2*glint);
    g.globalAlpha=al*.24;g.fillStyle=s.c;g.beginPath();g.arc(sx,sy,R*3.2,0,6.283);g.fill();
    g.globalAlpha=al*.92;g.strokeStyle=s.c;g.lineWidth=.85;
    g.beginPath();g.moveTo(sx-arm,sy);g.lineTo(sx+arm,sy);g.moveTo(sx,sy-arm);g.lineTo(sx,sy+arm);g.stroke();
    g.globalAlpha=al*.42;g.lineWidth=.55;const dd=arm*.4;
    g.beginPath();g.moveTo(sx-dd,sy-dd);g.lineTo(sx+dd,sy+dd);g.moveTo(sx+dd,sy-dd);g.lineTo(sx-dd,sy+dd);g.stroke();
    g.globalAlpha=al;g.fillStyle='#ffffff';g.beginPath();g.arc(sx,sy,R*.75,0,6.283);g.fill()}}
  // Gelegentliche elegante Sternschnuppen
  if(dt>0){
   this.nextShoot-=dt;
   if(this.nextShoot<=0){this.nextShoot=3.2+Math.random()*4.0;
    const fromL=Math.random()<.5;
    this.shoots.push({x:fromL?80+Math.random()*380:500+Math.random()*380,y:16+Math.random()*170,vx:(fromL?1:-1)*(340+Math.random()*220),vy:95+Math.random()*95,age:0,life:.55+Math.random()*.35})}
   const next=[];for(const sh of this.shoots){sh.age+=dt;sh.x+=sh.vx*dt;sh.y+=sh.vy*dt;if(sh.age<sh.life)next.push(sh)}this.shoots=next}
  for(const sh of this.shoots){
   const u=sh.age/sh.life,al=Math.sin(u*Math.PI)*.9,sx=sh.x+dx*.12,sy=sh.y+dy*.18,tx=sx-sh.vx*.13,ty=sy-sh.vy*.13;
   const sg=g.createLinearGradient(sx,sy,tx,ty);sg.addColorStop(0,'rgba(255,255,255,1)');sg.addColorStop(.35,'rgba(160,232,255,.72)');sg.addColorStop(1,'rgba(120,85,255,0)');
   g.globalAlpha=al;g.strokeStyle=sg;g.lineWidth=2.0;g.lineCap='round';g.beginPath();g.moveTo(sx,sy);g.lineTo(tx,ty);g.stroke();
   g.fillStyle='#ffffff';g.beginPath();g.arc(sx,sy,1.7,0,6.283);g.fill()}
  g.restore();
  // 3) Mond-Position (dezente Parallaxe zur Skyline 1.0 -> bleibt harmonisch bei den mittleren Türmen, verschiebt sich nur sanft)
  const mx=W0*.505+dx*.78*cz,my=156+dy*.68*cz,mScale=(.98+.02*Math.min(1.25,cz))*(1+.012*Math.sin(t*.65));
  // 4) Hintere Nachtwolken (hinter dem Mond, driften ruhig vorbei)
  const span=W0+480;
  for(const cl of this.cloudsBack){
   const cx0=SKY_WRAP(cl.x+t*cl.sp+dx*.72*cz+240,span)-240,cy0=cl.y+dy*.62*cz;
   this.drawCloud(g,cl,cx0,cy0,mx,my,false)}
  // 5) Eigener leuchtender Vollmond + dynamisch einstellbare Leuchtfarbe & Leuchtkraft
  const gl=this.moonGlow,[mr,mg0,mb]=SKY_RGB(this.moonCol);
  if(gl>.01){
   g.save();g.globalCompositeOperation='lighter';
   const pulse=.92+.08*Math.sin(t*.8),rad=(195+70*Math.min(1.6,gl))*mScale;
   const aura=g.createRadialGradient(mx,my,36*mScale,mx,my,rad);
   aura.addColorStop(0,`rgba(${mr},${mg0},${mb},${Math.min(.95,.46*gl*pulse)})`);
   aura.addColorStop(.38,`rgba(${mr},${mg0},${mb},${Math.min(.65,.20*gl*pulse)})`);
   aura.addColorStop(.72,`rgba(${Math.round(mr*.65)},${Math.round(mg0*.55)},${Math.round(mb*.9)},${Math.min(.3,.06*gl)})`);
   aura.addColorStop(1,`rgba(${Math.round(mr*.4)},${Math.round(mg0*.3)},${Math.round(mb*.7)},0)`);
   g.fillStyle=aura;g.beginPath();g.arc(mx,my,rad,0,6.283);g.fill();g.restore()}
  const ms=this.moonSprite();
  if(ms){const sz=284*mScale;g.drawImage(ms,mx-sz/2,my-sz/2,sz,sz)}
  else{g.fillStyle=this.moonCol;g.beginPath();g.arc(mx,my,96*mScale,0,6.283);g.fill()}
  // 6) Vordere Nachtwolken (driften vor dem Mond-Rand & hinter der Skyline vorbei -> dezente Parallaxe zur Skyline)
  for(const cl of this.cloudsFront){
   const cx0=SKY_WRAP(cl.x+t*cl.sp+dx*.86*cz+240,span)-240,cy0=cl.y+dy*.78*cz;
   this.drawCloud(g,cl,cx0,cy0,mx,my,true)}
 }
}
