// H!TisOP – Arcade-Titelanimation: zwei Blitze prallen zusammen, Schockwelle + Funken, dann der leuchtende Schriftzug.
// Port der Titelanimation (nur Blitze + Schriftzug, keine Hintergründe). Wird vom Hauptloop getaktet.
import{F_TECH,NEON_MINT}from'./fonts.js';
import{W}from'../core/config.js';

export const TITLE_TEXT='H!TisOP';
const C={approach:520,violet:'hsla(264,100%,24%,1)',violetHi:'hsla(268,100%,38%,1)',cyan:'hsla(222,100%,40%,1)',cyanHi:'hsla(218,100%,52%,1)',mint:NEON_MINT,mintHi:NEON_MINT};   // Titel: Lila -> Blau -> Mint (Mint wie die Kopfzeile/Buttons)

export class TitleFx{
 constructor(cv){this.cv=cv;this.g=cv.getContext('2d');this.running=false;this.done=false;this.w=960;this.h=540;this.last=0;this.started=0;this.reset();this.resize();addEventListener('resize',()=>this.resize(),{passive:true})}
 resize(){const r=this.cv.getBoundingClientRect();if(!r.width||!r.height)return;const d=1;this.w=r.width;this.h=r.height;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d);this.g.setTransform(d,0,0,d,0,0)}
 reset(){this.hit=false;this.particles=[];this.waves=[];this.bolts=[];this.shake=0;this.scale=0;this.alpha=0;this.flash=0;this.fk=1;this.mt=0}
 start(){this.reset();this.done=false;this.running=true;this.started=performance.now();this.last=this.started;this.resize()}
 stop(){this.running=false;this.done=false;this.cv.style.filter='';this.cv.style.opacity='';this.g.clearRect(0,0,this.w,this.h)}
 // --- Blitz-Geometrie (Midpoint Displacement) ---
 points(x1,y1,x2,y2,displace,detail=6){let p=[{x:x1,y:y1},{x:x2,y:y2}],d=displace;
  for(let i=0;i<detail;i++){const n=[];for(let j=0;j<p.length-1;j++){const a=p[j],b=p[j+1],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,o=(Math.random()-.5)*2*d;n.push(a,{x:mx-dy/l*o,y:my+dx/l*o})}n.push(p[p.length-1]);p=n;d*=.54}return p}
 bolt(p,col,glow,width=3,alpha=1){const g=this.g;if(p.length<2||alpha<=0)return;g.save();g.globalAlpha=Math.min(1,alpha*this.fk);g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)g.lineTo(p[i].x,p[i].y);
  if(width<1){g.strokeStyle=glow;g.lineWidth=width*3;g.shadowColor=glow;g.shadowBlur=9;g.stroke();g.strokeStyle='#fff';g.lineWidth=width*.9;g.shadowBlur=0;g.stroke();g.restore();return}
  g.strokeStyle=col;g.lineWidth=width*4.5;g.shadowColor=glow;g.shadowBlur=28;g.stroke();
  g.strokeStyle=glow;g.lineWidth=width*2;g.shadowBlur=14;g.stroke();
  g.strokeStyle='#fff';g.lineWidth=width*.85;g.shadowColor='#fff';g.shadowBlur=8;g.stroke();g.restore()}
 lightning(x1,y1,x2,y2,col,glow,disp=55,scale=1,alpha=1){const p=this.points(x1,y1,x2,y2,disp,6);this.bolt(p,col,glow,3.2*scale,alpha);
  for(let b=0;b<3;b++){const o=p[Math.floor(p.length*(.25+Math.random()*.5))];if(!o)continue;const a=Math.atan2(y2-y1,x2-x1)+(Math.random()-.5)*1.4,l=Math.hypot(x2-x1,y2-y1)*(.22+Math.random()*.25);this.bolt(this.points(o.x,o.y,o.x+Math.cos(a)*l,o.y+Math.sin(a)*l,disp*.45,4),col,glow,1.4*scale,alpha*.85)}}
 tip(x,y,col){const g=this.g;g.save();const q=g.createRadialGradient(x,y,1,x,y,26);q.addColorStop(0,'#fff');q.addColorStop(.35,col);q.addColorStop(1,'hsla(0,0%,0%,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,26,0,7);g.fill();g.restore()}
 // --- Titel ---
 metrics(){const g=this.g,s=Math.max(34,Math.floor(Math.min(this.w*.085,this.h*.13,82)));g.font=`italic 900 ${s}px ${F_TECH}`;return{s,w:g.measureText(TITLE_TEXT).width}}
 micro(cx,cy,n=2){const{s,w}=this.metrics();lgMicro(this,cx,cy,w,s,n)}
 title(cx,cy,t){if(this.alpha<=.01)return;const g=this.g,{s,w}=this.metrics(),pulse=.5+this.fk*.6;g.save();g.translate(cx,cy);g.scale(this.scale,this.scale);g.globalAlpha=this.alpha*Math.min(1,.62+this.fk*.4);g.font=`italic 900 ${s}px ${F_TECH}`;g.textAlign='center';g.textBaseline='middle';
  for(let d=7;d>=1;d--){g.fillStyle=d>3?'hsla(275,80%,8%,1)':'hsla(270,90%,20%,1)';g.fillText(TITLE_TEXT,d*.7,d*.9)}
  g.save();g.shadowColor=C.violet;g.shadowBlur=38*pulse;g.fillStyle='hsla(264,100%,28%,.65)';g.fillText(TITLE_TEXT,-4,0);g.shadowColor=C.cyan;g.fillStyle='hsla(222,100%,42%,.55)';g.fillText(TITLE_TEXT,4,0);g.restore();
  g.lineJoin='round';g.lineWidth=Math.max(6,s*.085);g.strokeStyle='hsla(275,70%,6%,1)';g.strokeText(TITLE_TEXT,0,0);
  const gr=g.createLinearGradient(-w*.5,-s*.4,w*.5,s*.4);gr.addColorStop(0,'hsla(268,100%,42%,1)');gr.addColorStop(.55,'hsla(218,100%,52%,1)');gr.addColorStop(1,NEON_MINT);g.fillStyle=gr;g.fillText(TITLE_TEXT,0,0);
  g.save();g.beginPath();g.rect(-w*.6,-s*.6,w*1.2,s*.56);g.clip();const bg=g.createLinearGradient(0,-s*.45,0,0);bg.addColorStop(0,'hsla(0,0%,100%,.65)');bg.addColorStop(.75,'hsla(0,0%,100%,.08)');bg.addColorStop(1,'hsla(0,0%,100%,.45)');g.fillStyle=bg;g.fillText(TITLE_TEXT,0,0);g.restore();
  const rim=g.createLinearGradient(-w*.5,0,w*.5,0);rim.addColorStop(0,'hsla(268,100%,44%,1)');rim.addColorStop(.55,'hsla(218,100%,52%,1)');rim.addColorStop(1,NEON_MINT);g.lineWidth=Math.max(1.5,s*.022);g.strokeStyle=rim;g.strokeText(TITLE_TEXT,0,0);g.restore()}
 collide(cx,cy){this.hit=true;this.shake=24;this.flash=.92;this.scale=1.48;this.alpha=1;const m=Math.max(this.w,this.h);this.waves.push({x:cx,y:cy,r:10,max:m*.55,lw:14,a:1,col:'#fff',sp:1250},{x:cx,y:cy,r:5,max:m*.45,lw:8,a:.9,col:C.violet,sp:980},{x:cx,y:cy,r:5,max:m*.48,lw:8,a:.9,col:C.cyan,sp:1100},{x:cx,y:cy,r:4,max:m*.5,lw:8,a:.9,col:NEON_MINT,sp:1200});
  for(let i=0;i<95;i++){const a=Math.random()*7,sp=140+Math.random()*780,v=Math.random()>.5;this.particles.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:1.5+Math.random()*3.5,a:1,decay:.9+Math.random()*1.4,col:i%5===0?'#fff':TC(),drag:.95})}this.micro(cx,cy,12);{const m=this.metrics();for(let i=0;i<4;i++)arcBolt(this,cx,cy,m.w,m.s)}}
 // --- Frame (vom Hauptloop aufgerufen) ---
 draw(now){if(!this.running)return;const g=this.g,dt=Math.min((now-this.last)/1000,.05),t=now/1000;if(!(dt>=0))return;this.last=now;{const sn=Math.sin(t*53)*Math.sin(t*31+1.3),rn=Math.random();this.fk=Math.max(.4,Math.min(1.15,.72+.28*sn+(rn-.5)*.45-(rn<.04?.35:0)));this.cv.style.opacity=(.78+.22*Math.min(1,this.fk)).toFixed(2)}const el=now-this.started,w=this.w,h=this.h,cx=w*.5,cy=h*.13;
 g.clearRect(0,0,w,h);
 g.save();
  if(this.shake>.2){g.translate((Math.random()-.5)*2*this.shake,(Math.random()-.5)*2*this.shake);this.shake*=Math.pow(.03,dt)}else this.shake=0;
  if(el<C.approach){const e=Math.pow(el/C.approach,1.35),lx=-40+(cx+40)*e,rx=w+40-(w+40-cx)*e,ly=cy+Math.sin(t*25)*24,ry=cy-Math.sin(t*25)*24;this.lightning(lx,ly,lx+(cx-lx)*e,cy,C.violet,C.violetHi,65,1.25,1);this.lightning(rx,ry,rx+(cx-rx)*e,cy,C.cyan,C.cyanHi,65,1.25,1);this.tip(lx+(cx-lx)*e,cy,C.violetHi);this.tip(rx+(cx-rx)*e,cy,C.cyan)}
  else{if(!this.hit)this.collide(cx,cy);const post=el-C.approach;if(post<170){const a=1-post/170;this.lightning(-20,cy,cx,cy,C.violet,C.violetHi,50,1.4,a);this.lightning(w+20,cy,cx,cy,C.cyan,C.cyanHi,50,1.4,a)}}
  for(let i=this.waves.length-1;i>=0;i--){const s=this.waves[i];s.r+=s.sp*dt;s.a-=dt*1.9;s.lw*=.96;if(s.a<=0||s.r>=s.max){this.waves.splice(i,1);continue}g.save();g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.strokeStyle=s.col;g.globalAlpha=Math.max(0,s.a*this.fk);g.lineWidth=Math.max(1,s.lw);g.shadowColor=s.col;g.shadowBlur=20;g.stroke();g.restore()}
  if(this.hit){this.scale+=(1-this.scale)*Math.min(1,dt*18);this.title(cx,cy,t);this.mt+=dt;if(this.mt>.042){this.mt=0;this.micro(cx,cy,1+Math.floor(Math.random()*4));if(Math.random()<.4){const m=this.metrics();arcBolt(this,cx,cy,m.w,m.s)}if(Math.random()<.5){const m=this.metrics(),a=Math.random()*7,sp=60+Math.random()*180;this.particles.push({x:cx+gx()*m.w*.35,y:cy+(Math.random()-.5)*m.s*.8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:1+Math.random()*2,a:1,decay:2.2+Math.random()*1.5,col:TC(),drag:.93})}}}
  for(let i=this.bolts.length-1;i>=0;i--){const b=this.bolts[i];b.life-=dt;if(b.life<=0){this.bolts.splice(i,1);continue}this.bolt(b.p,b.col,b.glow,b.w,Math.min(1,b.life/b.max*1.5))}
  if(this.particles.length>130)this.particles.splice(0,this.particles.length-130);if(this.bolts.length>40)this.bolts.splice(0,this.bolts.length-40);
  for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.vx*=p.drag;p.vy*=p.drag;p.vy+=120*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a-=p.decay*dt;if(p.a<=0){this.particles.splice(i,1);continue}g.save();g.globalAlpha=Math.max(0,p.a*this.fk);g.strokeStyle=p.col;g.lineWidth=p.size;g.lineCap='round';g.shadowColor=p.col;g.shadowBlur=5;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.022,p.y-p.vy*.022);g.stroke();g.restore()}
  if(this.flash>.01){const q=g.createRadialGradient(cx,cy,10,cx,cy,Math.max(w,h)*.65);q.addColorStop(0,`hsla(0,0%,100%,${this.flash})`);q.addColorStop(.35,`hsla(264,100%,32%,${this.flash*.65})`);q.addColorStop(.62,`hsla(222,100%,40%,${this.flash*.3})`);q.addColorStop(.85,`hsla(168,100%,74%,${this.flash*.25})`);q.addColorStop(1,'hsla(0,0%,0%,0)');g.fillStyle=q;g.fillRect(-50,-50,w+100,h+100);this.flash*=Math.pow(.015,dt)}
  g.restore()}
}

