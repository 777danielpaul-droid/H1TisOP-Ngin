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

function pcStatic(g,geo,X,Y){ // 1) Tief im Tansanitglas gravierte Leiterbahnen: zarte Gravur-Tiefe + feine Tiffany-Cyan-Linien + präzise Ring-Vias (statisch -> als Layer gecacht)
  g.save();g.globalAlpha=.85;
  g.strokeStyle='hsla(246, 75%, 22%, 0.42)';g.lineWidth=1.5;pcLines(g,geo,v=>X(v)+.5,v=>Y(v)+.6);
  g.strokeStyle='hsla(182, 84%, 68%, 0.34)';g.lineWidth=.72;pcLines(g,geo,X,Y);
  g.strokeStyle='hsla(178, 86%, 72%, 0.50)';g.lineWidth=.7;pcVias(g,geo,X,Y,1.75,true);
  g.fillStyle='hsla(248, 82%, 14%, 0.72)';pcVias(g,geo,X,Y,1.0,false);
  g.fillStyle='hsla(180, 88%, 74%, 0.44)';pcPads(g,geo,X,Y);
  g.restore()}
function pcCursor(g,geo,X,Y,mx,my,S,R,ox,oy,w,h){ // Cursor nah? Dann lokal um seine Position das schimmernde Tiffany-Cyan-/Ultraviolett-Leuchten (als Layer je Maus-Zelle gecacht)
  const A=a=>Math.min(1,a*S);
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
  g.globalAlpha=A(1);g.fillStyle=spill;g.fillRect(ox,oy,w,h);
  g.shadowColor='hsla(176, 88%, 62%, 1)';g.shadowBlur=12*S;
  g.strokeStyle=halo;g.lineWidth=2.2;g.globalAlpha=A(.48);pcLines(g,geo,X,Y);
  g.shadowColor='hsla(176, 96%, 76%, 1)';g.shadowBlur=6*S;g.strokeStyle=core;g.lineWidth=.95;g.globalAlpha=A(.95);pcLines(g,geo,X,Y);
  g.shadowBlur=12*S;g.strokeStyle=core;g.lineWidth=1.15;g.globalAlpha=A(.95);pcVias(g,geo,X,Y,2.1,true);
  g.fillStyle=core;g.globalAlpha=A(.85);pcVias(g,geo,X,Y,1.15,false);pcPads(g,geo,X,Y);
  g.restore()}
// Layer-Cache (INP): statische Bahnen und Cursor-Leuchten einmal rendern statt jeden Frame -> danach nur noch drawImage
const pcLayerCache=new Map();
function pcLayer(key,build){
  let cv=pcLayerCache.get(key);
  if(cv){pcLayerCache.delete(key);pcLayerCache.set(key,cv);return cv}
  cv=build();pcLayerCache.set(key,cv);
  if(pcLayerCache.size>20)pcLayerCache.delete(pcLayerCache.keys().next().value);
  return cv}
