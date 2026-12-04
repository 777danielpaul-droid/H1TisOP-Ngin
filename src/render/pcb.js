// Leiterbahn-Effekt (feine 45°-PCB-Traces mit wenigen Vias) für Combatant Bay, Subject Data, Shop-Deck und das M-Menü.
// Rein visuelles Overlay: keine eigenen Mouse-/Touch-Handler (entspricht pointer-events:none), der Cursor kommt
// aus TESLA.mouse (logische 960x540-Koordinaten, gesetzt in main.js). Gezeichnet direkt nach dem Glas und damit
// hinter Figuren, Texten, Karteninhalten und Controls.
// Modus: 'pcb' = Leiterbahnen (Default beim Laden), 'tesla' = bestehender Blitz-Effekt.
import{TESLA}from'./tesla.js';

export const PCB={mode:'pcb',glowRadius:175,glowStrength:1};   // Default: Leiterbahn; Leuchtradius 175px, Stärke 100%
export function setPcbMode(m){PCB.mode=m==='tesla'?'tesla':'pcb'}

// Ein gemeinsames, feines Muster für ALLE Flächen: parallele Bahnen in engen Bändern, kleine 45°-Versätze,
// nur wenige Vias und keine Querverbindungen zwischen den Bändern -> kaum Kreuzungen. Deterministisch + gecacht.
const pcCache=new Map();
export function pcbGeometry(w,h,target){
  const W=Math.max(1,Math.round(w)),H=Math.max(1,Math.round(h));
  // Ziel = „Chip“ in der Mitte (bei der Bay die ausgewählte Spielerkarte). Traces aus allen vier Richtungen laufen darauf zu.
  const cx=target&&isFinite(target.x)?target.x:W*.5,cy=target&&isFinite(target.y)?target.y:H*.5;
  const rx=target&&isFinite(target.rx)?target.rx:Math.min(76,W*.17),ry=target&&isFinite(target.ry)?target.ry:Math.min(68,H*.19);
  const key=[W,H,cx|0,cy|0,rx|0,ry|0].join('x');
  if(pcCache.has(key))return pcCache.get(key);
  const lines=[],vias=[],pads=[];
  let seed=0x9e3779b9;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const add=(pts,vis)=>{lines.push(pts);for(const i of vis||[])vias.push(pts[i])};
  const L=()=>10+rnd()*18;   // kurzer gerader Abschnitt vor dem Ziel

  // Zulauf von links und rechts: horizontal anreichen, 45° eindrehen, kurz gerade auf den Chip zu.
  for(let y=-10;y<H+10;y+=27){
    const dir=y<cy?1:-1,d0=Math.min(ry-6,Math.abs(y-cy)*.45+8);
    const d=Math.max(2,Math.min(d0,cy-ry-12)),yy=clamp(y+dir*d,cy-ry+5,cy+ry-5),x1=cx-rx-d-L();
    if(x1>4)add([[-18,y],[x1,y],[x1+d,yy],[cx-rx,yy]],[1,2,3]);
    const d2=Math.max(2,Math.min(d0,W-(cx+rx)-12)),y2=clamp(y+dir*d2,cy-ry+5,cy+ry-5),x2=cx+rx+d2+L();
    if(x2<W-4)add([[W+18,y],[x2,y],[x2-d2,y2],[cx+rx,y2]],[1,2,3]);
  }
  // Zulauf von oben und unten, gespiegelt.
  for(let x=-10;x<W+10;x+=29){
    const dir=x<cx?1:-1,d0=Math.min(rx-6,Math.abs(x-cx)*.45+8);
    const d=Math.max(2,Math.min(d0,cx-rx-12)),xx=clamp(x+dir*d,cx-rx+5,cx+rx-5),y1=cy-ry-d-L();
    if(y1>4)add([[x,-18],[x,y1],[xx,cy-ry-L()],[xx,cy-ry]],[1,2,3]);
    const d2=Math.max(2,Math.min(d0,W-(cx+rx)-12)),x2=clamp(x+dir*d2,cx-rx+5,cx+rx-5),y2=cy+ry+d2+L();
    if(y2<H-4)add([[x,H+18],[x,y2],[x2,cy+ry+L()],[x2,cy+ry]],[1,2,3]);
  }
  // Ein paar Querbusse erzeugen das Netz – wenige, bewusst gesetzte Kreuzungen, kein dichtes Gewirr.
  for(const f of[.16,.5,.84]){
    const y=8+f*(H-16);if(Math.abs(y-cy)<ry+12)continue;
    add([[-14,y],[W*.33,y],[W*.33+18,y+18],[cx-rx-6,y+18],[cx-rx-6,y+2]],[1,2]);
    add([[W+14,y],[W*.7,y],[W*.7-18,y-18],[cx+rx+6,y-18],[cx+rx+6,y-2]],[1,2])}
  for(const f of[.2,.8]){
    const x=8+f*(W-16);if(Math.abs(x-cx)<rx+12)continue;
    add([[x,-14],[x,H*.4],[x+16,H*.4+16],[x+16,cy-ry-6],[x+2,cy-ry-6]],[1,2]);
    add([[x,H+14],[x,H*.6],[x-16,H*.6-16],[x-16,cy+ry+6],[x-2,cy+ry+6]],[1,2])}
  const segs=lines.map(pts=>{const ds=[0];let tot=0;for(let i=1;i<pts.length;i++){tot+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);ds.push(tot)}return{pts,ds,tot}});
  const geo={lines,vias,pads,segs};
  pcCache.set(key,geo);
  return geo
}
// Alter Name für den Menü-Aufruf (main.js) – identische Geometrie.
export const pcbMenuGeometry=pcbGeometry;

