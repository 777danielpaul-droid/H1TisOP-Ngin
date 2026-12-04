import{GFX,GROUND,H,W}from'../core/config.js';
// Regen im Vordergrund (Gegenstück zu Renderer.petals/heaps, Bildschirmraum, hinter dem HUD): schräg fallende Tropfen, die unten in 7 Pfützen landen (Ringwellen, Pfützen wachsen).
// Spezialattacke eines Kämpfers (gleiche Erkennung wie bei den Blättern): alle Pfützen spritzen in Angriffsrichtung weg, schrumpfen und füllen sich danach wieder; ein kurzer Windstoß fegt den Regen mit.
// Dazu Tropfen auf der Kameralinse: setzen sich hier und da aufs Bild, rollen nach einer Weile ruckelnd nach unten, ziehen eine feuchte Spur und lösen sich auf; Spezialattacken schlagen ein paar neue an.
// Außerdem kleine Spritzer an den Füßen bei Landung, Lauf und Dash. Zustand liegt in der Instanz; dt kommt aus game.frame (steht im Pausenmenü still).
const RAIN_PUD=[60,190,330,470,610,760,890],RAIN_WMAX=80,RAIN_WMIN=5,RAIN_CAP_SP=460,RAIN_CAP_RP=70,RAINR=Math.random;
export class Rain{
 constructor(){this.d=[];this.rp=[];this.sp=[];this.pud=RAIN_PUD.map((x,i)=>({x:x+(i*37%23)-11,w:RAIN_WMAX*(.55+.1*(i%3)),y:H-13-(i*13%9)}));   // beim Start schon nass, damit die erste Spezialattacke sofort spritzt
  this.pf=null;this.pm=[];this.fs=[];this.gust=0;this.dy=0;this.dx=0;this.pdy=null;this.pdx=null;this.lens=[];this.la=0}
 drop(init){return{x:RAINR()*(W+240)-120,y:init?RAINR()*H:-RAINR()*50-10,d:.35+RAINR()*.65,ly:H-46+(.35+RAINR()*.65)*38+RAINR()*6}}
 ripple(x,y,r){if(this.rp.length<RAIN_CAP_RP)this.rp.push({x,y,a:0,life:.45+RAINR()*.35,r})}   // x/y relativ zur Welt-Bodenlage (camDx/dy werden beim Zeichnen addiert)
 splash(x,y,vx,vy,die,gy,nr){if(this.sp.length<RAIN_CAP_SP)this.sp.push({x,y,vx,vy,a:0,die,gy,nr})}
 burst(x,y,n,dir){for(let k=0;k<n;k++)this.splash(x+(RAINR()-.5)*18,y-1,dir*(40+RAINR()*140)+(RAINR()-.5)*120,-(60+RAINR()*160),.35+RAINR()*.3,y+2,1)}
 // Linsentropfen: sitzt erst still (hold), rollt dann los (Stop-and-go, größere Tropfen schneller), schrumpft beim Rollen deutlich schneller und hinterlässt eine Spur (tr = x, y, Radius)
 lensDrop(){this.lens.push({x:20+RAINR()*(W-40),y:10+RAINR()*H*.7,r:1.6+RAINR()*2.4,a:0,hold:.4+RAINR()*1.8,life:6+RAINR()*4,vy:0,st:0,stall:false,tr:[]})}
 wrapP(x){const s=W+160;return(((x+80)%s)+s)%s-80}
 // Spezialattacke: Pfützen spritzen in Blickrichtung des Angreifers weg
 boom(dir){const dy=this.dy,dx=this.dx;for(const p of this.pud){const px=this.wrapP(p.x+dx),n=Math.min(34,Math.round(p.w*.5));
   for(let k=0;k<n;k++)this.splash(px+(RAINR()-.5)*p.w*1.6,p.y+dy,dir*(150+RAINR()*520)+(RAINR()-.5)*150,-(120+RAINR()*520),.9+RAINR()*.9,p.y+dy+RAINR()*6,0);
   p.w=Math.max(RAIN_WMIN,p.w*.25)}this.gust=dir;for(let k=0;k<3&&this.lens.length<this.lc+4;k++)this.lensDrop()}
 draw(g,game,oy=0,amt=1){const fr=game.frame,df=this.pf==null?1:Math.max(0,Math.min(4,fr-this.pf)),dt=df/60,cm=game.camera,cz=cm?(cm.z||1):1;this.pf=fr;
  const lv=Math.max(0,Math.min(2,GFX.level|0)),N=Math.round([60,105,150][lv]*amt),wm=RAIN_WMAX*Math.min(1.15,.5+.5*amt);this.lc=Math.max(1,Math.round([4,8,12][lv]*amt));   // amt = Regler Regenmenge: mehr/weniger Tropfen, Linsentropfen und größere/kleinere Pfützen
  while(this.d.length<N)this.d.push(this.drop(true));if(this.d.length>N)this.d.length=N;
  const dy=this.dy=cm?(GROUND-cm.y)*cz+H/2-GROUND:0,camDx=this.dx=cm?(W/2-cm.x)*cz:0;   // Pfützen, Ringwellen & Tropfen exakt 1:1 mit der Welt-Bodenlinie gekoppelt
  const ddy=this.pdy==null?0:dy-this.pdy,ddx=this.pdx==null?0:camDx-this.pdx;this.pdy=dy;this.pdx=camDx;
  let boom=0;game.fighters.forEach((f,i)=>{const m=f.move&&f.moves&&f.moves[f.moveName],sp=m&&m.special?m:null;if(sp&&this.pm[i]!==sp)boom=f.facing<0?-1:1;this.pm[i]=sp;
   if(!cm||f.dead>0)return;const s=this.fs[i]||(this.fs[i]={air:false,vy:0,n:0}),gr=f.grounded,P=cm.toScreen(f.x,f.floor),X=P[0],Y=P[1]+oy;   // Füße in Bildschirmkoordinaten
   if(gr&&s.air&&s.vy>5)this.burst(X,Y,Math.min(14,Math.round(4+s.vy*.6)),0);else if(gr&&Math.abs(f.vx)>3&&++s.n%4===0)this.burst(X,Y,2,-Math.sign(f.vx));
   s.air=!gr;s.vy=f.vy});
  if(boom)this.boom(boom);
  if(dt>0){this.gust*=Math.exp(-2.2*dt);
   for(const q of this.d){q.y+=(480+q.d*620)*dt;q.x+=(-60*q.d+this.gust*900*q.d)*dt;if(q.x<-130)q.x+=W+260;else if(q.x>W+130)q.x-=W+260;
    const gy=q.ly+dy;
    if(q.y>=Math.min(H+40,gy)){if(gy<=H+30){let b=null,bd=1e9;for(const p of this.pud){const e=Math.abs(this.wrapP(p.x+camDx)-q.x);if(e<bd){bd=e;b=p}}if(b&&bd<130)b.w=Math.min(wm,b.w+.2);
      this.ripple(q.x-camDx,q.ly,4+q.d*10);if(RAINR()<.35)this.splash(q.x,gy,(RAINR()-.5)*60,-(60+RAINR()*90),.5,gy+2,1)}
     q.y=-RAINR()*40-10;q.x=RAINR()*(W+240)-120}}
   this.la+=dt*.7*amt;if(this.la>=1){this.la=0;if(this.lens.length<this.lc)this.lensDrop()}
   for(const l of this.lens){l.a+=dt;if(l.a<=l.hold)continue;l.st-=dt;if(l.st<=0){l.st=.26+RAINR()*.7;l.stall=!l.stall&&RAINR()<.22}
    const target=22+l.r*10;   // kleinere Tropfen rollen langsamer, aber deutlich weiter
    l.vy=l.stall?l.vy*Math.exp(-7*dt):Math.min(target,l.vy+target*1.5*dt);
    l.y+=l.vy*dt;l.x+=Math.sin(l.a*4.5+l.r)*(1.2+l.r*.6)*dt;   // feines Schlenkern, wird mit dem Tropfen kleiner
    l.r-=dt*(.18+l.r*.14)+l.vy*dt*.004;   // schrumpft erst zum Ende hin - der Tropfen bleibt lange sichtbar
    if(l.r<=.5)continue;
    const t=l.tr,e=t[t.length-1];if(!e||l.y-e[1]>2){t.push([l.x,l.y,l.r]);if(t.length>60)t.shift()}}
   this.lens=this.lens.filter(l=>l.a<l.life&&l.y<H+10&&l.r>.5)
   for(const p of this.pud)p.w=Math.min(wm,p.w+.5*dt);   // Pfützen füllen sich auch ohne Treffer langsam wieder
   for(const r of this.rp)r.a+=dt;this.rp=this.rp.filter(r=>r.a<r.life);
   const out=[];for(const s of this.sp){s.a+=dt;s.vy+=980*dt;s.vx*=1-.8*dt;s.x+=s.vx*dt+ddx;s.y+=s.vy*dt+ddy;s.gy+=ddy;
    if(s.vy>0&&s.y>=s.gy){if(!s.nr)this.ripple(s.x-camDx,s.gy-dy,3+RAINR()*4);continue}if(s.a>s.die||s.x<-80||s.x>W+80||s.y>H+180)continue;out.push(s)}this.sp=out}
  g.save();g.lineCap='round';
  // fallende Tropfen in 3 Tiefenstufen (je ein Pfad): weit = dünn + blass, nah = dicker + deckender
  for(let b=0;b<3;b++){g.beginPath();for(const q of this.d){if((q.d<.55?0:q.d<.8?1:2)!==b)continue;const vy=480+q.d*620,vx=-60*q.d+this.gust*900*q.d,k=.016+q.d*.014;g.moveTo(q.x,q.y);g.lineTo(q.x-vx*k,q.y-vy*k)}
   g.strokeStyle=b?'#cfeaff':'#9cc4f0';g.lineWidth=.8+b*.5;g.globalAlpha=.16+b*.14;g.stroke()}
  // Pfützen
  for(const p of this.pud){const px=this.wrapP(p.x+camDx),rx=p.w,ry=rx*.2+.8,y=p.y+dy;if(y>H+40||y<-30)continue;g.globalAlpha=.3;g.fillStyle='#3f86e0';g.beginPath();g.ellipse(px,y,rx,ry,0,0,7);g.fill();
   g.globalAlpha=.14;g.fillStyle='#aee4ff';g.beginPath();g.ellipse(px-rx*.15,y-ry*.2,rx*.6,ry*.5,0,0,7);g.fill();
   g.globalAlpha=.3;g.strokeStyle='#cdeaff';g.lineWidth=1;g.beginPath();g.ellipse(px,y,rx,ry,0,0,7);g.stroke()}
  // Ringwellen
  g.strokeStyle='#d6efff';g.lineWidth=.9;for(const r of this.rp){const rxp=this.wrapP(r.x+camDx),ryp=r.y+dy;if(ryp>H+40||ryp<-30)continue;const k=r.a/r.life,rx=r.r*(.3+k);g.globalAlpha=(1-k)*.5;g.beginPath();g.ellipse(rxp,ryp,rx,rx*.28,0,0,7);g.stroke()}
  // Spritzer (aufgewirbelte Tropfen): kurze Striche entlang der Flugrichtung
  g.strokeStyle='#c4e6ff';g.lineWidth=1.3;for(const s of this.sp){g.globalAlpha=s.a>s.die-.25?Math.max(0,(s.die-s.a)/.25)*.85:.85;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x-s.vx*.02,s.y-s.vy*.02);g.stroke()}
  // Linsentropfen: Spur (3 Abschnitte, nach oben hin blasser) + Tropfen mit Rand und Glanzpunkt
  g.lineCap='round';g.lineJoin='round';for(const l of this.lens){const f=Math.min(1,l.a/.3,(l.life-l.a)/1.2,(l.r-.5)/.5),t=l.tr;
   if(t.length>1)for(let c=0;c<3;c++){const i0=Math.floor(t.length*c/3),i1=Math.min(t.length,Math.ceil(t.length*(c+1)/3)+1);if(i1-i0<2)continue;const rr=((t[i0][2]||l.r)+(t[i1-1][2]||l.r))/2;g.globalAlpha=[.06,.12,.19][c]*f;g.strokeStyle='#cfe6ff';g.lineWidth=Math.max(.5,rr*[.35,.55,.75][c]);g.beginPath();g.moveTo(t[i0][0],t[i0][1]);for(let i=i0+1;i<i1;i++)g.lineTo(t[i][0],t[i][1]);g.stroke()}
   g.globalAlpha=.2*f;g.fillStyle='#bfdcff';g.beginPath();g.arc(l.x,l.y,l.r,0,7);g.fill();g.globalAlpha=.5*f;g.strokeStyle='#e6f3ff';g.lineWidth=.8;g.stroke();
   g.globalAlpha=.75*f;g.fillStyle='#fff';g.beginPath();g.arc(l.x-l.r*.3,l.y-l.r*.35,Math.max(.5,l.r*.28),0,7);g.fill()}
  g.restore()}
}
