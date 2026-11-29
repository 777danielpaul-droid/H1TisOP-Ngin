// H!TisOP – Arcade-Titelanimation: zwei Blitze prallen zusammen, Schockwelle + Funken, dann der leuchtende Schriftzug.
// Port der Titelanimation (nur Blitze + Schriftzug, keine Hintergründe). Wird vom Hauptloop getaktet.
import{F_TECH}from'./fonts.js';

export const TITLE_TEXT='H!TisOP';
const C={approach:520,violet:'hsla(282,100%,64%,1)',violetHi:'hsla(286,100%,78%,1)',cyan:'hsla(187,100%,48%,1)',cyanHi:'hsla(196,100%,66%,1)'};

export class TitleFx{
 constructor(cv){this.cv=cv;this.g=cv.getContext('2d');this.running=false;this.done=false;this.w=960;this.h=540;this.last=0;this.started=0;this.reset();this.resize();addEventListener('resize',()=>this.resize(),{passive:true})}
 resize(){const r=this.cv.getBoundingClientRect();if(!r.width||!r.height)return;const d=1;this.w=r.width;this.h=r.height;this.cv.width=Math.round(r.width*d);this.cv.height=Math.round(r.height*d);this.g.setTransform(d,0,0,d,0,0)}
 reset(){this.hit=false;this.particles=[];this.waves=[];this.bolts=[];this.shake=0;this.scale=0;this.alpha=0;this.flash=0}
 start(){this.reset();this.done=false;this.running=true;this.started=performance.now();this.last=this.started;this.resize()}
 stop(){this.running=false;this.done=false;this.g.clearRect(0,0,this.w,this.h)}
 // --- Blitz-Geometrie (Midpoint Displacement) ---
 points(x1,y1,x2,y2,displace,detail=6){let p=[{x:x1,y:y1},{x:x2,y:y2}],d=displace;
  for(let i=0;i<detail;i++){const n=[];for(let j=0;j<p.length-1;j++){const a=p[j],b=p[j+1],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,o=(Math.random()-.5)*2*d;n.push(a,{x:mx-dy/l*o,y:my+dx/l*o})}n.push(p[p.length-1]);p=n;d*=.54}return p}
 bolt(p,col,glow,width=3,alpha=1){const g=this.g;if(p.length<2||alpha<=0)return;g.save();g.globalAlpha=alpha;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)g.lineTo(p[i].x,p[i].y);
  g.strokeStyle=col;g.lineWidth=width*4.5;g.shadowColor=glow;g.shadowBlur=28;g.stroke();
  g.strokeStyle=glow;g.lineWidth=width*2;g.shadowBlur=14;g.stroke();
  g.strokeStyle='#fff';g.lineWidth=width*.85;g.shadowColor='#fff';g.shadowBlur=8;g.stroke();g.restore()}
 lightning(x1,y1,x2,y2,col,glow,disp=55,scale=1,alpha=1){const p=this.points(x1,y1,x2,y2,disp,6);this.bolt(p,col,glow,3.2*scale,alpha);
  for(let b=0;b<3;b++){const o=p[Math.floor(p.length*(.25+Math.random()*.5))];if(!o)continue;const a=Math.atan2(y2-y1,x2-x1)+(Math.random()-.5)*1.4,l=Math.hypot(x2-x1,y2-y1)*(.22+Math.random()*.25);this.bolt(this.points(o.x,o.y,o.x+Math.cos(a)*l,o.y+Math.sin(a)*l,disp*.45,4),col,glow,1.4*scale,alpha*.85)}}
 tip(x,y,col){const g=this.g;g.save();const q=g.createRadialGradient(x,y,1,x,y,26);q.addColorStop(0,'#fff');q.addColorStop(.35,col);q.addColorStop(1,'hsla(0,0%,0%,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,26,0,7);g.fill();g.restore()}
 // --- Titel ---
 metrics(){const g=this.g,s=Math.max(34,Math.floor(Math.min(this.w*.085,this.h*.13,82)));g.font=`italic 900 ${s}px ${F_TECH}`;return{s,w:g.measureText(TITLE_TEXT).width}}
 micro(cx,cy,n=2){const{s,w}=this.metrics();for(let i=0;i<n;i++){const v=Math.random()>.5,x1=cx+(Math.random()-.5)*w*1.04,y1=cy+(Math.random()-.5)*s*.92,a=Math.random()*7,d=35+Math.random()*s*.95;this.bolts.push({p:this.points(x1,y1,x1+Math.cos(a)*d,y1+Math.sin(a)*d,16,4),col:v?C.violet:C.cyan,glow:v?C.violetHi:C.cyanHi,life:.08+Math.random()*.11,max:.18,w:1.1+Math.random()*.9})}}
 title(cx,cy,t){if(this.alpha<=.01)return;const g=this.g,{s,w}=this.metrics(),pulse=.85+Math.sin(t*8)*.15;g.save();g.translate(cx,cy);g.scale(this.scale,this.scale);g.globalAlpha=this.alpha;g.font=`italic 900 ${s}px ${F_TECH}`;g.textAlign='center';g.textBaseline='middle';
  for(let d=7;d>=1;d--){g.fillStyle=d>3?'hsla(275,80%,8%,1)':'hsla(270,90%,20%,1)';g.fillText(TITLE_TEXT,d*1.4,d*1.8)}
  g.save();g.shadowColor=C.violet;g.shadowBlur=38*pulse;g.fillStyle='hsla(282,100%,65%,.45)';g.fillText(TITLE_TEXT,-4,0);g.shadowColor=C.cyan;g.fillStyle='hsla(187,100%,48%,.45)';g.fillText(TITLE_TEXT,4,0);g.restore();
  g.lineJoin='round';g.lineWidth=Math.max(6,s*.085);g.strokeStyle='hsla(275,70%,6%,1)';g.strokeText(TITLE_TEXT,0,0);
  const gr=g.createLinearGradient(-w*.5,-s*.4,w*.5,s*.4);gr.addColorStop(0,'hsla(285,100%,80%,1)');gr.addColorStop(.38,C.violet);gr.addColorStop(.5,'#fff');gr.addColorStop(.62,'hsla(198,100%,65%,1)');gr.addColorStop(1,C.cyan);g.fillStyle=gr;g.fillText(TITLE_TEXT,0,0);
  g.save();g.beginPath();g.rect(-w*.6,-s*.6,w*1.2,s*.56);g.clip();const bg=g.createLinearGradient(0,-s*.45,0,0);bg.addColorStop(0,'hsla(0,0%,100%,.65)');bg.addColorStop(.75,'hsla(0,0%,100%,.08)');bg.addColorStop(1,'hsla(0,0%,100%,.45)');g.fillStyle=bg;g.fillText(TITLE_TEXT,0,0);g.restore();
  const rim=g.createLinearGradient(-w*.5,0,w*.5,0);rim.addColorStop(0,'hsla(295,100%,78%,1)');rim.addColorStop(.5,'#fff');rim.addColorStop(1,'hsla(188,100%,60%,1)');g.lineWidth=Math.max(1.5,s*.022);g.strokeStyle=rim;g.strokeText(TITLE_TEXT,0,0);g.restore()}
 collide(cx,cy){this.hit=true;this.shake=24;this.flash=.92;this.scale=1.48;this.alpha=1;const m=Math.max(this.w,this.h);this.waves.push({x:cx,y:cy,r:10,max:m*.55,lw:14,a:1,col:'#fff',sp:1250},{x:cx,y:cy,r:5,max:m*.45,lw:8,a:.9,col:C.violet,sp:980},{x:cx,y:cy,r:5,max:m*.48,lw:8,a:.9,col:C.cyan,sp:1100});
  for(let i=0;i<95;i++){const a=Math.random()*7,sp=140+Math.random()*780,v=Math.random()>.5;this.particles.push({x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:1.5+Math.random()*3.5,a:1,decay:.9+Math.random()*1.4,col:i%5===0?'#fff':(v?C.violetHi:C.cyan),drag:.95})}this.micro(cx,cy,12)}
 // --- Frame (vom Hauptloop aufgerufen) ---
 draw(now){if(!this.running)return;const g=this.g,dt=Math.min((now-this.last)/1000,.05),t=now/1000;if(!(dt>=0))return;this.last=now;const el=now-this.started,w=this.w,h=this.h,cx=w*.5,cy=h*.13;
 g.clearRect(0,0,w,h);
 g.save();
  if(this.shake>.2){g.translate((Math.random()-.5)*2*this.shake,(Math.random()-.5)*2*this.shake);this.shake*=Math.pow(.03,dt)}else this.shake=0;
  if(el<C.approach){const e=Math.pow(el/C.approach,1.35),lx=-40+(cx+40)*e,rx=w+40-(w+40-cx)*e,ly=cy+Math.sin(t*25)*24,ry=cy-Math.sin(t*25)*24;this.lightning(lx,ly,lx+(cx-lx)*e,cy,C.violet,C.violetHi,65,1.25,1);this.lightning(rx,ry,rx+(cx-rx)*e,cy,C.cyan,C.cyanHi,65,1.25,1);this.tip(lx+(cx-lx)*e,cy,C.violetHi);this.tip(rx+(cx-rx)*e,cy,C.cyan)}
  else{if(!this.hit)this.collide(cx,cy);const post=el-C.approach;if(post<170){const a=1-post/170;this.lightning(-20,cy,cx,cy,C.violet,C.violetHi,50,1.4,a);this.lightning(w+20,cy,cx,cy,C.cyan,C.cyanHi,50,1.4,a)}}
  for(let i=this.waves.length-1;i>=0;i--){const s=this.waves[i];s.r+=s.sp*dt;s.a-=dt*1.9;s.lw*=.96;if(s.a<=0||s.r>=s.max){this.waves.splice(i,1);continue}g.save();g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.strokeStyle=s.col;g.globalAlpha=Math.max(0,s.a);g.lineWidth=Math.max(1,s.lw);g.shadowColor=s.col;g.shadowBlur=20;g.stroke();g.restore()}
  if(this.hit){this.scale+=(1-this.scale)*Math.min(1,dt*18);this.title(cx,cy,t)}
  for(let i=this.bolts.length-1;i>=0;i--){const b=this.bolts[i];b.life-=dt;if(b.life<=0){this.bolts.splice(i,1);continue}this.bolt(b.p,b.col,b.glow,b.w,Math.min(1,b.life/b.max*1.5))}
  for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.vx*=p.drag;p.vy*=p.drag;p.vy+=120*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a-=p.decay*dt;if(p.a<=0){this.particles.splice(i,1);continue}g.save();g.globalAlpha=Math.max(0,p.a);g.strokeStyle=p.col;g.lineWidth=p.size;g.lineCap='round';g.shadowColor=p.col;g.shadowBlur=10;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.022,p.y-p.vy*.022);g.stroke();g.restore()}
  if(this.flash>.01){const q=g.createRadialGradient(cx,cy,10,cx,cy,Math.max(w,h)*.65);q.addColorStop(0,`hsla(0,0%,100%,${this.flash})`);q.addColorStop(.35,`hsla(282,100%,75%,${this.flash*.65})`);q.addColorStop(.7,`hsla(187,100%,50%,${this.flash*.25})`);q.addColorStop(1,'hsla(0,0%,0%,0)');g.fillStyle=q;g.fillRect(-50,-50,w+100,h+100);this.flash*=Math.pow(.015,dt)}
  g.restore()}
}
