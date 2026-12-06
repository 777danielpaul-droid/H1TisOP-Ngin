/* ============================================================================
   UI-KIT – isoliert, modular, wiederverwendbar
   ----------------------------------------------------------------------------
   Keine Imports, keine Spiel-Variablen, kein DOM-Zugriff. Alles wird über
   Argumente übergeben (Canvas-Context, Hud-Primitives, Boxen, Farben).
   Einzige optionale Erweiterung: uiSetConsoleFx() – damit kann die Umgebung
   Leiterbahn-/Tesla-Effekte in die Konsole einhängen, ohne dass dieses Modul
   davon abhängt. Ohne Registrierung zeichnet uiConsole trotzdem sauberes Glas.

   Verwendet von: Charakterwahl, Canvas-Menü, Editor, Shop, Slots, Booster,
   Story-Dialog. Jedes Menü sieht dadurch identisch aus.
   ============================================================================ */

export const UI_TINT=.64;          // Deckkraft der Tansanit-Tönung großer Konsolen
export const UI_R=18;              // Standard-Eckenabschnitt
export const UI_COL='#7fe8ff';     // Standard-Kristallfarbe
export const UI_TECH='Orbitron,"Bebas Neue",Impact,"Arial Narrow",sans-serif';
export const UI_MINT='hsl(168,100%,74%)';
export const UI_MINT_GLOW='hsla(168,100%,62%,.5)';

let consoleFx=null;                // optional: (g,box,clip,flip)=>void
export const uiSetConsoleFx=fn=>{consoleFx=typeof fn==='function'?fn:null};

const mixHex=(c,k)=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return c;const n=parseInt(m[1],16),f=v=>Math.round(v+(255-v)*k);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};

// Leichtes Glitch-Flackern (unabhängig von titlefx.js).
export const uiGlitch=(g,fn)=>{const k=Math.sin(performance.now()*.053)*.5+.5;
 const a=g.globalAlpha;g.save();g.globalAlpha=a*Math.min(1,.62+k*.4);fn();
 if(k>.95){g.globalCompositeOperation='lighter';g.globalAlpha=a*Math.min(.5,(k-.95)*2.5);fn()}g.restore()};

// Achteck: alle vier Ecken abgeschnitten (Profil der Auswahlkarten).
export function uiCut(g,x,y,w,h,c=UI_R){
 c=Math.max(2,Math.min(c,w/2,h/2));g.beginPath();
 g.moveTo(x+c,y);g.lineTo(x+w-c,y);g.lineTo(x+w,y+c);g.lineTo(x+w,y+h-c);
 g.lineTo(x+w-c,y+h);g.lineTo(x+c,y+h);g.lineTo(x,y+h-c);g.lineTo(x,y+c);g.closePath()}

// Neutrales Liquid-Glass (Smokey-Karten): unscharfer Hintergrund, rauchiges Dunkel + doppelter Rand (Innenlinie mit Lila-Blau-Gradient, Karte selbst bleibt neutral rauchig).
export function uiLiquid(g,hud,box,corner=14,flip=false,al=1,cutAll=false){
 const{x,y,w,h}=box;g.save();g.globalAlpha*=al;
 const cp=cutAll?(G,X,Y,WW,HH,C)=>uiCut(G,X,Y,WW,HH,C):(G,X,Y,WW,HH,C)=>hud.kChamfer(G,X,Y,WW,HH,C,flip);
 hud.backdropBlur(g,x,y,w,h,corner,flip,16,()=>cp(g,x,y,w,h,corner),.85);
 g.save();cp(g,x,y,w,h,corner);g.clip();const sm=g.createLinearGradient(0,y,0,y+h);
 sm.addColorStop(0,'rgba(6,6,10,.10)');sm.addColorStop(1,'rgba(2,2,6,.18)');g.fillStyle=sm;g.fillRect(x,y,w,h);g.restore();
 const ig=g.createLinearGradient(x,y,x+w,y+h);
 ig.addColorStop(0,'rgba(176,108,255,.78)');ig.addColorStop(.5,'rgba(104,136,255,.72)');ig.addColorStop(1,'rgba(90,218,255,.78)');
 hud.crystalEdge(g,x,y,w,h,corner,ig,{sheen:false,inner:true,bevel:false,outer:true,rimAlpha:.92});g.restore()}