// --- Schriftzug für Menüs (Charakterauswahl usw.): spielt bei jedem Seitenwechsel (key) die Blitz-Animation ab, bleibt dann dauerhaft stehen + flackert ---
const TP=TitleFx.prototype;
const mkFx=()=>({bolts:[],parts:[],waves:[],last:0,mt:0,fk:1,g:null,key:null,t0:0,hit:false,scale:0,alpha:0,flash:0,shake:0,points:TP.points,bolt:TP.bolt,lightning:TP.lightning,tip:TP.tip});
const LG=mkFx(),LF=mkFx(),LK=mkFx(),LA=mkFx();
const gx=()=>(Math.random()+Math.random()+Math.random()-1.5)/1.5;   // Zufall mit Schwerpunkt in der Mitte (-1..1)
const TC=()=>{const r=Math.random();return r<.36?C.violetHi:r<.68?C.cyanHi:NEON_MINT};   // Funken: Lila -> Blau -> Mint
const TB=()=>{const r=Math.random();return r<.36?C.violet:r<.68?C.cyan:NEON_MINT};      // Blitze: Lila -> Blau -> Mint
function lgMicro(S,cx,cy,w,s,n,hh=s){for(let i=0;i<n;i++){const v=Math.random()>.5,sd=Math.random()<.55,sg=Math.random()<.5?-1:1,x1=cx+gx()*w*(sd?.28:.4),y1=cy+(Math.random()-.5)*hh*.92,a=sd?(sg>0?0:Math.PI)+(Math.random()-.5)*1.2:Math.random()*7,d=sd?12+Math.random()*s*.8:10+Math.random()*s*.6;S.bolts.push({p:S.points(x1,y1,x1+Math.cos(a)*d,y1+Math.sin(a)*d,d*.22,4),col:TB(),glow:TC(),life:.06+Math.random()*.09,max:.15,w:(.4+Math.random()*.35)*Math.max(.6,s/60)})}}
// Große „Ausschläge“: lange Blitze vor allem zu den Seiten, manchmal nach oben/unten, oft mit Abzweigung
function arcBolt(S,cx,cy,w,s,hh=s,lm=1){const sc=Math.max(.6,s/60),vert=Math.random()<.28,side=Math.random()<.5?-1:1,vs=Math.random()<.5?-1:1,v=vert?Math.random()>.5:side<0;let x1,y1,a,d;   // Ursprung immer außen am Rand der Schrift
 if(vert){x1=cx+(Math.random()-.5)*w*.9;y1=cy+vs*hh*(.3+Math.random()*.12);a=(vs<0?-Math.PI/2:Math.PI/2)+(Math.random()-.5)*.8;d=s*(1+Math.random()*1.6)}
 else{x1=cx+side*w*.5*(.8+Math.random()*.25);y1=cy+(Math.random()-.5)*hh*.6;a=(side>0?0:Math.PI)+(Math.random()-.5)*.7;d=s*(1.5+Math.random()*3.5)*lm}
 const p=S.points(x1,y1,x1+Math.cos(a)*d,y1+Math.sin(a)*d,d*.16,5),col=TB(),glow=TC();
 S.bolts.push({p,col,glow,life:.1+Math.random()*.14,max:.22,w:(1.5+Math.random()*1.1)*sc});
 if(Math.random()<.55){const o=p[Math.floor(p.length*(.35+Math.random()*.4))];if(o){const b=a+(Math.random()-.5)*1.5,l=d*(.25+Math.random()*.3);S.bolts.push({p:S.points(o.x,o.y,o.x+Math.cos(b)*l,o.y+Math.sin(b)*l,l*.2,4),col,glow,life:.08+Math.random()*.1,max:.2,w:sc})}}}