function pcLines(g,geo,X,Y){g.beginPath();for(const pts of geo.lines){g.moveTo(X(pts[0][0]),Y(pts[0][1]));for(let i=1;i<pts.length;i++)g.lineTo(X(pts[i][0]),Y(pts[i][1]))}g.stroke()}
function pcVias(g,geo,X,Y,r,ring=false){g.beginPath();for(const[x,y]of geo.vias){const px=X(x),py=Y(y);g.moveTo(px+r,py);g.arc(px,py,r,0,Math.PI*2)}if(ring)g.stroke();else g.fill()}
function pcPads(g,geo,X,Y){g.beginPath();for(const[x,y]of geo.pads)g.rect(X(x)-2,Y(y),4,2.2);g.fill()}
function pcAt(seg,d){const{pts,ds,tot}=seg;if(d<=0)return pts[0];if(d>=tot)return pts[pts.length-1];
  for(let i=1;i<ds.length;i++){if(d<=ds[i]){const u=(d-ds[i-1])/Math.max(.001,ds[i]-ds[i-1]);return[pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u]}}
  return pts[pts.length-1]}
function pcPulse(g,seg,d0,d1,X,Y){const{pts,ds,tot}=seg;const a=Math.max(0,d0),b=Math.min(tot,d1);if(b<=a+.5)return null;
  const p0=pcAt(seg,a),p1=pcAt(seg,b);g.beginPath();g.moveTo(X(p0[0]),Y(p0[1]));
  for(let i=1;i<ds.length-1;i++)if(ds[i]>a&&ds[i]<b)g.lineTo(X(pts[i][0]),Y(pts[i][1]));
  g.lineTo(X(p1[0]),Y(p1[1]));g.stroke();return p1}

