// Tesla-/Plasmakugel-Effekt im Inneren der großen Glaspaneele (Combatant Bay, Profil-Konsole, Shop-Deck).
// Blitze im Stil der Titelanimation (titlefx.js): feines Midpoint-Displacement, Violett bzw. Blau mit weichem Schein, nur eine hauchdünne helle Seele.
// Jeder Blitz wird einmal erzeugt, steht kurz (ca. 0,15–0,45 s) und verlischt, danach kommt nach einer Pause der nächste (niedrige Frequenz, kein Dauer-Flimmern).
// Ist der Cursor im Paneel, schießen die meisten zu ihm (wie ein Finger auf der Plasmakugel), sonst (oder bei Touch) züngeln sie in zufällige Richtungen. Ist der Cursor außerhalb, neigen sich einige in seine Richtung.
// Optional org=[x,y]: Ursprung der Blitze (z. B. innerer Paneelrand) statt Paneelmitte; dann zeigen die Blitze in den Halbraum zum Paneel und können über die ganze Breite reichen.
// Gezeichnet wird hinter den Karten (Aufruf direkt nach dem Glas, vor den Karten), rein additiv und auf die Paneelform beschnitten. Keine Spiellogik.
export const TESLA={mouse:null};   // main.js setzt hier die Mausposition in logischen Koordinaten (960x540) bzw. null
const TS_BOLTS=12,TS_V=['hsla(266,100%,40%,1)','hsla(268,100%,58%,1)','hsl(270,100%,90%)'],TS_B=['hsla(222,100%,46%,1)','hsla(218,100%,62%,1)','hsl(214,100%,90%)'];   // je Blitz: [Außen, Schein, Seele]; wie die Titel-Blitze Violett bzw. Blau
const tsR=Math.random,tsInst=new Map();
function tsJag(x0,y0,x1,y1,rough,iters){let p=[[x0,y0],[x1,y1]],off=rough;
 for(let it=0;it<iters;it++){const o=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,d=(tsR()-.5)*off;o.push([(a[0]+b[0])/2-dy/L*d,(a[1]+b[1])/2+dx/L*d],b)}p=o;off*=.54}
 return p}
