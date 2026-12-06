import{Arcade}from'../core/arcade.js';
import{drawLogo}from'./titlefx.js';
import{BOSS,CHARACTERS,ROSTER}from'../core/characters.js';
import{W}from'../core/config.js';
import{ownsSkin}from'../core/loot.js';

import{ParticleSystem}from'../core/particles.js';
import{CHAPTERS}from'../core/story.js';

import{F_DISP,F_TECH}from'./fonts.js';
import{glitch}from'./titlefx.js';
import{NEON_MINT,NEON_MINT_GLOW}from'./fonts.js';

import{drawFighter}from'./rig.js';
import{SKINS,skinCount,skinName}from'./skins.js';
import{STD_BG}from'./backdrop.js';
import{drawFullFrame}from'./sprites.js';
import{THEMES}from'./stage.js';
import{NeonFog}from'./fog.js';
import{teslaPanel}from'./tesla.js';
import{PCB,pcbPanel}from'./pcb.js';
import{uiCut,uiLiquid,uiGlass,uiConsole,uiPlate,uiGlow}from'./uikit.js';
const CONSOLE_TINT=.64;   // Deckkraft der Tansanit-Tönung in den großen Konsolen (Combatant Bay, Subject Data, 2P/Melee-Hälften): 1 = wie die kleinen Karten, kleiner = durchsichtiger
// Startmenü: Kämpferliste links (kleine Figuren ohne Rahmen), rechts Profil des gewählten/gehoverten Kämpfers (Porträt + Kampfwerte).
export const GRID={cols:3,w:146,h:176,x:30,y:116};
// Rondell (Arcade/Story): immer 3 Figuren sichtbar, die mittlere ist die gewählte. Links/Rechts schaltet eine weiter.
export const CAR={cx:246,spacing:166,base:366,sideBase:340,sc:.78,scSide:.5};   // cx = Mitte der Combatant Bay (BAY.x + BAY.w/2)
// 3D-Tiefe der Combatant Bay (Arcade/Story): Jede Figur hat eine echte Z-Koordinate (Abstand von der Kamera). Die gewählte steht bei z=0 ganz vorn, alle übrigen bei z=back dahinter,
// dazwischen schwebt die Nebelebene (z=fog). Bildposition und Größe ergeben sich per Perspektive aus z (Maßstab k=f/(f+z)); Bodenlinie = Horizont + Kamerahöhe*k.
// Gewählt: k=1 -> CAR.base/CAR.sc, hinten: k≈.64 -> CAR.sideBase/CAR.scSide (gleiche Klickflächen wie bisher, siehe carRect).
export const CAR_Z={f:500,back:280,fog:150};
export const carK=z=>CAR_Z.f/(CAR_Z.f+z);
CAR_Z.camH=(CAR.base-CAR.sideBase)/(1-carK(CAR_Z.back));CAR_Z.horizon=CAR.base-CAR_Z.camH;
export const carZ=d=>CAR_Z.back*Math.min(1,Math.abs(d));   // Rondell-Abstand d (0 = gewählt) -> Tiefe z; gleitet beim Drehen stufenlos von hinten nach vorn
export const carProject=d=>{const z=carZ(d),k=carK(z);return{z,k,x:CAR.cx+d*(CAR.spacing/carK(CAR_Z.back))*k,y:CAR_Z.horizon+CAR_Z.camH*k}};
// Klickfläche je Rondell-Platz: off -1 = linke Figur, 0 = Mitte, 1 = rechte Figur
// Klickfläche bleibt großzügig; der Hover-Rahmen nutzt die tatsächlich gezeichnete Kapsel (siehe carPodRect).
export const carRect=off=>off===0?{x:CAR.cx-78,y:170,w:156,h:250}:{x:CAR.cx+off*CAR.spacing-58,y:210,w:116,h:170};
export const carPodRect=off=>{const d=off||0,p=carProject(d),k=p.k,w=132*k,h=218*k;return{x:p.x-w/2,y:p.y-h+28*k,w,h}};
export function hitCar(lx,ly){for(const off of[0,-1,1]){const r=carRect(off);if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return off}return null}
// Klickfläche „✎ EDIT“ unter dem Namen der eigenen Figur (nur wenn sie in der Mitte steht)
export const editRect=()=>({x:CAR.cx-28,y:CAR.base+66,w:56,h:18});
export function hitEdit(lx,ly){const r=editRect();return lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h}
// Modus-Schalter oben links (ARCADE | 2 SPIELER | MELEE) – klickbar, Taste TAB. Rückgabe 0 | 1 | 2
// Melee-Optionen als klickbare Felder (Spieler 2 Mensch/CPU, CPU-Stärke, Stocks)
// „GEGEN CPU“ sitzt in der oberen Leiste auf dem (im Melee freien) SHOP-Platz = Spiegel von „2 SPIELER“ links (gleiche Geometrie wie topBtn(1) in lootui.js).
// CPU-Stärke und Stocks erscheinen erst bei aktivem CPU in einer zweiten Reihe darunter, rechtsbündig mit COINS.
export const MELEE_OPTS=[{x:724.5,y:12,w:73.5,h:20},{x:724.5,y:40,w:110.5,h:20},{x:835.5,y:40,w:110.5,h:20}];
export function hitMeleeOpt(lx,ly,cpu=true){for(let i=0;i<3;i++){if(i&&!cpu)break;const r=MELEE_OPTS[i];if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return i}return -1}
// Obere Leiste: 4 Knöpfe à 73,5 px, Abstand 0,5 px (ursprünglich 6–9 px); die rechte Gruppe in lootui.js (topBtn) ist das Spiegelbild
export const MODE_PILL={x:14,y:12,w:295.5,h:20};
export const modeBtnRect=i=>({x:14+i*74,y:12,w:73.5,h:20});
export const CHAPTER_RECT={x:W-300,y:478,w:284,h:28};   // gleiche Fläche wie hitChapter
// Banderolen in allen Auswahlmenüs: Lauftext-Zeilen ohne Hintergrund/Container, Optik wie die Logo-Überschrift (Neon-Mint, Leuchten, Glitch).
// Untere Zeile (BANDEROLE): zwei direkte Links (meine anderen Webseiten) + Werbetext. Obere Zeile (BANDEROLE2): Demo-Hinweise, halb so schnell und gegenläufig.
// Die Konsolen enden bei y=498; beide Zeilen teilen sich den Platz darunter (498–540), die Baselines liegen bei 510 (oben) und 531 (unten, unverändert).
// Links und rechts neben dem Tastenhinweis (Mitte, DOM). Text, Adresse und Lage hier ändern; cx = Mitte des Links.
export const BANDEROLE={x:0,y:519,w:W,h:21,size:12,sp:2,speed:38,gap:110};   // untere Banderole; speed = Lauftempo nach links in px/s, gap = Mindestabstand zwischen den Einträgen
export const BANDEROLE2={x:0,y:498,w:W,h:21,size:11,sp:2,speed:BANDEROLE.speed/2,gap:110,rev:true};   // 2. Banderole direkt darüber, halb so schnell und gegenläufig (rev = nach rechts)
export const BANDEROLE_LINKS=[{label:'AIToys.tech',url:'http://aitoys.tech'},{label:'Kawaii-Clothes.onrender.com',url:'https://kawaii-clothes.onrender.com'}];   // Adresse hier ändern
const BAND_ITEMS=[{label:'AIToys.tech',link:0},{label:'HIER KÖNNTE IHRE WERBUNG STEHEN',link:-1},{label:'Kawaii-Clothes.onrender.com',link:1}];   // Reihenfolge im Lauftext (link = Index in BANDEROLE_LINKS, -1 = nur Text)
const BAND2_ITEMS=[{label:'spielbare Demo',col:NEON_MINT,glow:NEON_MINT_GLOW},{label:'Alle Preise sind fiktiv und werden bei Release zurückgesetzt',col:NEON_MINT,glow:NEON_MINT_GLOW}];   // Demo-Hinweise in der oberen Zeile (nur Text, keine Links)
const AD_COL='hsla(262,100%,86%,1)',AD_GLOW='hsla(262,100%,70%,.9)';   // Werbetext: helles Tansanit-Violett statt Mint, damit er sich von den Links abhebt
const bandW=(l,B=BANDEROLE)=>l.length*(B.size*.56+B.sp)+28;
const BAND_SUM=BAND_ITEMS.reduce((a,it)=>a+bandW(it.label),0),BAND_GAP=Math.max(BANDEROLE.gap,(W+60-BAND_SUM)/BAND_ITEMS.length),BAND_LEN=BAND_SUM+BAND_GAP*BAND_ITEMS.length;   // Schleifenlänge > Bildbreite, damit jeder Eintrag nie doppelt sichtbar ist
const BAND2_SUM=BAND2_ITEMS.reduce((a,it)=>a+bandW(it.label),0),BAND2_GAP=Math.max(BANDEROLE2.gap,(W+60-BAND2_SUM)/BAND2_ITEMS.length),BAND2_LEN=BAND2_SUM+BAND2_GAP*BAND2_ITEMS.length;   // wie oben: Schleifenlänge > Bildbreite
const BLINK_R=BANDEROLE_LINKS.map(()=>({x:-9999,y:BANDEROLE.y,w:0,h:BANDEROLE.h}));   // Klickflächen wandern mit dem Lauftext (pro Frame aktualisiert; Identität dient auch dem Hover-Vergleich)
export const linkRect=i=>BLINK_R[i];
export function hitLink(lx,ly){for(let i=0;i<BLINK_R.length;i++){const r=BLINK_R[i];if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return i}return -1}
export function hitChapter(lx,ly){return lx>=W-300&&lx<=W-16&&ly>=478&&ly<=506}   // Kapitel-Zeile im Story-Menü (rechts unten)
export function hitMode(lx,ly){const m=MODE_PILL;if(ly<m.y||ly>m.y+m.h||lx<m.x||lx>m.x+m.w)return -1;return Math.min(3,Math.max(0,Math.floor((lx-m.x+.25)/74)))}
// Stage-Karten (Versus): 5 Level + Zufall – jetzt mit echten Vorschaubildern der Kampf-Hintergründe
export const stageRect=(i,n=5)=>{const gap=14,w=Math.min(170,Math.floor((900-(n-1)*gap)/n)),tot=n*w+(n-1)*gap,x0=(960-tot)/2;return{x:x0+i*(w+gap),y:154,w,h:214}};   // y: Panel samt Karten Richtung Bildmitte verschoben
export function hitStage(lx,ly,n=5){for(let i=0;i<n;i++){const r=stageRect(i,n);if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return i}return -1}
const STAGE_IMG={};
export function stagePreview(i){if(STAGE_IMG[i])return STAGE_IMG[i];const key=STD_BG[i%STD_BG.length];if(!key)return null;const im=new Image(),src=typeof window!=='undefined'&&window.__BGS__&&window.__BGS__[key]?window.__BGS__[key]:'assets/bg/'+key+'.webp';im.src=src;return STAGE_IMG[i]=im}
export const P1C='#6fe3ff',P2C='#b98bff';
// Menüschrift = Orbitron (wie die Knöpfe oben): Umlaute und ! bleiben, nur Versalien; Pfeil-Symbole entfallen
const selMixHex=(c,k)=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return c;const n=parseInt(m[1],16),f=v=>Math.round(v+(255-v)*k);return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};   // Hex-Farbe um k Richtung Weiß aufhellen
const dig=s=>String(s==null?'':s).replace(/[◀▶▲▼]/g,'').toUpperCase();
// 2-Spieler-Kämpferwahl: eigene Karten (4 Kämpfer + Platz für die eigene Figur), unabhängig von der Kämpferliste des Arcade-Menüs
// 2-Spieler/Melee: je Spieler ein Rondell (P1 oben, P2 unten, auf Höhe seines Profil-Blocks)
export const VCAR={cx:246,spacing:150,sc:.6,scSide:.38};   // cx = Mitte der Bay (wie CAR.cx)
export const vsY0=pl=>pl===1?104:304;
export const vcarRect=(pl,off)=>{const y0=vsY0(pl);return off===0?{x:VCAR.cx-64,y:y0+34,w:128,h:150}:{x:VCAR.cx+off*VCAR.spacing-46,y:y0+60,w:92,h:110}};
export const vcarPodRect=(pl,off)=>{const y0=vsY0(pl),ad=Math.min(1,Math.abs(off)),base=y0+132-10*ad,dw=108-30*ad,dh=126-24*ad,cx=VCAR.cx+off*VCAR.spacing;return{x:cx-dw/2,y:base-dh+16,w:dw,h:dh}};
export function hitVsCar(lx,ly){for(const pl of[1,2])for(const off of[0,-1,1]){const r=vcarRect(pl,off);if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return{pl,off}}return null}
export const DIFF=['LEICHT','NORMAL','HART','ALPTRAUM'],DCOL=['#7fe8ff','#9b9bff','#d38bff','#ff4d5e'];
export const FIG={tiger:.9,st3g0:.88,kitsune:.86,rabe:.88,leon:.9,bear:.88};   // Größenausgleich je Figur in der Liste
// Combatant Bay (links) und Subject-Data-Konsole (rechts) sind exakte Spiegelbilder an der Mittelachse x=W/2: gleiche Größe, gleicher Randabstand, Schrägen gespiegelt.
export const BAY={x:16,y:104,w:460,h:394};
export const PNL={x:W-BAY.x-BAY.w,y:BAY.y,w:BAY.w,h:BAY.h};
// Subject-Data-Konsole: horizontal in zwei längliche Glaskarten geteilt, die zusammen wieder die alte Fläche ergeben.
export const PNL_GAP=8;
export const PNL_TOP={x:PNL.x,y:PNL.y,w:PNL.w,h:(PNL.h-PNL_GAP)/2};
export const PNL_BOTTOM={x:PNL.x,y:PNL.y+PNL_TOP.h+PNL_GAP,w:PNL.w,h:PNL.h-PNL_TOP.h-PNL_GAP};
// Oktagon-Version der Kartenform: alle vier Ecken abgeschnitten (statt nur zweier gegenüberliegender).
const cutAllCorners=uiCut;   // gemeinsame Eckgeometrie aus dem UI-Kit (alle Menüs identisch)
// Combatant Bay (links) und Subject-Data-Konsole (rechts, jetzt zweigeteilt) teilen dieselbe Glas-/effekt-Funktion.
const BAY_FLIP=false,PNL_FLIP=true;
export const PX=PNL.x+20,PW=PNL.w-34;   // Profilbereich rechts (x, Breite) – liegt innerhalb von PNL (PX-20 .. PX+PW+14)
export const VTEXT={tiger:['LET\'S GO','上吧！'],st3g0:['UNLIKELY','不太可能'],kitsune:['TRY!','试试吧！'],anubis:['JUDGMENT','审判'],rabe:['NEVERMORE','永不复返',1],leon:['ROAR!','咆哮！'],bear:['CRUSH!','粉碎！'],cyberdemon:['DEVOUR','吞噬']};   // Schriftzug im Übergangsvideo + chinesische Übersetzung
export const DIM='#8f95d8',TXT='#d6dcff';
export class SelectScreen{
 constructor(hud){this.hud=hud;this.fakes={};this.ln=null;this.fw=null;this._lt=null;this.sfx=null;this.vids={};try{const ids=new Set(ROSTER);if(typeof window!=='undefined'&&window.__VIDEOS__)for(const k in window.__VIDEOS__)ids.add(k);for(const id of ids)this.vid(id)}catch(e){}}   // auch noch nicht freigeschaltete Figuren (Anubis) vorladen, damit das Video beim ersten Start sofort bereit ist
 // Kurzvideo je Figur (WebM, vom Build als Data-URI in window.__VIDEOS__); wird beim ersten Zugriff angelegt und vorgeladen, ohne Video/Browser-Support bleibt alles beim Alten
 vid(id){if(id in this.vids)return this.vids[id];let v=null;const src=typeof window!=='undefined'&&window.__VIDEOS__&&window.__VIDEOS__[id];
  if(src&&typeof document!=='undefined'){try{v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.loop=false;let u=src;try{const b=atob(src.slice(src.indexOf(',')+1)),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);u=URL.createObjectURL(new Blob([a],{type:'video/webm'}))}catch(e){}v.src=u;v.load()}catch(e){v=null}}
  return this.vids[id]=v}
 vidReady(v){return !!v&&!v.error&&v.readyState>=2&&v.videoWidth>0}
 get launching(){return !!this.ln}
 // Auswahl bestätigt: kleines Feuerwerk, danach (wenn alles verglüht ist) cb() -> Kampf startet
 launch(id,cb,sfx,id2){if(this.ln)return;this.sfx=sfx||null;this.fw=new ParticleSystem();const vs=id2!==undefined,gl=i=>(CHARACTERS[i]&&CHARACTERS[i].glow)||'#3fe0ff',col=gl(id),col2=vs?gl(id2):col;   // id2 gesetzt = 2-Spieler/Melee (zwei Videos nebeneinander)
  this.fw.onBoom=r=>{if(this.sfx&&!r.fin)this.sfx('fw_rocket',{vol:.8,rate:.92+Math.random()*.2});   // normale Raketen: Böller; die 3 Finale-Raketen bekommen zusammen den einen Finalschlag (unten)
  
   const f=this.fw,cc=vs&&Math.random()<.5?col2:col;f.ring(r.x,r.y,cc,90);f.glitter(r.x,r.y,{count:18,speed:5,life:70,size:4,colors:[cc,'#ffffff','#cdb4ff','#b98bff'],gravity:.05});if(r.fin&&!r.mega){f.flare(r.x,r.y,'#ffffff',200,18,Math.random()*3);f.starburst(r.x,r.y,cc,26)}};
  const ok=v=>v&&!v.error?v:null,v1=ok(this.vid(id)),v2=vs?ok(this.vid(id2)):null;let V=0;
  for(const v of new Set([v1,v2].filter(Boolean))){try{v.pause();v.currentTime=0}catch(e){}try{const p=v.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}V=Math.max(V,Math.round((isFinite(v.duration)&&v.duration>0?v.duration:2)*60))}
  if(V)V=Math.max(60,V);
  this.ln={id,id2,vs,cb,t:0,acc:0,vid:v1,vid2:v2,V,flash:0,col,col2,fx:480,sp:240,fy:vs?235:270,gx:60,gw:840,gy:120,gh:230};
  if(this.sfx)this.sfx('ui_round_start',{vol:.6})}
 // Schriftzug über dem Video: leuchtend, halbtransparent in der Figurenfarbe; darunter die chinesische Übersetzung
 vidText(g,id,lx,y,size,col,al,t){const T=VTEXT[id];if(!T||al<=0)return;const pu=.88+.12*Math.sin(t*.12);g.save();g.textAlign='left';g.lineJoin='round';   // lx = linke Kante des Schriftzugs
  const mix=(c,k)=>{const h=String(c).replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))return c;const m=i=>Math.round(parseInt(h.slice(i,i+2),16)*(1-k)+255*k).toString(16).padStart(2,'0');return'#'+m(0)+m(2)+m(4)}, col2=mix(col,.45);   // Übersetzung etwas heller als das Original
  const light=!!T[2],row=(txt,yy,sz,c)=>{g.font=`900 ${sz}px ${F_DISP}`;
   if(light){g.save();g.lineJoin='round';g.lineWidth=Math.max(4,sz*.1);g.strokeStyle='#0a1210';g.shadowColor='#000';g.shadowBlur=8;g.globalAlpha=al*.85;g.strokeText(txt,lx,yy);g.restore()}   // heller Hintergrund: dunkler Rand + weicher Schatten
   for(const[blur,a,cc]of(light?[[40,.5,c],[18,.65,c],[0,.92,c],[0,.47,'#ffffff']]:[[40,.5,c],[18,.65,c],[0,.55,'#ffffff']])){g.shadowColor=c;g.shadowBlur=blur;g.globalAlpha=al*a*pu;g.fillStyle=cc;g.fillText(txt,lx,yy)}
   g.shadowBlur=0;g.globalAlpha=al*.5;g.strokeStyle=c;g.lineWidth=1.5;g.strokeText(txt,lx,yy)};
  row(T[0],y,size,col);row(T[1],y+size*.78,size*.58,col2);g.restore()}
 // Kurzvideo als Rahmen-Feld (16:9) zeichnen
 vidPanel(g,v,x,y,w,h,col,al,flash){g.save();g.globalAlpha=al;g.shadowColor=col;g.shadowBlur=24;g.fillStyle='#000';this.hud.kChamfer(g,x,y,w,h,18);g.fill();g.shadowBlur=0;g.save();g.clip();
  try{if(v)g.drawImage(v,x,y,w,h)}catch(e){}g.restore();g.strokeStyle=col;g.lineWidth=1.4;this.hud.kChamfer(g,x,y,w,h,18);g.stroke();g.strokeStyle='#4a4c9a';g.lineWidth=1;this.hud.kChamfer(g,x-5,y-5,w+10,h+10,22);g.stroke();
  if(flash>0){g.globalAlpha=al*Math.min(.92,flash*.55);g.fillStyle='#fff';this.hud.kChamfer(g,x,y,w,h,18);g.fill()}g.restore()}
 // Feuerwerk weiterlaufen lassen (Schritte in 60-Hz-Frames, unabhängig von der Monitorfrequenz)
 stepLaunch(t,cellCx){const ln=this.ln;if(!ln)return;const dt=this._lt==null?1:Math.min(3,Math.max(0,t-this._lt));ln.acc+=dt;
  const col=ln.col,col2=ln.col2,vid=!!(ln.vid||ln.vid2),V=ln.V||70,FIN=Math.max(1,V-50),fx=ln.fx,sp=ln.sp,fy=ln.fy;
  // Show: viele Raketen über die Videolänge verteilt; das Finale (3 Raketen mit fester Steigzeit 50 Frames) platzt genau im Moment, in dem das Video endet
  const shots=[[1,cellCx,190,col],[8,480,130,'#ffffff'],[15,770,200,col2],[24,610,150,'#bfe9ff'],[32,250,170,'#b98bff'],[40,860,140,'#7dffc8'],[48,400,120,ln.vs?col:col]];
  const fin=[[FIN,fx,110,col],[FIN+2,fx-sp,140,ln.vs?col2:'#ffffff'],[FIN+4,fx+sp,130,'#bfe9ff']];
  while(ln.acc>=1){ln.acc-=1;ln.t++;
   for(const s of shots)if(s[0]===ln.t){this.fw.rocket(s[1],500,s[2],s[3],.72);this.fw.shock(s[1],500,s[3],200,26)}
   if(vid)for(const s of fin)if(s[0]===ln.t){this.fw.rocket(s[1],500,s[2],s[3],.9);this.fw.rk[this.fw.rk.length-1].rise=50;this.fw.rk[this.fw.rk.length-1].fin=true}
   if(vid&&ln.t===FIN+50){ln.flash=1;const f=this.fw,gold='#ffd27a';
    // FINALSCHLAG: vierfache Riesen-Blume (die äußere füllt fast den Bildschirm, ~1500 Sterne), normaler Blitz, Glitzer-/Splitterregen, Blitzbögen, danach Nachzünder
    f.mega(fx,fy,col,2.6,4,1.6);f.mega(fx,fy,col2,1.9,2.4,1.4);f.mega(fx,fy,gold,1.25,1.6,1.3);f.mega(fx,fy,'#ffffff',.7,1,1.2);
        f.shock(fx,420,col,420,36);f.shock(fx,420,col2,300,30);
    for(const r of[80,150,230])f.ring(fx,fy,r%2?'#ffffff':col,r);
    f.glitter(fx,fy,{count:170,speed:13,life:110,size:6,colors:[col,col2,gold,'#ffffff','#cdb4ff','#7df9ff','#b98bff'],gravity:.05});f.shard(fx,fy,{count:50,speed:11,life:90,colors:[col,col2,gold,'#ffffff','#cdb4ff']});
        for(let i=0;i<24;i++)f.bolt(fx,fy,i%2?col:'#ffffff',i*.2618+Math.random()*.15,260+Math.random()*220,10);   // (bolt: x,y,Farbe,Winkel,Länge,Leben)
    ln.later=[[8,-300,-60],[14,300,-40],[20,-170,70],[26,200,50],[32,0,-100],[38,-380,40],[44,380,30]].map((q,k)=>[ln.t+q[0],fx+q[1],fy+q[2],k%3===0?gold:k%2?col:col2]);   // Nachzünder: kleinere Kugeln rund um die Mitte
    if(this.sfx)this.sfx('fw_finale',{vol:.75})}
   if(ln.later)for(const q of ln.later)if(q[0]===ln.t){this.fw.mega(q[1],q[2],q[3],1.1,1.1,.9);this.fw.glitter(q[1],q[2],{count:22,speed:6,life:80,size:4,colors:[q[3],'#ffffff','#cdb4ff'],gravity:.05});this.fw.ring(q[1],q[2],q[3],120);this.fw.shock(q[1],q[2]+40,q[3],160,20)}
   if(vid&&ln.t>FIN+50&&ln.t%12===0)this.fw.glitter(ln.gx+Math.random()*ln.gw,ln.gy+Math.random()*ln.gh,{count:5,speed:2,life:60,size:3.4,colors:[col,col2,'#ffffff','#cdb4ff'],gravity:-.03});
   ln.flash=Math.max(0,ln.flash-.045);this.fw.update()}
  const f=this.fw,quiet=!f.fs.some(p=>p.alive)&&!f.rk.length&&!f.ff.length,vdone=[ln.vid,ln.vid2].filter(Boolean).every(v=>v.ended||!!v.error);
  // Ende: Video fertig (steht auf dem letzten Frame) UND Feuerwerk verglüht -> Kampf; Notbremse falls etwas hängt
  // Mit Video: nach dem Verglühen des Feuerwerks bleibt der letzte Frame noch 1 s (60 Frames) stehen
  if(vid&&ln.t>30&&quiet&&vdone&&ln.t>=V+40&&ln.qT==null)ln.qT=ln.t;
  if((!vid&&ln.t>30&&quiet)||(vid&&ln.qT!=null&&ln.t>=ln.qT+60)||ln.t>(vid?V+260:420)||ln.t>600){const cb=ln.cb;for(const v of[ln.vid,ln.vid2])try{if(v)v.pause()}catch(e){}this.ln=null;this.fw=null;if(cb)cb()}}
 fake(id,t){const ch=CHARACTERS[id],f=this.fakes[id]||(this.fakes[id]={x:0,y:0,facing:1,char:ch,anim:'idle',animU:0,sf:0,mf:0,move:null,state:'idle',trail:[],vx:0,vy:0,menu:true});f.sf=t;f.char=ch;return f}
 // Text in Zeilen umbrechen (Breite in Logik-Pixeln)
 // Lesefläche: abgedunkelte, halbtransparente Platte (rgba(10, 10, 18, 0.72)) mit dezentem Neon-Rahmen. Liegt hinter Balken, Texten und Hinweisen, damit sie auch vor dem hellen Grid lesbar bleiben.
 plate(g,x,y,w,h,col='#6fdeeb',r=7,accent=true,inv=false){this.liquid(g,{x,y,w,h},r,(x+w/2>W/2)!==inv,.96)}   // Karten in der rechten Bildhälfte: Form gespiegelt (Schräge), Inhalt unverändert; inv = Form zusätzlich umgekehrt (Stats-Karten)
 // Platte hinter einer einzelnen Textzeile (Breite aus dem Text gemessen); x bezieht sich auf die Ausrichtung des Textes (left | right | center)
 tagPlate(g,txt,x,y,size,align='left',col,pad=8,sp=2){const w=this.hud.mw(g,txt,size)+txt.length*sp+pad*2,x0=align==='right'?x-w+pad:align==='center'?x-w/2:x-pad;this.plate(g,x0,y-size-3,w,size+9,col,5)}
 glowName(g,hud,txt,x,y,size,align,col,gh,sp=0){uiGlow(g,hud,txt,x,y,size,align,col,gh,sp)}   // Neon-Röhre – jetzt zentral im UI-Kit
 // Edel aufbereitete Kämpfernamen im Auswahlmenü: tiefer 3D-Schlagschatten, zarter Chroma-Split, 3-Stopp-Kristallverlauf, feine Lichtkontur & sanfter Glanz-Sweep
 fighterName(g,txt,x,y,size,align,col,t,sel=true,sp=1.5,gh=0,underline=false){
  const hud=this.hud;
  g.save();g.font=`700 ${size}px ${F_TECH}`;g.textAlign=align;g.lineJoin='round';
  if('letterSpacing' in g)g.letterSpacing=sp+'px';
  // 1) Tiefer Schlagschatten für klare Kontrast-Tiefe vor den Glasflächen
  g.fillStyle='rgba(3,5,18,.78)';g.fillText(txt,x,y+Math.max(1.5,size*.075));
  if(sel){
   // 2) Hauchfeiner Neon-Chroma-Split (Violett links, Cyan rechts) wie im Logo
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=.26;
   g.fillStyle='#a864ff';g.fillText(txt,x-1.2,y);
   g.fillStyle='#64e8ff';g.fillText(txt,x+1.2,y);
   g.restore();
   // 3) 3-Stopp-Kristall-Metall-Verlauf + sanfter Glanz-Sweep + Charakter-Glow
   const fg=g.createLinearGradient(0,y-size*.88,0,y+size*.12);
   fg.addColorStop(0,'#ffffff');fg.addColorStop(.42,'#e6f8ff');fg.addColorStop(.78,col);fg.addColorStop(1,'#c6a6ff');
   g.save();g.shadowColor=col;g.shadowBlur=size*.48;g.fillStyle=fg;g.fillText(txt,x,y);
   g.shadowBlur=size*.85;g.globalAlpha=.32;g.fillText(txt,x,y);g.restore();
   // Feine helle Kristall-Kontur
   g.strokeStyle='rgba(255,255,255,.38)';g.lineWidth=Math.max(.55,size*.022);g.strokeText(txt,x,y);
   // Sanft durchlaufender Glanz-Schimmer über den Buchstaben
   const sw=hud.mw(g,txt,size,700)+txt.length*sp+24,sx0=align==='center'?x-sw/2:align==='right'?x-sw:x;
   const sx=sx0+((t*1.6+y*.2)%(sw+90))-45;
   const sg=g.createLinearGradient(sx-22,y-size,sx+22,y);
   sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,.46)');sg.addColorStop(1,'rgba(255,255,255,0)');
   g.save();g.globalCompositeOperation='lighter';g.fillStyle=sg;g.fillText(txt,x,y);g.restore();
   if(underline){const ulw=Math.min(sw+18,220),ux=align==='center'?x-ulw/2:align==='right'?x-ulw:x,uy=y+6;
    const ug=g.createLinearGradient(ux,0,ux+ulw,0);
    ug.addColorStop(0,'rgba(176,108,255,0)');ug.addColorStop(.22,col+'cc');ug.addColorStop(.5,'#ffffff');ug.addColorStop(.78,'rgba(176,108,255,.88)');ug.addColorStop(1,'rgba(176,108,255,0)');
    g.save();g.shadowColor=col;g.shadowBlur=8;g.fillStyle=ug;g.fillRect(ux,uy,ulw,1.4);g.restore()}
  }else{
   const fg=g.createLinearGradient(0,y-size*.85,0,y+size*.1);
   fg.addColorStop(0,'#e8e6ff');fg.addColorStop(1,'#9694cc');
   g.fillStyle=fg;g.fillText(txt,x,y);
   g.strokeStyle='rgba(190,210,255,.22)';g.lineWidth=.5;g.strokeText(txt,x,y)}
  g.restore();
  if(gh>.01)this.glowName(g,hud,txt,x,y,size,align,col,gh,sp)}
 wrap(g,s,size,maxW){const out=[];let line='';for(const w of String(s).split(' ')){const tr=line?line+' '+w:w;if(line&&this.hud.mw(g,tr,size)>maxW){out.push(line);line=w}else line=tr}if(line)out.push(line);return out}
 draw(g,arcade,t,W,H){this.banderole(g);if(arcade.pvp)return this.drawVs(g,arcade,t,W,H);const hud=this.hud;
  // Main character bay: dark glass console, machined corners and restrained cyan telemetry. Spiegelbild der Subject-Data-Konsole rechts (profile()).
  const bay=g.createLinearGradient(0,BAY.y,0,BAY.y+BAY.h);bay.addColorStop(0,'rgba(7,19,28,.54)');bay.addColorStop(1,'rgba(10,10,18,.40)');
  this.consoleFrame(g,BAY,BAY_FLIP,bay);g.save();
  hud.lab(g,'COMBATANT BAY',BAY.x+18,122,9,'#78d8e7','left',2,null,'700');
  hud.lab(g,'BIO-SIGNATURE',BAY.x+18,475,8,'#668e9c','left',1,null,'700');hud.lab(g,'SYNC  /  READY',BAY.x+BAY.w-18,475,8,'#7be5ee','right',1,null,'700');g.restore();
  g.save();
  hud.lab(g,'PROFILE  /  02',W-28,146,8,'#78c8d8','right',2,null,'700');g.restore();
  this.modePill(g,arcade,t);
  // Titel: Logo (etwas nach oben geschoben) + Unterzeile
  hud.fam(F_TECH,()=>drawLogo(g,W/2,54,42,'sel:'+arcade.mode));
  glitch(g,()=>hud.kSub(g,'WÄHLE DEINEN KÄMPFER',W/2,88,13,NEON_MINT,4,t,NEON_MINT_GLOW));
  const slots=[...ROSTER,'custom'],cur=arcade.cursor;
  this.carousel(g,slots,cur,arcade,t);
  this.profile(g,slots[cur],arcade,t,W);
  if(this.ln){const ln=this.ln;
   // Übergangsvideo: füllt den ganzen Bildschirm, bleibt am Ende auf dem letzten Frame stehen
   if(ln.vid&&ln.vid.paused&&!ln.vid.ended&&ln.vid.readyState>=2){try{ln.vid.play()}catch(e){}}
   if(this.vidReady(ln.vid)){g.save();g.globalAlpha=Math.min(1,ln.t/10);g.fillStyle='#000';g.fillRect(0,0,W,H);const k=Math.min(W/16,H/9),w=16*k,h=9*k;try{g.drawImage(ln.vid,(W-w)/2,(H-h)/2,w,h)}catch(e){}
    if(ln.flash>0){g.globalAlpha=Math.min(.92,ln.flash*.55);g.fillStyle='#fff';g.fillRect(0,0,W,H)}g.restore()}
   if(this.vidReady(ln.vid))this.vidText(g,ln.id,56,H-100,76,ln.col,Math.min(1,Math.max(0,(ln.t-15)/20)),t);
   this.stepLaunch(t,CAR.cx);if(this.fw)this.fw.draw(g)}
  this._lt=t;
  this.foot(g,arcade,t,W,slots[cur]==='custom'&&!CHARACTERS.custom?'ENTER / KLICK – FIGUR ERSTELLEN':'ENTER / J / KLICK – KÄMPFEN',!!CHARACTERS.custom)}

 // Rondell: Position rp (Kommazahl) gleitet zum Cursor, dabei immer über den kürzesten Weg (auch über das Listenende hinweg).
 // Platz d = Abstand zur Mitte (-1 links, 0 Mitte, +1 rechts); Figuren weiter außen blenden aus.
 carousel(g,slots,cur,arcade,t){const hud=this.hud,N=slots.length,dt=this._rt==null?9:Math.min(6,Math.max(0,t-this._rt));this._rt=t;
  if(this.rp==null||!isFinite(this.rp))this.rp=cur;
  let df=((cur-this.rp)%N+N)%N;if(df>N/2)df-=N;   // kürzeste Richtung zum Ziel
  this.rp+=Math.abs(df)<.002?df:df*(1-Math.exp(-dt*.24));this.rp=((this.rp%N)+N)%N;
  const items=[];
  for(let i=0;i<N;i++){let d=((i-this.rp)%N+N)%N;if(d>N/2)d-=N;if(Math.abs(d)<=1.7)items.push({i,d,...carProject(d)})}
  {const hr=this.hovR;this.hg=this.hg||{};for(const o of items){const pw=132*o.k,ph=218*o.k,px=o.x-pw/2,py=o.y-ph+28*o.k,hit=hr&&Math.abs(hr.x+hr.w/2-(px+pw/2))<pw*.3&&Math.abs(hr.y+hr.h/2-(py+ph/2))<ph*.3&&Math.abs(hr.w-pw)<pw*.35,cv=this.hg[o.i]||0;this.hg[o.i]=cv+((hit?1:0)-cv)*(1-Math.exp(-dt*.3))}}   // Hover: weich ein-/ausblendendes Leuchten der ganzen Karte unter dem Mauszeiger
  items.sort((a,b)=>b.z-a.z||Math.abs(b.d)-Math.abs(a.d));   // Z-Sortierung: hinten zuerst, die gewählte Figur (z=0) liegt ganz vorn
  const lerp=(a,b,k)=>a+(b-a)*k,behind=o=>o.z>CAR_Z.fog;
  // part: 'body' = Dock + Figur, 'label' = Name/Farbpunkte/Edit, 'all' = beides
  const one=(o,part)=>{const{i,d,k,x:cx,y:base}=o,id=slots[i],ch=CHARACTERS[id],ad=Math.min(1,Math.abs(d)),sel=Math.abs(d)<.5,
    fade=Math.abs(d)>1?Math.max(0,1-(Math.abs(d)-1)/.7):1,col=ch?ch.glow||'#fff':'#3fe0ff';
   g.save();g.globalAlpha=(this.ln?(i===cur?1:.18):lerp(1,.5,ad))*fade;
   if(part!=='label'){
    if(behind(o)&&'filter' in g)g.filter='blur('+(1+ad*.9).toFixed(1)+'px) brightness(.85)';   // Tiefenunschärfe: Figuren hinter dem Nebel
    // Physischer Character-Dock: geschliffene Saphir-/Tansanit-Kapsel mit Holo-Mulde & Leuchtsockel
    const podW=132*k,podH=218*k,podX=cx-podW/2,podY=base-podH+28*k;
    g.save();this.liquid(g,{x:podX,y:podY,w:podW,h:podH},14,false,sel?1:.74);
    g.save();hud.kChamfer(g,podX+7,podY+10,podW-14,podH-38,10);g.clip();
    const well=g.createRadialGradient(cx,podY+podH*.54,4,cx,podY+podH*.54,podW*.78);well.addColorStop(0,'#ffffff'+(sel?'14':'08'));well.addColorStop(.6,'#ffffff'+(sel?'06':'03'));well.addColorStop(1,'#0000');g.fillStyle=well;g.fillRect(podX+7,podY+10,podW-14,podH-38);
    g.fillStyle='rgba(220,250,255,.045)';for(let yy=podY+18;yy<podY+podH-32;yy+=7)g.fillRect(podX+7,yy,podW-14,1);
    g.restore();
    // Leuchtender Kristall-Sockelbalken am unteren Kapselrand
    {const bx=podX+12,bw=podW-24,by=podY+podH-22;
     const bg=g.createLinearGradient(bx,0,bx+bw,0);bg.addColorStop(0,'rgba(255,255,255,0)');bg.addColorStop(.2,col+(sel?'cc':'55'));bg.addColorStop(.5,sel?'#ffffff':'rgba(200,235,255,.65)');bg.addColorStop(.8,col+(sel?'cc':'55'));bg.addColorStop(1,'rgba(255,255,255,0)');
     g.save();if(sel){g.shadowColor=col;g.shadowBlur=10}g.fillStyle=bg;g.fillRect(bx,by,bw,sel?2:1.2);g.restore();
     const pg2=g.createLinearGradient(bx,0,bx+bw,0);pg2.addColorStop(0,'rgba(127,232,255,.2)');pg2.addColorStop(.5,sel?'#eaffff':'#7ea6b8');pg2.addColorStop(1,'rgba(127,232,255,.2)');
     g.fillStyle=pg2;g.fillRect(bx+(sel?0:bw*.28),by+5,Math.max(12,bw*(sel?1:.44)),1.6)}
    if(sel){g.save();g.globalCompositeOperation='lighter';g.shadowColor=col;g.shadowBlur=20;g.strokeStyle=col;g.lineWidth=1.15;hud.kChamfer(g,podX-1.5,podY-1.5,podW+3,podH+3,14);g.stroke();g.restore()}
    const gh=this.hg&&this.hg[i]||0;if(gh>.01){g.save();g.globalCompositeOperation='lighter';const a0=g.globalAlpha;g.fillStyle=col;g.globalAlpha=a0*gh*.18;hud.kChamfer(g,podX,podY,podW,podH,14);g.fill();g.strokeStyle=col;g.shadowColor=col;g.shadowBlur=30;g.lineJoin='round';[[22,.07],[14,.12],[8,.2],[3,.6],[1.5,1]].forEach(([lw,ga])=>{g.lineWidth=lw;g.globalAlpha=a0*gh*ga;hud.kChamfer(g,podX,podY,podW,podH,14);g.stroke()});g.restore()}
    g.restore();
    // Bodenlicht / Magnetischer Doppel-Dock-Ring
    {const rw=88*k,gl=g.createRadialGradient(cx,base+4,2,cx,base+4,rw);gl.addColorStop(0,col+(ad<.5?'bb':'38'));gl.addColorStop(.55,col+(ad<.5?'38':'10'));gl.addColorStop(1,'#0000');g.fillStyle=gl;g.beginPath();g.ellipse(cx,base+4,rw,rw*.22,0,0,7);g.fill();
     if(sel){g.save();g.globalCompositeOperation='lighter';g.strokeStyle=col+'aa';g.lineWidth=1;g.beginPath();g.ellipse(cx,base+4,rw*.66,rw*.14,0,0,7);g.stroke();g.restore()}}
    if(ch){const f=this.fake(id,t/2),s=CAR.sc*k*(FIG[id]||1);f.skin=arcade.skinOf(id);f.x=cx;f.y=base;g.save();g.translate(cx,base);g.scale(s,s);g.translate(-cx,-base);drawFighter(g,f,t/60,1,base);g.restore()}
    else{const kk=lerp(1.8,1,ad);g.strokeStyle=col;g.lineWidth=3*kk;g.lineCap='round';g.beginPath();g.moveTo(cx-16*kk,base-50*kk);g.lineTo(cx+16*kk,base-50*kk);g.moveTo(cx,base-66*kk);g.lineTo(cx,base-34*kk);g.stroke()}}
   if(part!=='body'){
    const nm=ch?ch.name:'EIGENE FIGUR',dnm=dig(nm);let nsz=28*k,ntw=0;
    hud.fam(F_TECH,()=>{while(nsz>9&&hud.mw(g,dnm,nsz,900)+dnm.length*2+4>BAY.w-60)nsz-=.5;ntw=hud.mw(g,dnm,nsz,900)+dnm.length*2+4});   // Schrift nie breiter als die Bay
    const npw=ntw+26,ntx=Math.max(BAY.x+10+npw/2,Math.min(BAY.x+BAY.w-10-npw/2,cx));   // Namensplatte = gemessene Textbreite, Text mittig darin, Platte bleibt innerhalb der Bay
    if(!sel)this.plate(g,ntx-npw/2,base+34*k-nsz*.82,npw,nsz*1.08+4,col,6)   // Lesefläche hinter dem Namen (vor dem hellen Grid)
    hud.fam(F_TECH,()=>glitch(g,()=>this.fighterName(g,dnm,ntx,base+34*k,nsz,'center',col,t,sel,1.4,this.hg&&this.hg[i]||0,false)));
    if(ch&&sel)this.skinDots(g,ch,arcade.skinOf(id),cx,base+52,true);
    if(ch&&ch.custom&&sel){const e=editRect();hud.kBtn(g,e.x,e.y,e.w-6,e.h,'EDIT',{col,on:true,t,size:10})}}
   g.restore()};
  for(const o of items)if(behind(o))one(o,'body');   // 1) hintere Figuren (Dock + Figur)
  this.fogLayer(g,slots[cur],t,dt);                    // 2) Nebelebene (z=fog): hinter der gewählten Figur, vor den übrigen
  for(const o of items)if(behind(o))one(o,'label');   // 3) Namen der hinteren Figuren bleiben über dem Nebel, aber HINTER den vorderen Karten
  for(const o of items)if(!behind(o))one(o,'all');    // 4) die gewählte Figur (und alles, was vor dem Nebel steht) ganz vorn
  // Geschliffene Doppel-Chevrons links/rechts neben dem Namen der Mitte
  if(!this.ln){const pu=.5+.5*Math.sin(t*.14);g.save();g.lineCap='round';g.lineJoin='round';g.shadowColor='#7fe8ff';g.shadowBlur=12;
   for(const sgn of[-1,1]){const x=CAR.cx+sgn*(93+pu*4),y=CAR.base+26;
    g.globalAlpha=.45+.3*pu;g.strokeStyle='#7fe8ff';g.lineWidth=2.2;g.beginPath();g.moveTo(x-sgn*8,y-9);g.lineTo(x+sgn*1,y);g.lineTo(x-sgn*8,y+9);g.stroke();
    g.globalAlpha=.72+.28*pu;g.strokeStyle='#e8fbff';g.lineWidth=1.8;g.beginPath();g.moveTo(x-sgn*2,y-9);g.lineTo(x+sgn*7,y);g.lineTo(x-sgn*2,y+9);g.stroke()}
   g.restore();
   // Leuchtende Positions-Indikatoren unter dem Rondell (aktiver Slot als edle Leuchtpille)
   g.save();const sp=16,x0=CAR.cx-(N-1)*sp/2;
   for(let k=0;k<N;k++){const on=k===cur,px=x0+k*sp,py=CAR.base+82;
    if(on){g.save();g.shadowColor='#7fe8ff';g.shadowBlur=10;g.fillStyle='#ffffff';g.beginPath();if(g.roundRect)g.roundRect(px-7,py-2.6,14,5.2,2.6);else g.rect(px-7,py-2.6,14,5.2);g.fill();g.restore()}
    else{g.globalAlpha=.45;g.fillStyle='#9aa4e8';g.beginPath();g.arc(px,py,2.4,0,7);g.fill();g.globalAlpha=1}}
   g.restore()}}
 // Rahmen einer Konsole / Saphirglas-Karte: tiefes Tansanitglas, Farbschleier, geschliffene Kristallkante + 45°-Fasen-Glanz.
  // Liquid Glass (Charakter-Hintergrundkarten + Lesekarten ohne Leiterbahnen): durchsichtig, Hintergrund weichgezeichnet und rauchig abgedunkelt, KEINE Farbe (keine Tansanit-Tönung, kein Farbrand)
  liquid(g,box,corner=14,flip=false,al=1,cutAll=false){uiLiquid(g,this.hud,box,corner,flip,al,cutAll)}
  glassPanel(g,box,col='#7fe8ff',al=1,corner=18,flip=false,useBlur=true,accent=true,cutAll=false,tint=1){uiGlass(g,this.hud,box,col,al,corner,flip,useBlur,accent,cutAll,tint)}
 consoleFrame(g,r,flip,fill,cutAll=false){uiConsole(g,this.hud,r,flip,cutAll)}
 // Neon-Nebel (render/fog.js) in der Bay-Fläche: Farbe = Neonfarbe der gewählten Figur
 fogLayer(g,id,t,dt){const ch=CHARACTERS[id];if(!this.fog)this.fog=new NeonFog();
  g.save();this.hud.kChamfer(g,BAY.x,BAY.y,BAY.w,BAY.h,18);g.clip();this.fog.draw(g,t,{x:BAY.x,y:BAY.y,w:BAY.w,h:BAY.h,hole:CAR.cx},(ch&&ch.glow)||'#3fe0ff',dt);g.restore()}

 // Nebel im 2P-/Melee-Menü: jeder Spieler hat seine Bay-Hälfte (P1 oben, P2 unten), Farbe = Neonfarbe der gewählten Figur (wie fogLayer im Arcade-Menü)
 vsFog(g,pl,ch,pc,t,dt){const fm=this.vsFogs||(this.vsFogs={}),fg=fm[pl]||(fm[pl]=new NeonFog()),y=pl===1?BAY.y:302,h=pl===1?302-BAY.y:BAY.y+BAY.h-302;
  g.save();this.hud.kChamfer(g,BAY.x,BAY.y,BAY.w,BAY.h,18);g.clip();g.beginPath();g.rect(BAY.x,y,BAY.w,h);g.clip();fg.draw(g,t,{x:BAY.x,y,w:BAY.w,h,hole:VCAR.cx},(ch&&ch.glow)||pc,dt);g.restore()}

 // Schattenboxen im Profil-Porträt (Subject Data): die gewählte Figur boxt vor Namensschild und Schrift – kurze Kombos (Schlag, Tritt, Heavy, Upper), ab und zu Special, selten Hyper –
 // und dasht zwischendurch auf die andere Seite der Karte, dreht sich dort um (schaut zurück) und boxt in die andere Richtung, dann wieder zurück usw.
 // Eigener Kämpfer pro Figur (nicht der des Rondells), eigene Uhr (ms), Zufallsfolge; Figurwechsel startet neu. Ohne Sprite-Figur: false -> Standbild.
 shadowBox(g,id,ch,arcade,x,y,w,h,col){
  if(!ch||!ch.sprites)return false;
  const now=performance.now(),MV=[['punch',.30,3],['kick',.40,3],['heavy',.56,2],['upper',.50,1.5],['special',.82,1.1],['hyper',1.25,.3]],
   xa=x+w/2-6,xb=PNL.x+PNL.w-74,ease=v=>v*v*(3-2*v);   // linke Position (Porträt) / rechte Position (Kartenende)
  const sb=(this.sb&&this.sb.id===id)?this.sb:(this.sb={id,cur:null,next:now+450,combo:0,last:'',side:0,x:xa,face:1});
  let anim='idle',u=0,px=sb.x,face=sb.face;
  if(sb.cur){
   const e=(now-sb.cur.t0)/1000;
   if(e>=sb.cur.dur){   // Aktion fertig
    if(sb.cur.a==='dash'){sb.x=sb.cur.to;sb.side=sb.side?0:1;sb.face=sb.side?-1:1;sb.combo=1+(Math.random()*3|0);sb.next=now+140;px=sb.x;face=sb.face}   // angekommen: umdrehen, zurück zur Mitte schauen, gleich losboxen
    else sb.next=now+(sb.combo>0?70:520+Math.random()*900);
    sb.cur=null}
   else if(sb.cur.a==='dash'){anim='dash';u=e/sb.cur.dur;px=sb.cur.from+(sb.cur.to-sb.cur.from)*ease(u);face=sb.cur.to>sb.cur.from?1:-1}
   else{anim=sb.cur.a;u=e/sb.cur.dur}
  }
  if(!sb.cur&&now>=sb.next){
   if(sb.combo<=0&&Math.random()<.45){   // Seitenwechsel per Dash
    const to=sb.side?xa:xb;sb.cur={a:'dash',dur:.44,t0:now,from:sb.x,to};anim='dash';u=0;face=to>sb.x?1:-1;sb.last=''}
   else{
    if(sb.combo<=0)sb.combo=1+(Math.random()*3|0);
    let tot=0;for(const m of MV)if(m[0]!==sb.last)tot+=m[2];let r=Math.random()*tot,pick=MV[0];for(const m of MV){if(m[0]===sb.last)continue;r-=m[2];if(r<=0){pick=m;break}}
    sb.cur={a:pick[0],dur:pick[1],t0:now};sb.last=pick[0];sb.combo--;anim=pick[0];u=0}}
  const fs=this.sbf||(this.sbf={}),f=fs[id]||(fs[id]={x:0,y:0,facing:1,char:ch,anim:'idle',animU:0,sf:0,mf:0,move:null,state:'idle',trail:[],vx:0,vy:0,menu:true});
  const fy=y+h-4,sc=Math.min(.7,h*.78/(215*(ch.spriteScale||1))),big=anim==='special'||anim==='hyper',pu=Math.sin(Math.min(1,u)*Math.PI),att=anim!=='idle'&&anim!=='dash'&&!big;
  const fx=px+(att?pu*9*face:0);
  f.char=ch;f.skin=arcade.skinOf(id);f.anim=anim;f.animU=u;f.sf=now/16.667;f.facing=face;f.state='idle';f.move=null;f.x=fx;f.y=fy;
  g.save();g.beginPath();g.rect(PNL.x+6,y-10,PNL.w-12,h+18);g.clip();   // bleibt im oberen Subject-Data-Feld
  if(big){const a=g.createRadialGradient(fx,fy-70,4,fx,fy-70,120);a.addColorStop(0,col+(anim==='hyper'?'99':'66'));a.addColorStop(1,'#0000');g.globalCompositeOperation='lighter';g.globalAlpha=.25+.75*pu;g.fillStyle=a;g.fillRect(fx-130,y-30,260,h+60);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
  g.translate(fx,fy);g.scale(sc,sc);g.translate(-fx,-fy);
  drawFighter(g,f,now/1000,1,fy);
  g.restore();return true}
 // Profil rechts: Porträt, Name, Kurzbeschreibung, Werte, Stärken/Schwächen, Arcade-Gegner
 profile(g,id,arcade,t,W){const hud=this.hud,ch=CHARACTERS[id],col=ch?ch.glow||'#fff':'#3fe0ff';
  g.save();
  // Charakterdaten liegen in einer eigenen, eingelassenen Holo-Konsole = Spiegelbild der Combatant Bay (gleiche Größe, Schrägen/Akzente gespiegelt, Titel rechtsbündig).
  const panelGrad=g.createLinearGradient(0,PNL.y,0,PNL.y+PNL.h);
  panelGrad.addColorStop(0,'rgba(94,154,210,.08)');panelGrad.addColorStop(1,'rgba(94,154,210,.08)');
  this.consoleFrame(g,PNL_TOP,PNL_FLIP,panelGrad,true);this.consoleFrame(g,PNL_BOTTOM,PNL_FLIP,panelGrad,true);g.save();
  hud.lab(g,'SUBJECT DATA',PNL.x+PNL.w-18,122,9,'#83dce9','right',2,null,'700');g.restore();
  if(!ch){   // leerer Slot
   hud.fam(F_TECH,()=>hud.fancy(g,'EIGENE FIGUR',PX+16,162,40,['#ffffff',col],'left',col,t,false,false,400,2));
   this.wrap(g,'Lade deine Sprite-Sheets hoch, stelle Name, Moves und Werte ein und kämpfe mit deinem eigenen Charakter.',14,PW-30).forEach((l,k)=>hud.txt(g,l,PX+16,198+k*20,14,TXT,'left'));
   hud.txt(g,'Es reicht ein einziges Sheet (Idle); alles andere kannst du nach und nach ergänzen.',PX+16,262,12,DIM,'left');g.restore();return}
  // Porträt
  const py=116,ps=150,ph=170,pcx=PX+16+ps/2,pcy=py+ph/2;
  const ncw=PX+PW-(PX+16+ps+10),ncx=PNL.x+PNL.w/2-ncw/2;this.plate(g,ncx,py+13,ncw,89,col);   // Name + Beschreibung: Karte mittig im Subject-Data-Panel (gleiche Höhe wie vorher), liegt hinter dem Porträt – das verdeckt sie links etwas
  const pg=g.createRadialGradient(pcx,pcy+30,6,pcx,pcy+30,ps*.8);pg.addColorStop(0,col+'55');pg.addColorStop(1,'#0000');g.fillStyle=pg;g.fillRect(PX+8,py-6,ps+16,ph+12);
  g.save();
  if(!(ch&&ch.sprites)&&!drawFullFrame(g,ch,PX+16,py,ps,ph,arcade.skinOf(id))){g.fillStyle=col;g.font=`900 90px ${F_TECH}`;g.textAlign='center';g.fillText(ch.name[0],pcx,pcy+30)}
  g.restore();
  // Name + Beschreibung
  const tx=PX+16+ps+20;   // Text bleibt rechts neben dem Porträt (lesbar), Karte dahinter ist nach links gerückt
  const mcx=ncx+ncw/2,mtw=ncw-30;   // Textmitte = Mitte der Karte, Textbreite mit Rand links/rechts (nichts ragt über den Kartenrand)
  hud.fam(F_TECH,()=>{const nm=dig(ch.name);let nz=40;while(nz>14&&hud.mw(g,nm,nz,700)+nm.length*2+4>mtw)nz-=1;glitch(g,()=>this.fighterName(g,nm,mcx,py+44,nz,'center',col,t,true,2,this.hg&&this.hg[arcade.cursor]||0,true))});
  const parts=ch.desc.split(' · ');
  hud.fam(F_TECH,()=>{let dz=10,rows=[];const build=()=>{rows=[];parts.slice(0,2).forEach((q,qi)=>this.wrap(g,dig(q),dz,mtw-q.length).forEach(l=>rows.push([l,qi?col:TXT])))};build();while(rows.length>3&&dz>7){dz-=.5;build()}   // zentrierter Zeilenumbruch, höchstens 3 Zeilen in der Karte
   const st=Math.min(14,Math.max(10,28/Math.max(1,rows.length-1)));rows.forEach(([l,c],k)=>hud.lab(g,l,mcx,py+68+k*st,dz,c,'center',1,null,'700'))});
  if(ch&&ch.sprites)this.shadowBox(g,id,ch,arcade,PX+16,py,ps,ph,col);   // Schattenboxen ZULETZT gezeichnet: die Figur steht vor Namensschild und Schrift
  // Während des Starts: statt Werten/Stärken/Gegnern läuft das Kurzvideo der Figur (bleibt am Ende auf dem letzten Frame stehen)
  // Werte als Balken
  const bars=[['LEBEN',ch.hp,(ch.hp-700)/(1500-700)],['TEMPO',Math.round(ch.walk*100)+'%',ch.walk/1.4],['SCHADEN',Math.round(ch.dmg*100)+'%',ch.dmg/1.3],['ABWEHR',Math.round(100/(ch.def||1))+'%',(1/(ch.def||1))/1.3]];
  const lo=PNL_BOTTOM,pad=26,cx0=lo.x+pad,cw=lo.w-2*pad;   // Stats-Karten in die untere Grundkarte eingerückt
   const by=lo.y+24,bx=cx0,lw=84,bw=cw-lw-74;
  this.plate(g,bx-6,by-15,cw+12,92,col,7,false,true);   // Stats-Balken (Kartenform auf den Kopf gestellt)
  bars.forEach(([lab,val,v],k)=>{const y=by+k*22;v=Math.max(.04,Math.min(1,v));
   const dc=k%2?'#b98bff':'#7fe8ff';
   g.save();g.fillStyle=dc;g.shadowColor=dc;g.shadowBlur=6;g.fillRect(bx,y-2,3,6);g.restore();
   hud.fam(F_TECH,()=>hud.lab(g,lab,bx+8,y+4,10,'#b8dff2','left',1.8,null,'700'));
   hud.kBar(g,bx+lw+4,y-5,bw-4,9,v,col,t,5);
   hud.fam(F_TECH,()=>hud.lab(g,String(val),bx+lw+bw+10,y+4,11,'#f2fbff','left',1.2,col,'700'))});
  // Stärken / Schwächen
  let y=by+4*22+12;
  {let hb=0;hud.fam(F_TECH,()=>{hb=[ch.pros,ch.cons].filter(Boolean).reduce((a,q)=>a+this.wrap(g,dig(q),9,cw-52).length*12+6,0)});if(hb)this.plate(g,bx-6,y-15,cw+12,hb+10,col)}   // Stärken / Schwächen
  const block=(sign,txt,c)=>{if(!txt)return;let n=0;hud.fam(F_TECH,()=>{const lines=this.wrap(g,dig(txt),9,cw-52);n=lines.length;hud.lab(g,sign,bx,y,12,c,'left',0,null,'800');lines.forEach((l,k)=>hud.txt(g,dig(l),bx+cw/2,y+k*12,9,c,'center'))});y+=n*12+6};
  block('+',ch.pros,'#9fe8ff');block('–',ch.cons,'#c9b8ff');
  // Arcade-Gegner
  if(arcade.mode==='story'){y=Math.max(y+8,440);const c=CHAPTERS[arcade.chapter-1];   // Story: Kapitelinfo statt Arcade-Gegnerliste (ohne Kartenhintergrund)
   hud.fam(F_TECH,()=>{const mx=cw-14,fit=(s,sz)=>{while(sz>7&&hud.mw(g,s,sz)>mx)sz-=.5;return sz},
    s1=dig('STORY – KAPITEL '+c.id),s2=dig(c.name),s3=dig(c.enc.length-1+' Wellen · Boss: '+CHARACTERS[c.enc[c.enc.length-1].boss===1?'mantisAlpha':c.enc[c.enc.length-1].boss].name);
    hud.lab(g,s1,bx,y,fit(s1,11),DIM,'left',2,null,'700');hud.txt(g,s2,bx,y+24,fit(s2,16),'#7dff9a','left','#7dff9a');
    hud.txt(g,s3,bx,y+44,fit(s3,12),'#c9d0ff','left')})}
  g.restore()}

 skinDots(g,ch,cur,cx,y,sel){const n=skinCount(ch.sprites);if(n<2)return;   // kleine Farbpunkte unter dem Namen, aktive Farbe mit Ring
  g.save();for(let k=0;k<n;k++){const x=cx+(k-(n-1)/2)*16;const own=ownsSkin(ch.sprites,k);g.globalAlpha=own?1:.28;g.fillStyle=own?SKINS[ch.sprites][k].col:'#6a6f9a';g.beginPath();g.arc(x,y,k===cur?4.5:3.2,0,7);g.fill();g.globalAlpha=1;   // noch nicht freigeschaltete Farben (Booster): blass, grau
   if(k===cur){g.strokeStyle=sel?'#fff':'#ffffffaa';g.lineWidth=1.5;g.beginPath();g.arc(x,y,7,0,7);g.stroke()}}g.restore()}
 foot(g,arcade,t,W,label,hasCustom){const hud=this.hud,d=arcade.difficulty;
  if(hasCustom){const ft='E = EIGENE FIGUR BEARBEITEN';this.tagPlate(g,ft,W-24,532,10,'right','#8f7bff');hud.lab(g,ft,W-24,532,10,'#a899e0','right',2,null,'600')}
  if(arcade.mode==='story'){const c=CHAPTERS[arcade.chapter-1],nx=CHAPTERS[arcade.chapter],lock=nx&&!arcade.chapterOpen(arcade.chapter+1);   // Kapitelwahl (K / Klick): Kapitel 2+ erst nach Abschluss des Vorgängers
   hud.fam(F_TECH,()=>{
   })}}
 // Banderolen: nur Schrift, kein Hintergrund/Container – Lauftext nach links. Unten (BANDEROLE): AIToys.tech · Werbehinweis · Kawaii-Clothes (Hover auf einem Link: kräftigeres Leuchten + Unterstrich). Darüber (BANDEROLE2) die Demo-Hinweise, halb so schnell und gegenläufig (nach rechts).
 banderole(g){this.bandRow(g,BANDEROLE,BAND_ITEMS,BAND_GAP,BAND_LEN,true);this.bandRow(g,BANDEROLE2,BAND2_ITEMS,BAND2_GAP,BAND2_LEN,false)}
 bandRow(g,B,items,gap,len,withLinks){const hud=this.hud,now=(typeof performance!=='undefined'?performance.now():Date.now())/1000,off=(now*B.speed)%len,y=B.y+B.h-9,x0s=B.rev?off-len:-off;   // rev: Start um eine Schleifenlänge versetzt, dadurch läuft die Zeile nach rechts statt nach links
  // Seitlicher Opacity-Fade (INP-freundlich über kleine Zwischenfläche): Schrift zu den Rändern fast unsichtbar, zur Mitte volle Sichtbarkeit.
  // Die Zeile wird auf eine eigene Canvas gezeichnet, per destination-in-Maske links/rechts ausgefadet und dann geblittet – der Hintergrund dahinter bleibt unberührt.
  const tr=g.getTransform?g.getTransform():null,SS=tr&&tr.b===0&&tr.c===0&&tr.a>0&&typeof document!=='undefined'?tr.a:0;
  let cg=g,cv=null;
  if(SS){
    cv=B._fcv||(B._fcv=document.createElement('canvas'));
    const Wpx=Math.max(1,Math.ceil(W*SS)),Hpx=Math.max(1,Math.ceil(B.h*SS));
    if(cv.width!==Wpx||cv.height!==Hpx){cv.width=Wpx;cv.height=Hpx}
    cg=cv.getContext('2d');
    cg.setTransform(SS,0,0,SS,0,-B.y*SS);
    cg.clearRect(0,B.y,W,B.h);
  }
  cg.save();cg.beginPath();cg.rect(0,B.y,W,B.h);cg.clip();
  const hl=withLinks?BLINK_R.findIndex(r=>this.hovR===r):-1,best=withLinks?BLINK_R.map(()=>-1):null;if(withLinks)BLINK_R.forEach(r=>{r.x=-9999;r.w=0});
  for(let x0=x0s;x0<W;x0+=len){let pos=x0;
   for(const it of items){const w=bandW(it.label,B),x=pos;pos+=w+gap;
    if(x+w>0&&x<W){const isL=withLinks&&it.link>=0,h=isL&&hl===it.link,cx=x+w/2;
     if(isL){const vis=Math.min(x+w,W)-Math.max(x,0);if(vis>best[it.link]){best[it.link]=vis;BLINK_R[it.link].x=x;BLINK_R[it.link].w=w}}   // Klickfläche = sichtbarste Kopie des Links
     glitch(cg,()=>hud.lab(cg,it.label,cx,y,B.size,it.col||(isL?NEON_MINT:AD_COL),'center',B.sp,it.glow||(isL?(h?'hsla(168,100%,72%,.95)':NEON_MINT_GLOW):AD_GLOW),'700'));
     if(h){cg.save();cg.fillStyle=NEON_MINT;cg.shadowColor=NEON_MINT_GLOW;cg.shadowBlur=8;cg.fillRect(x+14,y+4,w-28,1);cg.restore()}}
   }}
  cg.restore();
  if(SS){
    cg.setTransform(1,0,0,1,0,0);
    cg.globalCompositeOperation='destination-in';
    const mg=cg.createLinearGradient(0,0,cv.width,0);
    mg.addColorStop(0,'rgba(0,0,0,0.07)');mg.addColorStop(.16,'rgba(0,0,0,0.35)');mg.addColorStop(.34,'rgba(0,0,0,1)');mg.addColorStop(.66,'rgba(0,0,0,1)');mg.addColorStop(.84,'rgba(0,0,0,0.35)');mg.addColorStop(1,'rgba(0,0,0,0.07)');
    cg.fillStyle=mg;cg.fillRect(0,0,cv.width,cv.height);
    cg.globalCompositeOperation='source-over';
    g.save();g.beginPath();g.rect(0,B.y,W,B.h);g.clip();g.drawImage(cv,0,B.y,W,B.h);g.restore();
  }}
modePill(g,A,t){const m=MODE_PILL,hud=this.hud,shown=A.mode==='aivsai'?'versus':A.mode,k=['arcade','story','versus','melee'].indexOf(shown);
  ['ARCADE','STORY','2 SPIELER','MELEE'].forEach((n,i)=>{const on=i===k,{x,w}=modeBtnRect(i);hud.kBtn(g,x,m.y,w,m.h,n,{col:i%2?'#b98bff':'#7fe8ff',on,dim:!on,t,size:12,blur:true,pod:true})});
  }
 title(g,t,W,sub,col='#9fe8ff'){const hud=this.hud;
  hud.fam(F_TECH,()=>drawLogo(g,W/2,62,42,'t:'+sub));
  hud.kSub(g,sub,W/2,88,13,col,4,t)}
 // ---- 2-Spieler-Modus: Kämpferwahl (zwei Cursor) ----
 drawVs(g,A,t,W,H){const hud=this.hud,v=A.vs,M=A.mode==='melee',AI=A.mode==='aivsai';
  // Beide Konsolen wie im Arcade-Menü: Bay links, Profil-Konsole rechts als exaktes Spiegelbild (consoleFrame)
  this.consoleFrame(g,BAY,BAY_FLIP,'rgba(10, 10, 18, 0.56)');this.consoleFrame(g,PNL_TOP,PNL_FLIP,'rgba(10, 10, 18, 0.72)',true);this.consoleFrame(g,PNL_BOTTOM,PNL_FLIP,'rgba(10, 10, 18, 0.72)',true);g.save();
  // Titel beide in der Bay (die Profil-Konsole rechts hat in der obersten Zeile „wählt …“ und keinen Platz für einen Titel)
  hud.lab(g,AI?'AI COMBAT LINK':'DUAL COMBAT LINK',BAY.x+18,122,9,'#78d8e7','left',2,null,'700');
  hud.lab(g,AI?'AUTONOMOUS SYNC':'PLAYER SYNC',BAY.x+BAY.w-18,122,9,'#83dce9','right',2,null,'700');g.restore();this.modePill(g,A,t);
  if(v.step===1)return this.drawStagePick(g,A,t,W,H);
  this.title(g,t,W,AI?'KI VS KI – WÄHLT EURE KÄMPFER':M?'MELEE – WÄHLT EURE KÄMPFER':'2 SPIELER – WÄHLT EURE KÄMPFER',AI?'#7fe8ff':M?'#bfe9ff':undefined);
  if(M)this.meleeOpts(g,A,t,W);
  const slots=Arcade.slotIds();
  this.vsRondell(g,A,t,1,slots);this.vsRondell(g,A,t,2,slots);
  // Profil rechts wie im Arcade-Menü, je Spieler ein Block; die senkrechten Spielerlinien sitzen links an der Konsole und – gespiegelt – rechts an der Bay
  g.save();this.consoleFrame(g,PNL_TOP,PNL_FLIP,'rgba(4,12,19,.82)',true);this.consoleFrame(g,PNL_BOTTOM,PNL_FLIP,'rgba(4,12,19,.82)',true);
  g.restore();
  this.vsProfile(g,A,t,1,slots[v.c1],104,P1C,M);this.vsProfile(g,A,t,2,slots[v.c2],304,P2C,M);
  // Fuß: Wartehinweis + Steuerung
  const one=v.locked[0]!==v.locked[1];
  if(one)this.plate(g,26,468,300,40,'#8f7bff',9);   // nur der Wartehinweis
  if(one&&Math.sin(t*.14)>-.4)hud.fam(F_DISP,()=>{const wt=`${AI?'WARTE AUF KI':'WARTE AUF SPIELER'} ${v.locked[0]?2:1}`;let wz=22;while(wz>10&&hud.mw(g,wt,wz,800)+wt.length*2>272)wz-=1;hud.fancy(g,wt,34,496,wz,['#ffffff','#9fe8ff'],'left','#8f7bff',t,false,false,400,2)});
  this.tagPlate(g,'ESC = ZURÜCK',W-24,516,10,'right','#8f7bff');hud.lab(g,'ESC = ZURÜCK',W-24,516,10,'#a899e0','right',2,null,'600')}
 // Ein Rondell im 2-Spieler-/Melee-Menü (pl = 1 oben, 2 unten): gleiche Logik wie carousel(), kleiner, mit Spielerfarbe, Name-Tag und ✔ bei Bestätigung
 vsRondell(g,A,t,pl,slots){const hud=this.hud,v=A.vs,N=slots.length,cur=pl===1?v.c1:v.c2,lk=v.locked[pl-1],pc=pl===1?P1C:P2C,y0=vsY0(pl),base0=y0+132,sideB=y0+122,
   dt=this._vt&&this._vt[pl]!=null?Math.min(6,Math.max(0,t-this._vt[pl])):9;(this._vt=this._vt||{})[pl]=t;
  this.vrp=this.vrp||{};if(this.vrp[pl]==null||!isFinite(this.vrp[pl]))this.vrp[pl]=cur;
  let df=((cur-this.vrp[pl])%N+N)%N;if(df>N/2)df-=N;
  this.vrp[pl]+=Math.abs(df)<.002?df:df*(1-Math.exp(-dt*.24));this.vrp[pl]=((this.vrp[pl]%N)+N)%N;
  const items=[];for(let i=0;i<N;i++){let d=((i-this.vrp[pl])%N+N)%N;if(d>N/2)d-=N;if(Math.abs(d)<=1.7)items.push({i,d})}
  items.sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
  const lerp=(a,b,k)=>a+(b-a)*k;let fogDone=false;
  for(const{i,d}of items){const id=slots[i],ch=CHARACTERS[id],ad=Math.min(1,Math.abs(d)),sel=Math.abs(d)<.5,cx=VCAR.cx+d*VCAR.spacing,base=lerp(base0,sideB,ad),
    fade=Math.abs(d)>1?Math.max(0,1-(Math.abs(d)-1)/.7):1,col=sel?pc:(ch.glow||'#fff');
   if(!fogDone&&Math.abs(d)<=.5){fogDone=true;this.vsFog(g,pl,ch,pc,t,dt)}   // Nebelebene: hinter der gewählten Figur, vor den übrigen
   g.save();g.globalAlpha=lerp(1,.5,ad)*fade;
   // Player-specific docking capsule, machined black chrome with a live edge light.
   const dw=lerp(108,78,ad),dh=lerp(126,102,ad),dx=cx-dw/2,dy=base-dh+16;
   this.liquid(g,{x:dx,y:dy,w:dw,h:dh},12,false,sel?1:.72);
   g.fillStyle=pc;g.globalAlpha*=sel?.8:.24;g.fillRect(dx+10,dy+dh-13,dw-20,1.5);g.globalAlpha=lerp(1,.5,ad)*fade;
   if(sel){g.shadowColor=pc;g.shadowBlur=15;g.strokeStyle=pc;g.lineWidth=1;hud.kChamfer(g,dx-2,dy-2,dw+4,dh+4,14);g.stroke();g.shadowBlur=0}
   {const hr=this.hovR,hk=pl+':'+i;this.hg=this.hg||{};const hit=hr&&Math.abs(hr.x+hr.w/2-cx)<dw*.3&&Math.abs(hr.y+hr.h/2-(dy+dh/2))<dh*.3,cv=this.hg[hk]||0,gh=this.hg[hk]=cv+((hit?1:0)-cv)*(1-Math.exp(-dt*.3));if(gh>.01){g.save();g.globalCompositeOperation='lighter';const a0=g.globalAlpha;g.fillStyle=pc;g.globalAlpha=a0*gh*.16;hud.kChamfer(g,dx,dy,dw,dh,14);g.fill();g.strokeStyle=pc;g.shadowColor=pc;g.shadowBlur=30;g.lineJoin='round';[[22,.07],[14,.12],[8,.2],[3,.6],[1.5,1]].forEach(([lw,ga])=>{g.lineWidth=lw;g.globalAlpha=a0*gh*ga;hud.kChamfer(g,dx,dy,dw,dh,14);g.stroke()});g.restore()}}
   const rw=lerp(66,34,ad),gl=g.createRadialGradient(cx,base+4,2,cx,base+4,rw);gl.addColorStop(0,col+(ad<.5?'aa':'33'));gl.addColorStop(1,'#0000');g.fillStyle=gl;g.beginPath();g.ellipse(cx,base+4,rw,rw*.22,0,0,7);g.fill();
   const f=this.fake(id,t/2),sc=lerp(VCAR.sc,VCAR.scSide,ad)*(FIG[id]||1);f.skin=sel?A.vsSkinOf(pl):0;f.x=cx;f.y=base;g.save();g.translate(cx,base);g.scale(sc,sc);g.translate(-cx,-base);drawFighter(g,f,t/60,1,base);g.restore();
   hud.fam(F_TECH,()=>glitch(g,()=>this.fighterName(g,dig(ch.name),cx,base+lerp(26,18,ad),lerp(22,13,ad),'center',pc,t,sel,1.2,this.hg&&this.hg[pl+':'+i]||0,false)));
   if(sel)this.skinDots(g,ch,A.vsSkinOf(pl),cx,base+42,true);
   g.restore()}
  // Kleiner Spieler-Marker oberhalb des Rondells; sitzt bewusst außerhalb der Kämpfer-Silhouette.
  const lab=A.mode==='aivsai'?'KI '+pl:(A.mode==='melee'&&A.cpu&&pl===2)?'CPU':'P'+pl,pu=.5+.5*Math.sin(t*.14);
  g.save();g.globalAlpha=.7+.3*pu;g.shadowColor=pc;g.shadowBlur=8;g.strokeStyle=pc;g.lineWidth=1.5;g.beginPath();g.arc(VCAR.cx-13,y0+11,4.5,0,7);g.stroke();g.fillStyle=pc;g.beginPath();g.arc(VCAR.cx-13,y0+11,1.8,0,7);g.fill();g.restore();
  hud.txt(g,lab+(lk?'  ✓':''),VCAR.cx-4,y0+15,11,lk?'#ffffff':pc,'left',1,pc)}

 // Ein Spieler-Block im 2P-/Melee-Menü: Porträt, Name, Beschreibung, Balken, Stärken/Schwächen (wie das Arcade-Profil, nur kompakter)
 vsProfile(g,A,t,pl,id,y0,pc,M){const hud=this.hud,ch=CHARACTERS[id],col=ch.glow||'#fff',lk=A.vs.locked[pl-1];
  const ps=92,ph=104,px=PX+14,py=y0+10,pcx=px+ps/2,pcy=py+ph/2;
  g.save();const pg=g.createRadialGradient(pcx,pcy+24,5,pcx,pcy+24,ps*.8);pg.addColorStop(0,col+'55');pg.addColorStop(1,'#0000');g.fillStyle=pg;g.fillRect(px-8,py-6,ps+16,ph+12);
  if(!drawFullFrame(g,ch,px,py,ps,ph,A.vsSkinOf(pl))){g.fillStyle=col;g.font=`900 60px ${F_TECH}`;g.textAlign='center';g.fillText(ch.name[0],pcx,pcy+20)}
  g.restore();
  const tx=px+ps+16,rw=PX+PW-8;
  {let hs=(A.mode==='aivsai'?'KI '+pl:(M&&A.cpu&&pl===2?'CPU':`SPIELER ${pl}`))+(skinCount(ch.sprites)>1?'  ·  '+skinName(ch.sprites,A.vsSkinOf(pl)).toUpperCase():'');hud.fam(F_TECH,()=>{while(hs.length>6&&hud.mw(g,hs,11,800)+hs.length*2>rw-tx-84)hs=hs.slice(0,-2)});hud.lab(g,hs,tx,y0+20,11,pc,'left',2,pc,'800')}   // Kopfzeile kürzt sich, bevor sie in „wählt …“ läuft
  hud.txt(g,lk?'✔ BEREIT':'wählt …',rw,y0+20,12,lk?'#9fe8ff':DIM,'right');
  let vnz=32;hud.fam(F_TECH,()=>{const dn=dig(ch.name);while(vnz>12&&hud.mw(g,dn,vnz,900)+dn.length*2+4>rw-tx-6)vnz-=1});   // Name passt in die Konsolenbreite
  hud.fam(F_TECH,()=>glitch(g,()=>this.fighterName(g,dig(ch.name),tx,y0+54,vnz,'left',col,t,true,2,this.hg&&this.hg[pl+':'+(pl===1?A.vs.c1:A.vs.c2)]||0,true)));
  const parts=ch.desc.split(' · ');hud.fam(F_TECH,()=>{const dz=q=>{let z=10;while(z>6.5&&hud.mw(g,q,z,700)+q.length>rw-tx-6)z-=.5;return z},p0=dig(parts[0]),p1=parts[1]&&dig(parts[1]);hud.lab(g,p0,tx,y0+74,dz(p0),TXT,'left',1,null,'700');if(p1)hud.lab(g,p1,tx,y0+90,dz(p1),col,'left',1,null,'700')});
  const all=[['LEBEN',ch.hp,(ch.hp-700)/(1500-700)],['TEMPO',Math.round(ch.walk*100)+'%',ch.walk/1.4],['SCHADEN',Math.round(ch.dmg*100)+'%',ch.dmg/1.3],['ABWEHR',Math.round(100/(ch.def||1))+'%',(1/(ch.def||1))/1.3]];
  const bars=M?all.slice(1):all,by=y0+(M?112:106),lw=72,bw=PW-(tx-PX)-lw-56,st=M?18:15;
  this.plate(g,tx-8,by-13,rw-tx+8,bars.length*st+6,col,6,true,true);   // Stats-Balken (Kartenform auf den Kopf gestellt)
  bars.forEach(([lab,val,vv],k)=>{const y=by+k*st;vv=Math.max(.04,Math.min(1,vv));
   const dc=k%2?'#b98bff':'#7fe8ff';
   g.save();g.fillStyle=dc;g.shadowColor=dc;g.shadowBlur=5;g.fillRect(tx,y-2,2.5,5.5);g.restore();
   hud.fam(F_TECH,()=>hud.lab(g,lab,tx+7,y+4,9.5,'#b8dff2','left',1.5,null,'700'));hud.kBar(g,tx+lw+2,y-4,bw-2,8,vv,col,t,4);
   hud.fam(F_TECH,()=>hud.lab(g,String(val),tx+lw+bw+8,y+4,10.5,'#f2fbff','left',1,col,'700'))});
  // Stärken / Schwächen: Text (GROSS gemessen, wie gezeichnet) mittig in der Karte, zentriert umgebrochen; Schrift schrumpft nur so weit, dass alles in den knappen Platz bis zur nächsten Konsole passt
  const sy=y0+174;
  if(ch.pros||ch.cons)hud.fam(F_TECH,()=>{
   const uw=rw-px-16-34,ccx=(px-8+rw)/2,mk=sz=>{const R=[];[['+',ch.pros,'#9fe8ff'],['–',ch.cons,'#c9b8ff']].forEach(([sg,q,c])=>{if(!q)return;this.wrap(g,dig(q),sz,uw).forEach((l,k)=>R.push({sg:k?'':sg,l,c}))});return R};
   let sz=10,R=mk(sz);while(sz>7&&R.length*(sz>=10?15:sz*1.25)>(sz>=10?30:31)+.1){sz-=1;R=mk(sz)}
   const st=sz>=10?15:sz*1.25,n=R.length;
   this.plate(g,px-8,sy-13,rw-px+8,(n-1)*st+(n>2?18:24),col,6);   // Stärken / Schwächen
   R.forEach((o,k)=>{if(o.sg)hud.lab(g,o.sg,px,sy+k*st,sz+3,o.c,'left',0,null,'800');hud.txt(g,o.l,ccx,sy+k*st,sz,o.c,'center')})})}
 // Melee-Optionen (rechts oben, klickbar): Spieler 2 = Mensch/CPU (B), CPU-Stärke (▲▼ bzw. Klick), Stocks (T)
 meleeOpts(g,A,t,W){const hud=this.hud,c='#bfe9ff',on='#9fe8ff';
  const row=(i,txt,col,hot)=>{const r=MELEE_OPTS[i];hud.kBtn(g,r.x,r.y,r.w,r.h,txt,{col,on:hot,dim:i===0&&!hot,t,size:i?10:12,flip:true,blur:true})};   // flip: rechte Leiste = Spiegelbild der linken
  row(0,'GEGEN CPU',A.cpu?on:c,A.cpu);
  if(A.cpu){row(1,`CPU: ${DIFF[A.difficulty]}`,DCOL[A.difficulty],true);row(2,`STOCKS: ${A.stocks}`,c,false)}   // nur bei aktivem CPU sichtbar
  const lr=MELEE_OPTS[A.cpu?1:0];
  hud.txt(g,A.cpu?'klicken oder  B · ▲▼ · T':'klicken oder  B · T',W-14,lr.y+lr.h+14,10,'#8f95d8','right')}
 // ---- 2-Spieler-Modus: Stage-Wahl ----
 drawStagePick(g,A,t,W,H){const hud=this.hud,v=A.vs,N=THEMES.length+1,slots=Arcade.slotIds(),fitSz=(sz,s,mx,w=800)=>{while(sz>7&&hud.mw(g,s,sz,w)>mx)sz-=.5;return sz};
  // Stage-Wahl: großes Saphirglas-Deck mit Leiterbahnen im Hintergrund (wie Combatant Bay / Shop)
  g.save();const sdR={x:24,y:138,w:912,h:302};this.glassPanel(g,sdR,'#7fe8ff',.96,20,false,true,true,false,CONSOLE_TINT);
  {const clip=()=>hud.kChamfer(g,sdR.x+1,sdR.y+1,sdR.w-2,sdR.h-2,20);if(PCB.mode==='tesla')teslaPanel(g,sdR,clip);else pcbPanel(g,sdR,clip)}
  hud.lab(g,'TACTICAL ENVIRONMENT SELECT  /  STAGE DATA',44,384,9,'#78d8e7','left',2,null,'700');g.restore();
  if(this.ln&&this.ln.vs)return this.drawVsLaunch(g,A,t,W,H,slots);
  this.title(g,t,W,A.mode==='aivsai'?'KI VS KI – STAGE WÄHLEN':A.mode==='melee'?'MELEE – STAGE WÄHLEN':'STAGE WÄHLEN',A.mode==='aivsai'?'#7fe8ff':A.mode==='melee'?'#bfe9ff':undefined);
  for(let i=0;i<N;i++){const b=stageRect(i,N),T=THEMES[i],sel=v.stage===i,pulse=.5+.5*Math.sin(t*.12),cx=b.x+b.w/2,col=T?T.lights[0]:'#9fe8ff',lk=!A.stageOpen(i);
   const sc=sel?1.06+.01*pulse:.96,w=b.w*sc,h=b.h*sc,r={x:cx-w/2,y:b.y+b.h/2-h/2,w,h};   // echte gezeichnete Karte (skaliert), Highlight-Rahmen bezieht sich auf DIESE Fläche
   g.save();g.globalAlpha=sel?1:.72;
   this.liquid(g,r,14,false,sel?1:.82);   // identische Liquid-Glass-Karten wie in der Charakterwahl
   g.save();hud.kChamfer(g,r.x,r.y,r.w,r.h,14);g.clip();
   const im=T&&stagePreview(i);
   if(im&&im.complete&&im.naturalWidth){const k=Math.max(r.w/im.naturalWidth,r.h/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;g.drawImage(im,cx-dw/2,r.y+r.h/2-dh/2,dw,dh)}   // echtes Vorschaubild des Kampf-Hintergrunds
   else{const gr=g.createLinearGradient(0,r.y,0,r.y+r.h);gr.addColorStop(0,T?T.sky[1]:'#1a1240');gr.addColorStop(.6,T?T.sky[3]:'#120a2c');gr.addColorStop(1,T?T.floor[0]:'#0a0618');g.fillStyle=gr;g.fillRect(r.x,r.y,r.w,r.h)}
   const shade=g.createLinearGradient(0,r.y+r.h*.42,0,r.y+r.h);shade.addColorStop(0,'rgba(4,7,18,0)');shade.addColorStop(.55,'rgba(4,7,18,.55)');shade.addColorStop(1,'rgba(4,7,18,.92)');g.fillStyle=shade;g.fillRect(r.x,r.y,r.w,r.h);
   const gl=g.createLinearGradient(0,r.y,0,r.y+r.h*.55);gl.addColorStop(0,'rgba(255,255,255,.26)');gl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(r.x,r.y,r.w,r.h*.55);
   hud.lab(g,T?`STAGE ${String(i+1).padStart(2,'0')}`:'WILDCARD',r.x+12,r.y+16,9,'#9fe8ff','left',2,null,'800');
   if(!T)hud.fancy(g,'?',cx,r.y+r.h*.46,64,['#ffffff','#8f7bff'],'center','#8f7bff',t);
   g.restore();
   g.save();hud.kChamfer(g,r.x,r.y,r.w,r.h,14);g.strokeStyle=col;g.globalAlpha=sel?1:.62;g.lineWidth=sel?1.6:1;g.shadowColor=col;g.shadowBlur=sel?14:0;g.stroke();g.shadowBlur=0;g.restore();   // Rahmen exakt auf der Kartenkante, kein Außenabstand
   if(lk){g.save();g.globalAlpha=.66;g.fillStyle='#04020a';hud.kChamfer(g,r.x,r.y,r.w,r.h,14);g.fill();g.restore();hud.fancy(g,'GESPERRT',cx,r.y+r.h/2+8,20,['#ffffff','#8f7bff'],'center','#8f7bff',t)}
   hud.fam(F_TECH,()=>{const n1=dig(T?T.name:'ZUFALL'),n2=dig(lk?'per Booster freischalten':T?T.desc:'neu bei jeder Revanche');hud.fancy(g,n1,cx,r.y+r.h-30,fitSz(T?17:20,n1,r.w-16),['#ffffff',col],'center',col,t,true);hud.txt(g,n2,cx,r.y+r.h-12,fitSz(11,n2,r.w-16,600),lk?'#ffd23f':'#d6c8ff','center')});g.restore()}
  hud.fam(F_TECH,()=>{hud.fancy(g,dig(CHARACTERS[slots[v.c1]].name),W*.25,402,22,['#ffffff',P1C],'center',P1C,t);hud.fancy(g,'VS',W/2,402,26,['#ffffff','#9fe8ff'],'center','#8f7bff',t);hud.fancy(g,dig(CHARACTERS[slots[v.c2]].name),W*.75,402,22,['#ffffff',P2C],'center',P2C,t)});
  hud.txt(g,A.mode==='aivsai'?'KI 1':'SPIELER 1',W*.25,420,11,'#9fe8ff','center');hud.txt(g,A.mode==='aivsai'?'KI 2':'SPIELER 2',W*.75,420,11,'#c9a0ff','center');
  hud.txt(g,'A / D  oder  ◀ / ▶  Stage wählen',W/2,466,14,'#d6c8ff','center');
  if(Math.sin(t*.14)>-.4)hud.fancy(g,'ENTER / G / KLICK – KAMPF STARTEN',W/2,502,22,['#ffffff','#9fe8ff'],'center','#8f7bff',t);
  hud.txt(g,'ESC = zurück zur Kämpferwahl',14,530,11,'#7d6fb0','left')}
 // 2-Spieler/Melee-Start: statt der Stage-Karten laufen die beiden Kurzvideos nebeneinander, dazu das Feuerwerk; danach beginnt der Kampf
 drawVsLaunch(g,A,t,W,H,slots){const hud=this.hud,ln=this.ln,v=A.vs,M=A.mode==='melee',AI=A.mode==='aivsai';
  this.title(g,t,W,AI?'KI VS KI':M?'MELEE':'2 SPIELER',AI?'#7fe8ff':M?'#bfe9ff':undefined);
  const w=400,h=225,y=118,xs=[W*.25-w/2,W*.75-w/2],vv=[ln.vid,ln.vid2],ids=[ln.id,ln.id2],cols=[ln.col,ln.col2],al=Math.min(1,ln.t/10);
  for(let i=0;i<2;i++){if(vv[i]&&vv[i].paused&&!vv[i].ended&&vv[i].readyState>=2){try{vv[i].play()}catch(e){}}
   if(this.vidReady(vv[i])){this.vidPanel(g,vv[i],xs[i],y,w,h,cols[i],al,ln.flash);this.vidText(g,ids[i],xs[i]+18,y+h-50,38,cols[i],Math.min(1,Math.max(0,(ln.t-15)/20)),t)}
   else{this.vidPanel(g,null,xs[i],y,w,h,cols[i],al,ln.flash);const ch=CHARACTERS[ids[i]];g.save();g.globalAlpha=al;if(ch&&!drawFullFrame(g,ch,xs[i]+w/2-60,y+10,120,h-20,A.vsSkinOf(i+1))){g.fillStyle=cols[i];g.font=`900 80px ${F_TECH}`;g.textAlign='center';g.fillText(ch.name[0],xs[i]+w/2,y+h/2+28)}g.restore()}}
  hud.fancy(g,CHARACTERS[ids[0]].name,W*.25,372,26,['#ffffff',P1C],'center',P1C,t);hud.fancy(g,'VS',W/2,236,34,['#ffffff','#9fe8ff'],'center','#8f7bff',t);hud.fancy(g,CHARACTERS[ids[1]].name,W*.75,372,26,['#ffffff',P2C],'center',P2C,t);
  hud.txt(g,AI?'KI 2':M&&A.cpu?'CPU':'SPIELER 2',W*.75,392,11,'#c9a0ff','center');hud.txt(g,AI?'KI 1':'SPIELER 1',W*.25,392,11,'#9fe8ff','center');
  this.stepLaunch(t,W/2);if(this.fw)this.fw.draw(g);this._lt=t;void v}
}