// Zeichnet das Leiterbahn-Overlay in das Paneel rect. clip() beschränkt es auf die Glasform (wie bei teslaPanel).
// flip = gespiegelte Konsole (Subject Data): Bahnen werden an der Mittelachse gespiegelt, die 45°-Winkel bleiben.
export function pcbPanel(g,rect,clip,flip=false){
  try{
    const{x,y,w,h}=rect,geo=pcbGeometry(w,h,flip?{x:w*.5,y:h*.3,rx:w*.2,ry:h*.22}:{x:w*.5,y:h*.46,rx:w*.17,ry:h*.3});
    const X=v=>x+(flip?w-v:v),Y=v=>y+v,S=Math.max(0,Math.min(2,PCB.glowStrength));
    const tr=g.getTransform?g.getTransform():null,SS=tr&&tr.b===0&&tr.c===0&&tr.a>0?tr.a:0;   // 0 = rotierte Transform -> direkt zeichnen statt Layer
    const LX=v=>flip?w-v:v,LY=v=>v;
    const mk=fn=>{const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(w*SS));cv.height=Math.max(1,Math.ceil(h*SS));const c=cv.getContext('2d');c.setTransform(SS,0,0,SS,0,0);c.lineCap='round';c.lineJoin='round';fn(c);return cv};
    g.save();clip();g.clip();
    g.lineCap='round';g.lineJoin='round';
    // 1) Gravierte Leiterbahnen (statischer Layer, gecacht)
    if(SS)g.drawImage(pcLayer(`s|${w}x${h}|${flip?1:0}|${SS}`,()=>mk(c=>pcStatic(c,geo,LX,LY))),x,y,w,h);
    else pcStatic(g,geo,X,Y);
    // 2) Gelegentliches Aufblinken: immer nur EINE Leiterbahn kurz im Hover-Stil (Cyan→Violett) aufleuchten lassen, zufälliger Abstand und Dauer
    if(S>0&&geo.segs&&geo.segs.length){
      const t=(typeof performance!=='undefined'?performance.now():Date.now())/1000;
      let bl=geo._blink;
      if(!bl)bl=geo._blink={next:t+.2+Math.random()*.8,seg:-1,t0:0,dur:0,vio:false};
      if(bl.seg<0&&t>=bl.next){
        const cand=[];geo.segs.forEach((s,i)=>{if(s.tot>90)cand.push(i)});
        if(cand.length){bl.seg=cand[(Math.random()*cand.length)|0];bl.t0=t;bl.dur=.55+Math.random()*.5;bl.vio=Math.random()<.35}
      }
      if(bl.seg>=0){
        const k=(t-bl.t0)/bl.dur;
        if(k>=1){bl.seg=-1;bl.next=t+.35+Math.random()*1.2}
        else{
          const seg=geo.segs[bl.seg],a=Math.sin(k*Math.PI),pts=seg.pts;
          const halo=bl.vio?'hsla(258, 86%, 68%, ':'hsla(188, 92%, 64%, ',core=bl.vio?'hsla(266, 95%, 74%, ':'hsla(178, 96%, 76%, ';
          g.save();g.globalCompositeOperation='lighter';g.beginPath();
          g.moveTo(X(pts[0][0]),Y(pts[0][1]));for(let i=1;i<pts.length;i++)g.lineTo(X(pts[i][0]),Y(pts[i][1]));
          g.shadowColor='hsla(176, 88%, 62%, 1)';g.shadowBlur=12*S*a;g.strokeStyle=halo+(.48*a*S)+')';g.lineWidth=2.2;g.stroke();
          g.shadowColor='hsla(176, 96%, 76%, 1)';g.shadowBlur=6*S*a;g.strokeStyle=core+(.95*a*S)+')';g.lineWidth=.95;g.stroke();
          g.restore();
        }
      }
    }
    // 3) Cursor nah? Dann lokal um seine Position das schimmernde Tiffany-Cyan-/Ultraviolett-Leuchten (Layer je Maus-Zelle gecacht, 8px-Raster)
    const m=TESLA.mouse;
    if(m&&isFinite(m[0])&&isFinite(m[1])&&m[0]>=x&&m[0]<=x+w&&m[1]>=y&&m[1]<=y+h){
      const R=Math.max(1,PCB.glowRadius),mx=m[0],my=m[1];
      if(SS){
        const cell=`${Math.round((mx-x)/8)}:${Math.round((my-y)/8)}`;
        g.save();g.globalCompositeOperation='lighter';
        g.drawImage(pcLayer(`c|${w}x${h}|${flip?1:0}|${SS}|${cell}|${S}`,()=>mk(c=>pcCursor(c,geo,LX,LY,mx-x,my-y,S,R,0,0,w,h))),x,y,w,h);
        g.restore();
      }else pcCursor(g,geo,X,Y,mx,my,S,R,x,y,w,h);
    }
    g.restore();
  }catch(e){}
}
