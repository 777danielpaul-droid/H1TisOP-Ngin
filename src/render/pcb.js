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
  const geo={lines,vias,pads};
  pcCache.set(key,geo);
  return geo
}
// Alter Name für den Menü-Aufruf (main.js) – identische Geometrie.
export const pcbMenuGeometry=pcbGeometry;

function pcLines(g,geo,X,Y){g.beginPath();for(const pts of geo.lines){g.moveTo(X(pts[0][0]),Y(pts[0][1]));for(let i=1;i<pts.length;i++)g.lineTo(X(pts[i][0]),Y(pts[i][1]))}g.stroke()}
function pcVias(g,geo,X,Y,r){g.beginPath();for(const[x,y]of geo.vias){g.moveTo(X(x)+r,Y(y));g.arc(X(x),Y(y),r,0,Math.PI*2)}g.fill()}
function pcPads(g,geo,X,Y){g.beginPath();for(const[x,y]of geo.pads)g.rect(X(x)-2,Y(y),4,2.2);g.fill()}

// Zeichnet das Leiterbahn-Overlay in das Paneel rect. clip() beschränkt es auf die Glasform (wie bei teslaPanel).
// flip = gespiegelte Konsole (Subject Data): Bahnen werden an der Mittelachse gespiegelt, die 45°-Winkel bleiben.
export function pcbPanel(g,rect,clip,flip=false){
  try{
    const{x,y,w,h}=rect,geo=pcbGeometry(w,h,flip?{x:w*.5,y:h*.3,rx:w*.2,ry:h*.22}:{x:w*.5,y:h*.46,rx:w*.17,ry:h*.3});
    const X=v=>x+(flip?w-v:v),Y=v=>y+v;
    g.save();clip();g.clip();
    g.lineCap='round';g.lineJoin='round';
    // Ruhezustand: hauchfein ins Glas gravierte Bahnen, nur wenige Knotenpunkte.
    g.globalAlpha=.9;
    g.strokeStyle='hsla(174, 72%, 56%, 0.3)';g.lineWidth=.65;pcLines(g,geo,X,Y);
    g.fillStyle='hsla(174, 72%, 56%, 0.38)';pcVias(g,geo,X,Y,1);pcPads(g,geo,X,Y);
    // Cursor nah? Dann lokal um seine Position das Tiffany-Blue-Leuchten (radialer Verlauf als Maske).
    const m=TESLA.mouse;
    if(m&&isFinite(m[0])&&isFinite(m[1])&&m[0]>=x&&m[0]<=x+w&&m[1]>=y&&m[1]<=y+h){
      const R=Math.max(1,PCB.glowRadius),S=Math.max(0,Math.min(2,PCB.glowStrength)),A=a=>Math.min(1,a*S),mx=m[0],my=m[1];
      const halo=g.createRadialGradient(mx,my,0,mx,my,R);
      halo.addColorStop(0,'hsla(174, 72%, 56%, 1)');
      halo.addColorStop(.35,'hsla(174, 72%, 56%, 0.85)');
      halo.addColorStop(.7,'hsla(174, 72%, 56%, 0.28)');
      halo.addColorStop(1,'hsla(174, 72%, 56%, 0)');
      const core=g.createRadialGradient(mx,my,0,mx,my,R*.82);
      core.addColorStop(0,'hsla(174, 92%, 78%, 1)');
      core.addColorStop(.4,'hsla(174, 88%, 70%, 0.8)');
      core.addColorStop(1,'hsla(174, 72%, 56%, 0)');
      g.save();g.globalCompositeOperation='lighter';
      g.shadowColor='hsla(174, 72%, 56%, 1)';g.shadowBlur=10*S;
      g.strokeStyle=halo;g.lineWidth=1.8;g.globalAlpha=A(.4);pcLines(g,geo,X,Y);
      g.shadowColor='hsla(174, 72%, 56%, 1)';g.shadowBlur=5*S;g.strokeStyle=core;g.lineWidth=.85;g.globalAlpha=A(.9);pcLines(g,geo,X,Y);
      g.shadowBlur=12*S;g.fillStyle=halo;g.globalAlpha=A(.9);pcVias(g,geo,X,Y,1.5);pcPads(g,geo,X,Y);
      g.restore();
    }
    g.restore();
  }catch(e){}
}