// Zeichnet das Leiterbahn-Overlay in das Paneel rect. clip() beschränkt es auf die Glasform (wie bei teslaPanel).
// flip = gespiegelte Konsole (Subject Data): Bahnen werden an der Mittelachse gespiegelt, die 45°-Winkel bleiben.
export function pcbPanel(g,rect,clip,flip=false){
  try{
    const{x,y,w,h}=rect,geo=pcbGeometry(w,h,flip?{x:w*.5,y:h*.3,rx:w*.2,ry:h*.22}:{x:w*.5,y:h*.46,rx:w*.17,ry:h*.3});
    const X=v=>x+(flip?w-v:v),Y=v=>y+v,S=Math.max(0,Math.min(2,PCB.glowStrength));
    const now=(typeof performance!=='undefined'?performance.now():Date.now())/1000;
    g.save();clip();g.clip();
    g.lineCap='round';g.lineJoin='round';
    // 1) Tief im Tansanitglas gravierte Leiterbahnen: zarte Gravur-Tiefe + feine Tiffany-Cyan-Linien + präzise Ring-Vias
    g.globalAlpha=.85;
    g.strokeStyle='hsla(246, 75%, 22%, 0.42)';g.lineWidth=1.5;pcLines(g,geo,v=>X(v)+.5,v=>Y(v)+.6);
    g.strokeStyle='hsla(182, 84%, 68%, 0.34)';g.lineWidth=.72;pcLines(g,geo,X,Y);
    g.strokeStyle='hsla(178, 86%, 72%, 0.50)';g.lineWidth=.7;pcVias(g,geo,X,Y,1.75,true);
    g.fillStyle='hsla(248, 82%, 14%, 0.72)';pcVias(g,geo,X,Y,1.0,false);
    g.fillStyle='hsla(180, 88%, 74%, 0.44)';pcPads(g,geo,X,Y);
    // 2) Lebendige Datenimpulse, die sanft über einzelne Leiterbahnen zum zentralen Chip fließen
    if(S>0&&geo.segs&&geo.segs.length){
      const n=geo.segs.length,cnt=Math.min(9,Math.max(4,Math.round(n/7)));
      g.save();g.globalCompositeOperation='lighter';
      for(let k=0;k<cnt;k++){
        const idx=(k*7+(flip?3:1))%n,seg=geo.segs[idx];if(!seg||seg.tot<24)continue;
        const spd=58+(k%4)*18,span=seg.tot+95,head=((now*spd+k*53+(flip?29:0))%span),tail=head-36;
        const vio=k%3===1,c1=vio?'hsla(266, 95%, 74%, ':'hsla(176, 96%, 74%, ',c2=vio?'hsla(262, 100%, 62%, ':'hsla(188, 100%, 64%, ';
        g.strokeStyle=c2+(0.32*Math.min(1.2,S))+')';g.lineWidth=2.4;pcPulse(g,seg,tail,head,X,Y);
        g.strokeStyle=c1+(0.78*Math.min(1.2,S))+')';g.lineWidth=.95;const tip=pcPulse(g,seg,tail+10,head,X,Y);
        if(tip){const tx=X(tip[0]),ty=Y(tip[1]),rg=g.createRadialGradient(tx,ty,0,tx,ty,7);
          rg.addColorStop(0,'rgba(255,255,255,.95)');rg.addColorStop(.4,c1+'0.55)');rg.addColorStop(1,c2+'0)');
          g.globalAlpha=Math.min(1,.75*S);g.fillStyle=rg;g.beginPath();g.arc(tx,ty,7,0,6.283);g.fill();g.globalAlpha=1}
      }
      g.restore();
    }
    // 3) Cursor nah? Dann lokal um seine Position das schimmernde Tiffany-Cyan-/Ultraviolett-Leuchten
    const m=TESLA.mouse;
    if(m&&isFinite(m[0])&&isFinite(m[1])&&m[0]>=x&&m[0]<=x+w&&m[1]>=y&&m[1]<=y+h){
      const R=Math.max(1,PCB.glowRadius),A=a=>Math.min(1,a*S),mx=m[0],my=m[1];
      const spill=g.createRadialGradient(mx,my,0,mx,my,R*1.15);
      spill.addColorStop(0,'hsla(182, 92%, 70%, 0.14)');
      spill.addColorStop(.45,'hsla(256, 88%, 66%, 0.08)');
      spill.addColorStop(1,'hsla(256, 88%, 50%, 0)');
      const halo=g.createRadialGradient(mx,my,0,mx,my,R);
      halo.addColorStop(0,'hsla(176, 94%, 72%, 1)');
      halo.addColorStop(.32,'hsla(188, 92%, 64%, 0.88)');
      halo.addColorStop(.68,'hsla(258, 86%, 68%, 0.34)');
      halo.addColorStop(1,'hsla(258, 86%, 60%, 0)');
      const core=g.createRadialGradient(mx,my,0,mx,my,R*.82);
      core.addColorStop(0,'hsla(174, 100%, 90%, 1)');
      core.addColorStop(.38,'hsla(178, 96%, 76%, 0.88)');
      core.addColorStop(.75,'hsla(210, 92%, 72%, 0.35)');
      core.addColorStop(1,'hsla(250, 84%, 64%, 0)');
      g.save();g.globalCompositeOperation='lighter';
      g.globalAlpha=A(1);g.fillStyle=spill;g.fillRect(x,y,w,h);
      g.shadowColor='hsla(176, 88%, 62%, 1)';g.shadowBlur=12*S;
      g.strokeStyle=halo;g.lineWidth=2.2;g.globalAlpha=A(.48);pcLines(g,geo,X,Y);
      g.shadowColor='hsla(176, 96%, 76%, 1)';g.shadowBlur=6*S;g.strokeStyle=core;g.lineWidth=.95;g.globalAlpha=A(.95);pcLines(g,geo,X,Y);
      g.shadowBlur=12*S;g.strokeStyle=core;g.lineWidth=1.15;g.globalAlpha=A(.95);pcVias(g,geo,X,Y,2.1,true);
      g.fillStyle=core;g.globalAlpha=A(.85);pcVias(g,geo,X,Y,1.15,false);pcPads(g,geo,X,Y);
      g.restore();
    }
    g.restore();
  }catch(e){}
}