function runFx(S,g,cx,cy,s,key,o){
 const now=performance.now(),tn=now/1000,dt=Math.min(Math.max((now-S.last)/1000,0),.05);
 if(key!==S.key||now-S.last>400){S.key=key;S.t0=now;S.hit=false;S.bolts=[];S.parts=[];S.waves=[];S.scale=0;S.alpha=0;S.flash=0;S.shake=0;S.mt=0}
 S.last=now;S.g=g;
 const sn=Math.sin(tn*53)*Math.sin(tn*31+1.3),rn=Math.random();S.fk=Math.max(.4,Math.min(1.15,.72+.28*sn+(rn-.5)*.45-(rn<.04?.35:0)));
 const fk=S.fk,sc=s/60,el=now-S.t0,approach=o.approach;
 const wk=s+'|'+o.text;if(S.wk!==wk){g.save();g.font=`italic 900 ${s}px ${F_TECH}`;S.ww=g.measureText(o.text).width;g.restore();S.wk=wk}const w=S.ww;
 // Anflug der zwei Blitze + Einschlag
 if(el<approach){const e=Math.pow(el/approach,1.35),lx=-40+(cx+40)*e,rx=W+40-(W+40-cx)*e,ly=cy+Math.sin(tn*25)*16,ry=cy-Math.sin(tn*25)*16;
  S.lightning(lx,ly,lx+(cx-lx)*e,cy,C.violet,C.violetHi,45,1,1);S.lightning(rx,ry,rx+(cx-rx)*e,cy,C.cyan,C.cyanHi,45,1,1);S.tip(lx+(cx-lx)*e,cy,C.violetHi);S.tip(rx+(cx-rx)*e,cy,C.cyan)}
 else{if(!S.hit){S.hit=true;S.shake=8;S.flash=.9;S.scale=1.48;S.alpha=1;
   S.waves.push({x:cx,y:cy,r:8,max:380,lw:10,a:1,col:'#fff',sp:1000},{x:cx,y:cy,r:4,max:320,lw:6,a:.9,col:C.violet,sp:800},{x:cx,y:cy,r:4,max:340,lw:6,a:.9,col:C.cyan,sp:900},{x:cx,y:cy,r:4,max:350,lw:6,a:.9,col:NEON_MINT,sp:1000});
   for(let i=0;i<70;i++){const a=Math.random()*7,sp=90+Math.random()*470,v=Math.random()>.5;S.parts.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:1.2+Math.random()*2.4,a:1,decay:.9+Math.random()*1.4,col:i%5===0?'#fff':TC(),drag:.95})}
   lgMicro(S,cx,cy,w,s,10);for(let i=0;i<4;i++)arcBolt(S,cx,cy,w,s)}
  const post=el-approach;if(post<170){const a=1-post/170;S.lightning(-20,cy,cx,cy,C.violet,C.violetHi,35,1.1,a);S.lightning(W+20,cy,cx,cy,C.cyan,C.cyanHi,35,1.1,a)}}
 // Schockwellen
 for(let i=S.waves.length-1;i>=0;i--){const q=S.waves[i];q.r+=q.sp*dt;q.a-=dt*1.9;q.lw*=.96;if(q.a<=0||q.r>=q.max){S.waves.splice(i,1);continue}g.save();g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.strokeStyle=q.col;g.globalAlpha=Math.max(0,q.a*fk);g.lineWidth=Math.max(1,q.lw);g.shadowColor=q.col;g.shadowBlur=20;g.stroke();g.restore()}
 // Schriftzug (steht nach dem Einschlag dauerhaft)
 if(S.hit){S.scale+=(1-S.scale)*Math.min(1,dt*18);if(S.shake>.2)S.shake*=Math.pow(.03,dt);else S.shake=0;
  const pulse=.5+fk*.6,sx=(Math.random()-.5)*2*S.shake,sy=(Math.random()-.5)*2*S.shake;
  g.save();g.translate(cx+sx,cy+sy);g.scale(S.scale,S.scale);g.font=`italic 900 ${s}px ${F_TECH}`;g.textAlign='center';g.textBaseline='middle';g.globalAlpha=Math.min(1,.62+fk*.4);
  for(let d=7;d>=1;d--){g.fillStyle=d>3?'hsla(275,80%,8%,1)':'hsla(270,90%,20%,1)';g.fillText(o.text,d*.7*sc,d*.9*sc)}
  g.save();g.shadowColor=C.violet;g.shadowBlur=38*pulse*sc;g.fillStyle='hsla(264,100%,28%,.65)';g.fillText(o.text,-4*sc,0);g.shadowColor=C.cyan;g.fillStyle='hsla(222,100%,42%,.55)';g.fillText(o.text,4*sc,0);g.restore();
  g.lineJoin='round';g.lineWidth=Math.max(4,s*.085);g.strokeStyle='hsla(275,70%,6%,1)';g.strokeText(o.text,0,0);
  const gr=g.createLinearGradient(-w*.5,-s*.4,w*.5,s*.4);gr.addColorStop(0,'hsla(268,100%,42%,1)');gr.addColorStop(.55,'hsla(218,100%,52%,1)');gr.addColorStop(1,NEON_MINT);g.fillStyle=gr;g.fillText(o.text,0,0);
  g.save();g.beginPath();g.rect(-w*.6,-s*.6,w*1.2,s*.56);g.clip();const bg=g.createLinearGradient(0,-s*.45,0,0);bg.addColorStop(0,'hsla(0,0%,100%,.65)');bg.addColorStop(.75,'hsla(0,0%,100%,.08)');bg.addColorStop(1,'hsla(0,0%,100%,.45)');g.fillStyle=bg;g.fillText(o.text,0,0);g.restore();
  if(fk>.95){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(.5,(fk-.95)*2.5);g.fillStyle=gr;g.fillText(o.text,0,0);g.restore()}
  const rim=g.createLinearGradient(-w*.5,0,w*.5,0);rim.addColorStop(0,'hsla(268,100%,44%,1)');rim.addColorStop(.55,'hsla(218,100%,52%,1)');rim.addColorStop(1,NEON_MINT);g.lineWidth=Math.max(1.2,s*.022);g.strokeStyle=rim;g.strokeText(o.text,0,0);g.restore();
  const kf=Math.max(0,Math.min(1,1-((el-approach)-1400)/1400));   // Blitze flimmern nach dem Einschlag noch ca. 1,4 s voll weiter, klingen dann bis ca. 2,8 s aus und sind weg (danach übernehmen die Tesla-Blitze der Paneele)
  S.mt+=dt;if(kf>0&&S.mt>.045/kf){S.mt=0;lgMicro(S,cx,cy,w,s,Math.max(1,Math.round((1+Math.floor(Math.random()*4))*kf)));if(Math.random()<.4*kf)arcBolt(S,cx,cy,w,s);
   if(Math.random()<.5*kf){const a=Math.random()*7,sp=40+Math.random()*120;S.parts.push({x:cx+gx()*w*.35,y:cy+(Math.random()-.5)*s*.8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:1+Math.random()*1.4,a:1,decay:2.2+Math.random()*1.5,col:TC(),drag:.93})}}}
 for(let i=S.bolts.length-1;i>=0;i--){const b=S.bolts[i];b.life-=dt;if(b.life<=0){S.bolts.splice(i,1);continue}S.bolt(b.p,b.col,b.glow,b.w,Math.min(1,b.life/b.max*1.5))}
 if(S.parts.length>110)S.parts.splice(0,S.parts.length-110);if(S.bolts.length>40)S.bolts.splice(0,S.bolts.length-40);
 for(let i=S.parts.length-1;i>=0;i--){const q=S.parts[i],dr=q.drag||.93;q.vx*=dr;q.vy*=dr;q.vy+=80*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.a-=q.decay*dt;if(q.a<=0){S.parts.splice(i,1);continue}g.save();g.globalAlpha=Math.max(0,q.a*fk);g.strokeStyle=q.col;g.lineWidth=q.size;g.lineCap='round';g.shadowColor=q.col;g.shadowBlur=4;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.022,q.y-q.vy*.022);g.stroke();g.restore()}
 // Einschlag-Blitz
 if(S.flash>.01){const q=g.createRadialGradient(cx,cy,6,cx,cy,300);q.addColorStop(0,`hsla(0,0%,100%,${S.flash})`);q.addColorStop(.35,`hsla(264,100%,32%,${S.flash*.65})`);q.addColorStop(.62,`hsla(222,100%,40%,${S.flash*.3})`);q.addColorStop(.85,`hsla(168,100%,74%,${S.flash*.25})`);q.addColorStop(1,'hsla(0,0%,0%,0)');g.save();g.fillStyle=q;g.fillRect(cx-320,cy-320,640,640);g.restore();S.flash*=Math.pow(.015,dt)}
}
// --- Titel-Flimmern für andere Schriften (Namen, Mint-Überschriften): gleiche Formel/Frequenz wie S.fk oben, ein Wert pro Frame für alle Texte ---
let gkT=0,gkV=1;
export function glitchFk(){const now=performance.now();if(now-gkT>12){gkT=now;const tn=now/1000,sn=Math.sin(tn*53)*Math.sin(tn*31+1.3),rn=Math.random();gkV=Math.max(.4,Math.min(1.15,.72+.28*sn+(rn-.5)*.45-(rn<.04?.35:0)))}return gkV}
// Zeichnet fn() mit dem Titel-Flimmern: Deckkraft flackert wie beim Schriftzug, bei Spitzen kommt ein additiver Aufheller (Leuchten) dazu
export function glitch(g,fn){const fk=glitchFk();g.save();g.globalAlpha*=Math.min(1,.62+fk*.4);fn();
 if(fk>.95){g.globalCompositeOperation='lighter';g.globalAlpha*=Math.min(.5,(fk-.95)*2.5);fn()}
 g.restore()}