// Tansanit-Glaskonsole: Farbschleier + geschliffene Kristallkante.
export function uiGlass(g,hud,box,col=UI_COL,al=1,corner=UI_R,flip=false,useBlur=true,accent=true,cutAll=false,tint=1){
 const{x,y,w,h}=box;g.save();g.globalAlpha*=al;
 const cp=cutAll?(G,X,Y,WW,HH,C)=>uiCut(G,X,Y,WW,HH,C):(G,X,Y,WW,HH,C)=>hud.kChamfer(G,X,Y,WW,HH,C,flip);
 if(useBlur)hud.backdropBlur(g,x,y,w,h,corner,flip,10);
 cp(g,x,y,w,h,corner);hud.sapphire(g,x,y,w,h,tint);
 g.save();cp(g,x,y,w,h,corner);g.clip();const sm=g.createLinearGradient(0,y,0,y+h);
 sm.addColorStop(0,'rgba(2,3,10,.26)');sm.addColorStop(1,'rgba(0,0,4,.46)');g.fillStyle=sm;g.fillRect(x,y,w,h);g.restore();
 g.save();cp(g,x+2,y+2,w-4,h-4,Math.max(6,corner-2));g.clip();g.fillStyle=`${col}12`;g.fillRect(x+2,y+2,w-4,h-4);g.restore();
 hud.crystalEdge(g,x,y,w,h,corner,col,{sheen:true,inner:true,bevel:accent,outer:true,rimAlpha:accent?1:.75});g.restore()}

// Große Konsole mit optionalem Effekt-Layer (Leiterbahn/Tesla – von außen registriert).
export function uiConsole(g,hud,box,flip=false,cutAll=false){
 uiGlass(g,hud,box,UI_COL,1,UI_R,flip,false,true,cutAll,UI_TINT);
 if(!consoleFx)return;
 const{x,y,w,h}=box;
 const clip=()=>cutAll?uiCut(g,x+1,y+1,w-2,h-2,UI_R):hud.kChamfer(g,x+1,y+1,w-2,h-2,UI_R,flip);
 consoleFx(g,box,clip,flip)}

// Lesefläche hinter Text.
export function uiPlate(g,hud,x,y,w,h,col=UI_COL,r=7,inv=false){
 uiLiquid(g,hud,{x,y,w,h},r,(x+w/2>480)!==inv,.96)}

// Neon-Röhren-Name (Select.glowName) – überall identisch.
export function uiGlow(g,hud,txt,x,y,size,align,col,gh,sp=0){
 if(!(gh>.01))return;const a0=g.globalAlpha,sc=(g.getTransform&&g.getTransform().a)||1,OFF=4000;
 g.save();g.font=`400 ${size}px ${hud._fam||UI_TECH}`;g.textAlign=align;if('letterSpacing' in g)g.letterSpacing=sp+'px';
 g.shadowOffsetX=OFF;g.shadowColor=col;g.fillStyle=col;
 for(const[b,a]of[[.5,.9],[1.1,.7],[2,.5]]){g.shadowBlur=size*b*sc;g.globalAlpha=a0*gh*a;g.fillText(txt,x-OFF/sc,y)}
 g.shadowColor='transparent';g.shadowOffsetX=0;g.shadowBlur=0;g.lineJoin='round';g.lineWidth=Math.max(1.5,size*.07);
 g.strokeStyle=col;g.globalAlpha=a0*gh*.9;g.strokeText(txt,x,y);
 const f=g.createLinearGradient(0,y-size*.74,0,y);
 f.addColorStop(0,col);f.addColorStop(.3,mixHex(col,.6));f.addColorStop(.5,mixHex(col,.92));f.addColorStop(.7,mixHex(col,.6));f.addColorStop(1,col);
 g.fillStyle=f;g.globalAlpha=a0*gh;g.fillText(txt,x,y);g.restore()}