class TeslaBall{
 constructor(){this.b=[];for(let i=0;i<TS_BOLTS;i++)this.b.push({geo:null,age:0,life:1,wait:tsR()*50});this.lt=-9}
 step(rect,t,m,org){
  if(t-this.lt<2)return;const dt=Math.min(6,t-this.lt);this.lt=t;
  const cx=org?org[0]:rect.x+rect.w/2,cy=org?org[1]:rect.y+rect.h/2,R=org?rect.w*.92:Math.min(rect.w,rect.h)*.5,mg=34,face=org?Math.atan2(rect.y+rect.h/2-cy,rect.x+rect.w/2-cx):0;
  const inside=!!m&&m[0]>=rect.x-mg&&m[0]<=rect.x+rect.w+mg&&m[1]>=rect.y-mg&&m[1]<=rect.y+rect.h+mg,pc=inside?.86:m?.34:0;
  for(const b of this.b){
   if(b.geo){b.age+=dt;if(b.age>=b.life)b.geo=null}
   if(b.geo)continue;
   b.wait-=dt;if(b.wait>0)continue;   // Pause zwischen zwei Blitzen
   const mode=tsR()<pc?'cur':'rnd',ang=org?face+(tsR()-.5)*1.7:tsR()*6.283,len=org?(tsR()<.45?.82+tsR()*.3:.3+tsR()*.5):.3+tsR()*.65,sc=(tsR()-.5)*2;
   let ex,ey;
   if(mode==='cur'&&m){
    if(inside){ex=m[0]+sc*12;ey=m[1]+(tsR()-.5)*24}   // Blitz trifft den Cursor (leichte Streuung)
    else{const a=Math.atan2(m[1]-cy,m[0]-cx)+sc*.4,L=Math.min(Math.hypot(m[0]-cx,m[1]-cy),R*1.5);ex=cx+Math.cos(a)*L;ey=cy+Math.sin(a)*L}   // Cursor außerhalb: Blitz neigt sich in seine Richtung
   }else{ex=cx+Math.cos(ang)*R*len*1.15;ey=cy+Math.sin(ang)*R*len*1.15}
   const L=Math.hypot(ex-cx,ey-cy),pts=tsJag(cx,cy,ex,ey,Math.min(70,L*.16),L>300?7:6),o={pts,br:null,hit:mode==='cur'&&inside,v:tsR()<.5};
   if(pts.length>8&&tsR()<.55){const s=pts[(pts.length*(.3+tsR()*.4))|0],a=Math.atan2(ey-cy,ex-cx)+(tsR()<.5?-1:1)*(.5+tsR()*.7),bl=L*(.2+tsR()*.25);o.br=tsJag(s[0],s[1],s[0]+Math.cos(a)*bl,s[1]+Math.sin(a)*bl,bl*.2,5)}
   b.geo=o;b.age=0;b.life=9+tsR()*18;b.wait=3+tsR()*28;
  }
 }
 draw(g,rect,t,m,org){
  const cx=org?org[0]:rect.x+rect.w/2,cy=org?org[1]:rect.y+rect.h/2,pul=.85+.15*Math.sin(t*.09),r=Math.min(rect.w,rect.h)*.13;
  g.save();g.globalCompositeOperation='lighter';
  // Kern der Kugel: weicher violett-blauer Schein
  let gr=g.createRadialGradient(cx,cy,0,cx,cy,r*2.6);gr.addColorStop(0,`rgba(170,140,255,${.3*pul})`);gr.addColorStop(.25,`rgba(110,84,255,${.2*pul})`);gr.addColorStop(1,'rgba(70,56,230,0)');g.fillStyle=gr;g.fillRect(cx-r*2.6,cy-r*2.6,r*5.2,r*5.2);
  g.lineJoin='round';g.lineCap='round';let hits=0;
  for(const b of this.b){const o=b.geo;if(!o)continue;if(o.hit)hits++;
   const f=1-b.age/b.life,fl=.78+.22*Math.sin(t*1.3+b.life*9)+(tsR()-.5)*.18,al=Math.max(0,Math.min(1,f*1.2*fl)),C=o.v?TS_V:TS_B;
   for(const[p,k]of o.br?[[o.pts,1],[o.br,.7]]:[[o.pts,1]]){
    g.beginPath();g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);
    g.strokeStyle=C[0];g.shadowColor=C[1];g.shadowBlur=16;g.lineWidth=4*k;g.globalAlpha=al*.3;g.stroke();    // breiter, weicher Schein in Violett/Blau
    g.strokeStyle=C[1];g.shadowBlur=8;g.lineWidth=1.7*k;g.globalAlpha=al*.7;g.stroke();                       // farbiger Hauptstrahl
    g.strokeStyle=C[2];g.shadowBlur=0;g.lineWidth=.5*k;g.globalAlpha=al*.8;g.stroke()}                        // hauchdünne helle Seele
  }
  g.shadowBlur=0;
  // Einschlagpunkt am Cursor: kleiner heller Fleck, wenn Blitze ihn erreichen
  if(hits&&m){const h=Math.min(1,hits/2),rr=24+hits*2;g.globalAlpha=1;gr=g.createRadialGradient(m[0],m[1],0,m[0],m[1],rr);gr.addColorStop(0,`rgba(200,185,255,${.36*h})`);gr.addColorStop(.4,`rgba(130,110,255,${.16*h})`);gr.addColorStop(1,'rgba(90,70,255,0)');g.fillStyle=gr;g.fillRect(m[0]-rr,m[1]-rr,rr*2,rr*2)}
  g.restore()}
}
// Zeichnet die Kugel in das Paneel rect {x,y,w,h}; clip() legt den Umriss des Paneels als Pfad fest (z. B. hud.kChamfer). Jedes Paneel hat seine eigene Kugel (Schlüssel = Lage).
export function teslaPanel(g,rect,clip,org){   // org (optional) = [x,y] Ursprung der Blitze, sonst Paneelmitte
 try{const t=(typeof performance!=='undefined'?performance.now():Date.now())/16.667,key=rect.x+','+rect.y+','+rect.w+','+rect.h;
  let b=tsInst.get(key);if(!b){b=new TeslaBall();tsInst.set(key,b)}
  const m=TESLA.mouse&&isFinite(TESLA.mouse[0])?TESLA.mouse:null;
  b.step(rect,t,m,org);
  g.save();clip();g.clip();b.draw(g,rect,t,m,org);g.restore()}catch(e){}}
