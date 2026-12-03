// Leiterbahn-Effekt (45°-PCB-Traces mit Vias) für die Combatant Bay und die Subject-Data-Konsole.
// Rein visuelles Overlay: keine eigenen Mouse-/Touch-Handler (entspricht pointer-events:none), der Cursor wird
// aus TESLA.mouse übernommen (logische 960x540-Koordinaten, gesetzt in main.js). Gezeichnet wird direkt nach dem
// Glas (siehe select.js consoleFrame) und damit hinter Figuren, Texten, Karteninhalten und Controls.
// Modus: 'pcb' = Leiterbahnen (Default beim Laden), 'tesla' = bestehender Blitz-Effekt.
import{TESLA}from'./tesla.js';

export const PCB={mode:'pcb',glowRadius:175,glowStrength:1};   // Default: Leiterbahn; Leuchtradius 175px, Stärke 100%
export function setPcbMode(m){PCB.mode=m==='tesla'?'tesla':'pcb'}

// Geometrie in Paneel-Koordinaten (460 x 394, wie BAY/PNL in select.js). Alle Schrägen sind exakte 45°-Segmente.
// Jede Bahn läuft horizontal und wechselt über 45°-Diagonalen (|dx| = |dy|) die Ebene.
const PC_TRACES=[
  'M 0 44 L 92 44 L 124 76 L 236 76 L 260 52 L 344 52',
  'M 0 60 L 80 60 L 108 88 L 214 88 L 238 112 L 320 112',
  'M 0 76 L 68 76 L 92 100 L 178 100 L 202 76 L 286 76',
  'M 18 112 L 66 112 L 92 138 L 156 138 L 180 162 L 254 162',
  'M 0 138 L 84 138 L 116 170 L 204 170 L 230 196 L 320 196',
  'M 0 154 L 72 154 L 100 182 L 214 182 L 240 208 L 338 208',
  'M 0 170 L 60 170 L 86 196 L 154 196 L 180 222 L 250 222',
  'M 0 214 L 78 214 L 108 244 L 196 244 L 222 218 L 312 218',
  'M 0 230 L 66 230 L 94 258 L 180 258 L 206 284 L 296 284',
  'M 0 246 L 54 246 L 80 272 L 152 272 L 178 298 L 244 298',
  'M 0 268 L 92 268 L 124 236 L 210 236 L 236 262 L 330 262',
  'M 24 320 L 92 320 L 120 292 L 206 292 L 232 318 L 322 318',
  'M 0 348 L 86 348 L 118 316 L 200 316 L 226 342 L 314 342',
  'M 0 364 L 72 364 L 98 338 L 170 338 L 196 364 L 282 364',
  'M 46 44 L 46 112 L 74 140 L 74 178',
  'M 236 76 L 236 138 L 210 164',
  'M 204 170 L 204 214 L 232 242',
  'M 108 244 L 108 268 L 132 292',
  'M 320 196 L 320 262 L 296 286'
];
// Zentrale Verbindungsbrücken zwischen linker und rechter Platinenhälfte.
const PC_BRIDGES=[
  'M 344 52 L 364 72 L 386 72',
  'M 320 112 L 342 134 L 368 134',
  'M 320 196 L 344 220 L 370 220',
  'M 338 208 L 360 186 L 384 186',
  'M 312 218 L 336 242 L 360 242',
  'M 330 262 L 352 240 L 376 240',
  'M 296 284 L 320 308 L 346 308',
  'M 322 318 L 344 296 L 370 296',
  'M 314 342 L 336 320 L 360 320',
  'M 282 364 L 304 342 L 328 342'
];
const PC_VIAS=[
  [92,44],[236,76],[260,52],[344,52],[80,60],[214,88],[238,112],[320,112],[68,76],[178,100],[202,76],[286,76],
  [66,112],[156,138],[180,162],[254,162],[84,138],[204,170],[230,196],[320,196],[72,154],[214,182],[240,208],[338,208],
  [60,170],[154,196],[180,222],[250,222],[78,214],[196,244],[222,218],[312,218],[66,230],[180,258],[206,284],[296,284],
  [54,246],[152,272],[178,298],[244,298],[92,268],[210,236],[236,262],[330,262],[92,320],[206,292],[232,318],[322,318],
  [86,348],[200,316],[226,342],[314,342],[72,364],[170,338],[196,364],[282,364],[74,178],[210,164],[232,242],[132,292],
  [296,286],[364,72],[386,72],[342,134],[368,134],[344,220],[370,220],[360,186],[384,186],[336,242],[360,242],[352,240],
  [376,240],[320,308],[346,308],[344,296],[370,296],[336,320],[360,320],[304,342],[328,342]
];
const PC_PADS=[[124,76],[108,88],[116,170],[100,182],[108,244],[94,258],[120,292],[118,316]];