// 5-Layer-Leuchtrahmen wie bei den Auswahlkarten.
export function uiHalo(g,hud,r,col,gh,corner=10){
 if(!(gh>.01))return;const a0=g.globalAlpha;
 g.save();g.globalCompositeOperation='lighter';g.fillStyle=col;g.globalAlpha=a0*gh*.18;
 hud.kChamfer(g,r.x,r.y,r.w,r.h,corner);g.fill();
 g.strokeStyle=col;g.shadowColor=col;g.shadowBlur=30;g.lineJoin='round';
 for(const[lw,ga]of[[22,.07],[14,.12],[8,.2],[3,.6],[1.5,1]]){
  g.lineWidth=lw;g.globalAlpha=a0*gh*ga;hud.kChamfer(g,r.x,r.y,r.w,r.h,corner);g.stroke()}g.restore()}

// Einziger Knopf-Typ: Laser-Glas wie die Modus-Leiste der Charakterwahl.
export function uiButton(g,hud,x,y,w,h,label,o={}){
 hud.kBtn(g,x,y,w,h,label,{col:o.col||UI_COL,on:!!o.on,dim:!!o.dim,al:o.al==null?1:o.al,t:o.t||0,size:o.size||12,flip:!!o.flip,hot:!!o.hot})}

// Überschrift im Select-Stil.
export function uiHeading(g,hud,text,x,y,size=13,t=0,col=UI_MINT,sub=null){
 hud.fam(UI_TECH,()=>uiGlitch(g,()=>hud.kSub(g,text,x,y,size,col,4,t,UI_MINT_GLOW)));
 if(sub)hud.lab(g,sub,x,y+15,8,'#78d8e7','center',2,null,'700')}

// Feine Kristall-Schiene (Deck-Rails der Charakterwahl).
export function uiRail(g,x1,x2,y){
 const rg=g.createLinearGradient(x1,0,x2,0);
 rg.addColorStop(0,'rgba(127,232,255,0)');rg.addColorStop(.18,'rgba(127,232,255,.42)');
 rg.addColorStop(.5,'rgba(225,245,255,.72)');rg.addColorStop(.82,'rgba(166,137,255,.42)');rg.addColorStop(1,'rgba(166,137,255,0)');
 g.strokeStyle=rg;g.lineWidth=1;g.beginPath();g.moveTo(x1,y);g.lineTo(x2,y);g.stroke();
 g.fillStyle='#dffbff';g.save();g.translate((x1+x2)/2,y);g.rotate(Math.PI/4);g.fillRect(-2.2,-2.2,4.4,4.4);g.restore()}

// Standard-Dialog-Konsole: Titel + Schienen + Fußzeile.
export function uiDialog(g,hud,box,title,foot,t,col=UI_COL){
 uiConsole(g,hud,box,false,false);const{x,y,w,h}=box;
 uiRail(g,x+14,x+w-14,y+30);
 hud.lab(g,title,x+20,y+21,9,'#78d8e7','left',2,null,'700');
 if(foot)hud.lab(g,foot,x+w-20,y+h-13,8,'#7be5ee','right',1,null,'700');
 uiRail(g,x+14,x+w-14,y+h-26)}

// Namespace-Export für `import { UI } from './uikit.js'` (der Bündler entfernt `export`).
export const UI={UI_TINT,UI_R,UI_COL,UI_TECH,UI_MINT,UI_MINT_GLOW,
 uiSetConsoleFx,uiGlitch,uiCut,uiLiquid,uiGlass,uiConsole,uiPlate,uiGlow,uiHalo,uiButton,uiHeading,uiRail,uiDialog};