export const drawLogo=(g,cx,cy,s=42,key='')=>runFx(LG,g,cx,cy,s,key,{text:TITLE_TEXT,approach:C.approach});
export const drawFight=(g,cx,cy,s=60,key='fight')=>runFx(LF,g,cx,cy,s,key,{text:'FIGHT!',approach:233});
export const drawCount=(g,cx,cy,s=112,n=3)=>runFx(LK,g,cx,cy,s,'cd:'+n,{text:String(n),approach:130});   // Countdown-Ziffer: gleicher Look wie K.O. (jede Ziffer schlägt neu ein)
export const drawKO=(g,cx,cy,s=72,text='K.O.')=>runFx(LK,g,cx,cy,s,'ko:'+text,{text,approach:200});
// Zusatzzeilen unter dem K.O. (Gewinner, Punkte): gleicher Look/Blitz-Einschlag wie K.O. und FIGHT!, je Zeile ein eigener Zustand (i = 0..2), schlägt neu ein, sobald sich der Text ändert
const LS=[mkFx(),mkFx(),mkFx()];
export const drawLine=(g,cx,cy,s,text,i=0)=>runFx(LS[i],g,cx,cy,s,'ln'+i+':'+text,{text,approach:200});

// --- Spektakuläre reine Blitz-Aura für die Siegesanimation von H!T: Hochspannungs-Blitze, Bodeneinschläge, Verästelungen & Funken ---
// cx,cy = Körpermitte, w = Breite, hh = Körperhöhe, u = Längeneinheit, k = Einblend-Faktor 0..1
const UV_COLS=[['hsla(266,100%,48%,1)','hsla(272,100%,74%,1)'],['hsla(224,100%,52%,1)','hsla(206,100%,76%,1)'],['hsla(198,100%,52%,1)','hsla(190,100%,82%,1)'],['hsla(248,100%,54%,1)','hsla(240,100%,76%,1)']];
const uvPick=()=>UV_COLS[(Math.random()*UV_COLS.length)|0];
export function drawAuraBolts(g,cx,cy,w,hh,u,k){const S=LA,now=performance.now(),tn=now/1000,dt=Math.min(Math.max((now-S.last)/1000,0),.05);
 if(now-S.last>400){S.bolts=[];S.parts=[];S.imp=[];S.mt=0}
 if(!S.imp)S.imp=[];
 S.last=now;S.g=g;
 const surge=Math.sin(tn*6.5)>0.68?1.45:1;
 const sn=Math.sin(tn*53)*Math.sin(tn*31+1.3),rn=Math.random(),fk=Math.max(.58,Math.min(1.3,(.85+.22*sn+(rn-.5)*.38)*surge));S.fk=fk*k;
 const gy=cy+hh*.64,sc=Math.max(.7,u/60);
 const addBolt=(x1,y1,x2,y2,disp,det,wd,life,pair)=>{const[col,glow]=pair||uvPick(),p=S.points(x1,y1,x2,y2,disp,det);
  S.bolts.push({p,col,glow,life,max:life,w:wd});return{p,col,glow}};
 const addBranch=(src,ang,len,wd,life,pair)=>{if(!src||src.length<3)return;
  const o=src[Math.floor(src.length*(.24+Math.random()*.5))];if(!o)return;
  const b=ang+(Math.random()-.5)*1.5;
  addBolt(o.x,o.y,o.x+Math.cos(b)*len,o.y+Math.sin(b)*len,len*.25,4,wd,life,pair)};
 S.mt+=dt;
 if(S.mt>.018){S.mt=0;
  // 1) Viele dichte, knisternde Körper-Blitze direkt rund um H!T
  const microN=5+Math.floor(Math.random()*4*surge);
  for(let i=0;i<microN;i++){const x1=cx+gx()*w*.36,y1=cy+(Math.random()-.5)*hh*1.04,a=Math.random()*6.283,d=u*(.24+Math.random()*.64);
   addBolt(x1,y1,x1+Math.cos(a)*d,y1+Math.sin(a)*d,d*.26,4,(.55+Math.random()*.58)*sc,.05+Math.random()*.08)}
  // 2) Nur gelegentliche mittlere Ausschläge nach außen
  if(Math.random()<.26*surge){const side=Math.random()<.5?-1:1,up=Math.random()<.35,pair=uvPick();
   const x1=cx+(up?(Math.random()-.5)*w*.55:side*w*(.18+Math.random()*.22)),y1=up?cy-hh*(.25+Math.random()*.32):cy+(Math.random()-.5)*hh*.82;
   const a=up?-Math.PI/2+(Math.random()-.5)*1.0:(side>0?0:Math.PI)+(Math.random()-.5)*.95,d=u*(.75+Math.random()*.65);
   const{p}=addBolt(x1,y1,x1+Math.cos(a)*d,y1+Math.sin(a)*d,d*.22,5,(1.1+Math.random()*.75)*sc,.08+Math.random()*.1,pair);
   if(Math.random()<.55)addBranch(p,a,d*(.32+Math.random()*.28),.65*sc,.06+Math.random()*.07,pair)}
  // 3) Nur wenige, dafür wirkungsvolle richtig lange Ausschlag-Blitze
  if(Math.random()<.07*surge){const side=Math.random()<.5?-1:1,up=Math.random()<.3,pair=uvPick();
   const x1=cx+(up?(Math.random()-.5)*w*.5:side*w*(.22+Math.random()*.2)),y1=up?cy-hh*.38:cy+(Math.random()-.5)*hh*.7;
   const a=up?-Math.PI/2+(Math.random()-.5)*.85:(side>0?0:Math.PI)+(Math.random()-.5)*.85,d=u*(1.55+Math.random()*1.15);
   const{p}=addBolt(x1,y1,x1+Math.cos(a)*d,y1+Math.sin(a)*d,d*.21,5,(1.45+Math.random()*.9)*sc,.1+Math.random()*.12,pair);
   addBranch(p,a,d*(.32+Math.random()*.28),.8*sc,.07+Math.random()*.09,pair)}
  // 4) Gelegentliche Bodeneinschläge nah an der Figur
  if(Math.random()<.13*surge){const side=Math.random()<.5?-1:1,x1=cx+side*w*(.12+Math.random()*.22),y1=cy+(Math.random()-.35)*hh*.5,gx2=cx+side*(w*.28+Math.random()*u*.85),gy2=gy+(Math.random()-.5)*12,pair=uvPick();
   const{p}=addBolt(x1,y1,gx2,gy2,u*.34,5,(1.25+Math.random()*.75)*sc,.1+Math.random()*.09,pair);
   addBranch(p,Math.atan2(gy2-y1,gx2-x1),u*.5,.65*sc,.07,pair);
   S.imp.push({x:gx2,y:gy2,r:15+Math.random()*16,col:pair[1],life:.14,max:.14});
   for(let j=0;j<5;j++){const sa=-Math.PI*(.12+Math.random()*.76),sp=80+Math.random()*180;S.parts.push({x:gx2,y:gy2,vx:Math.cos(sa)*sp,vy:Math.sin(sa)*sp,size:1.1+Math.random()*1.7,a:1,decay:2.6+Math.random()*1.5,col:j%2?'#ffffff':pair[1]})}}
  // 5) Hochspannungs-Funken dicht aus der Aura
  const spN=2+Math.floor(Math.random()*3*surge);
  for(let i=0;i<spN;i++){const a=Math.random()*6.283,sp=55+Math.random()*165,pair=uvPick();
   S.parts.push({x:cx+gx()*w*.42,y:cy+(Math.random()-.5)*hh*1.02,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:1.1+Math.random()*1.8,a:1,decay:2.0+Math.random()*1.5,col:Math.random()<.34?'#ffffff':pair[1]})}}
 if(S.parts.length>95)S.parts.splice(0,S.parts.length-95);
 if(S.bolts.length>48)S.bolts.splice(0,S.bolts.length-48);
 if(S.imp.length>10)S.imp.splice(0,S.imp.length-10);
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';g.shadowBlur=0;
 for(let i=S.imp.length-1;i>=0;i--){const m=S.imp[i];m.life-=dt;if(m.life<=0){S.imp.splice(i,1);continue}
  const u0=m.life/m.max;g.save();g.translate(m.x,m.y);g.scale(1,.36);g.globalAlpha=u0*k*.95;
  const q=g.createRadialGradient(0,0,1,0,0,m.r*(1.35-.35*u0));q.addColorStop(0,'#ffffff');q.addColorStop(.38,m.col);q.addColorStop(1,'rgba(110,40,255,0)');
  g.fillStyle=q;g.beginPath();g.arc(0,0,m.r*(1.35-.35*u0),0,6.283);g.fill();g.restore()}
 // Schnelles additives Multi-Stroke-Glow (kein teures shadowBlur -> 20x schneller, flüssige 60 FPS auch mit Feuerwerk!)
 for(let i=S.bolts.length-1;i>=0;i--){const b=S.bolts[i];b.life-=dt;if(b.life<=0){S.bolts.splice(i,1);continue}
  const p=b.p;if(p.length<2)continue;const al=Math.min(1,b.life/b.max*1.65)*S.fk;
  g.beginPath();g.moveTo(p[0].x,p[0].y);for(let j=1;j<p.length;j++)g.lineTo(p[j].x,p[j].y);
  if(b.w<1){g.globalAlpha=Math.min(1,al*.55);g.strokeStyle=b.glow;g.lineWidth=b.w*3.2;g.stroke();
   g.globalAlpha=Math.min(1,al);g.strokeStyle='#fff';g.lineWidth=b.w*.9;g.stroke()}
  else{g.globalAlpha=Math.min(1,al*.24);g.strokeStyle=b.col;g.lineWidth=b.w*5.2;g.stroke();
   g.globalAlpha=Math.min(1,al*.58);g.strokeStyle=b.glow;g.lineWidth=b.w*2.3;g.stroke();
   g.globalAlpha=Math.min(1,al);g.strokeStyle='#fff';g.lineWidth=b.w*.85;g.stroke()}}
 for(let i=S.parts.length-1;i>=0;i--){const q=S.parts[i];q.vx*=.94;q.vy*=.94;q.vy+=30*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.a-=q.decay*dt;if(q.a<=0){S.parts.splice(i,1);continue}
  g.globalAlpha=Math.max(0,Math.min(1,q.a*S.fk));g.strokeStyle=q.col;g.lineWidth=q.size;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-q.vx*.028,q.y-q.vy*.028);g.stroke()}
 g.restore()}