const pcParse=d=>{const out=[],re=/([ML])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g;let m;while((m=re.exec(d)))out.push([+m[2],+m[3]]);return out};
const pcMirror=pts=>pts.map(([x,y])=>[460-x,y]);
const PC_PATHS=[...PC_TRACES.map(pcParse),...PC_TRACES.map(d=>pcMirror(pcParse(d))),...PC_BRIDGES.map(pcParse)];
const PC_ALL_VIAS=[...PC_VIAS,...PC_VIAS.map(([x,y])=>[460-x,y])];
const PC_ALL_PADS=[...PC_PADS,...PC_PADS.map(([x,y])=>[460-x,y])];

function pcStroke(g,X,Y,off){g.beginPath();for(const pts of PC_PATHS){g.moveTo(X(pts[0][0]),Y(pts[0][1],off));for(let i=1;i<pts.length;i++)g.lineTo(X(pts[i][0]),Y(pts[i][1],off))}g.stroke()}
function pcVias(g,X,Y,r,off){g.beginPath();for(const[x,y]of PC_ALL_VIAS){g.moveTo(X(x)+r,Y(y,off));g.arc(X(x),Y(y,off),r,0,Math.PI*2)}g.fill()}
function pcPads(g,X,Y,off){g.beginPath();for(const[x,y]of PC_ALL_PADS)g.rect(X(x)-3,Y(y,off),6,3.5);g.fill()}

// Leiterbahn-Geometrie für das DOM-Menü (SVG, Pixelkoordinaten des Panels). Alle Diagonalen sind exakte 45°-Segmente (|dx| = |dy|).
// Deterministisch (fester Seed), damit das Netz beim Öffnen/Größenändern stabil bleibt.
export function pcbMenuGeometry(w,h){
  const paths=[],vias=[];
  let seed=0x9e3779b9;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const rows=Math.max(4,Math.ceil((h-8)/56));
  for(let r=0;r<rows;r++){
    let x=r%2?-34:-62,y=20+r*56,d=`M ${x} ${y}`;
    while(x<w+50){
      x+=52+rnd()*110;d+=` L ${x.toFixed(1)} ${y}`;vias.push([x,y]);
      const dy=(rnd()<.5?-1:1)*(14+rnd()*24),dx=Math.abs(dy);
      if(x+dx<w+70&&y+dy>10&&y+dy<h-10){x+=dx;y+=dy;d+=` L ${x.toFixed(1)} ${y.toFixed(1)}`;vias.push([x,y])}
    }
    paths.push(d)}
  // Querverbindungen zwischen benachbarten Ebenen, ebenfalls 45°.
  for(let r=0;r<rows-1;r+=2){const y=20+r*56,x=96+rnd()*Math.max(40,w-200),q=x+56;
   if(q<w-20){paths.push(`M ${x.toFixed(1)} ${y.toFixed(1)} L ${q.toFixed(1)} ${(y+56).toFixed(1)}`);vias.push([x,y],[q,y+56])}}
  return{paths,vias}
}

// Zeichnet das Leiterbahn-Overlay in das Paneel rect. clip() beschränkt es auf die Glasform (wie bei teslaPanel).
// flip = gespiegelte Konsole (Subject Data): Bahnen werden an der Mittelachse gespiegelt, die 45°-Winkel bleiben.
export function pcbPanel(g,rect,clip,flip=false){
  try{
    const{x,y,w,h}=rect,s=w/460,tiles=Math.max(1,Math.ceil(h/(394*s)));   // gleichmäßige Skalierung -> 45°-Winkel bleiben auch in den schmalen Hälften erhalten
    const X=v=>x+(flip?460-v:v)*s,Y=(v,off)=>y+v*s+off;
    g.save();clip();g.clip();
    g.lineCap='round';g.lineJoin='round';
    // Ruhezustand: dezent ins Glas lasergravierte Bahnen, Knotenpunkte und Mikro-Pads.
    g.globalAlpha=.9;
    for(let k=0;k<tiles;k++){const off=k*394*s;
      g.strokeStyle='hsla(174, 72%, 56%, 0.24)';g.lineWidth=.9;pcStroke(g,X,Y,off);
      g.fillStyle='hsla(174, 72%, 56%, 0.3)';pcVias(g,X,Y,1.6,off);pcPads(g,X,Y,off)}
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
      for(let k=0;k<tiles;k++){const off=k*394*s;
        g.shadowColor='hsla(174, 72%, 56%, 1)';g.shadowBlur=12*S;
        g.strokeStyle=halo;g.lineWidth=3.1;g.globalAlpha=A(.42);pcStroke(g,X,Y,off);
        g.shadowBlur=6*S;g.strokeStyle=core;g.lineWidth=1.35;g.globalAlpha=A(.92);pcStroke(g,X,Y,off);
        g.shadowBlur=14*S;g.fillStyle=halo;g.globalAlpha=A(.9);pcVias(g,X,Y,2.6,off);pcPads(g,X,Y,off)}
      g.restore();
    }
    g.restore();
  }catch(e){}
}
