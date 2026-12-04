import{H,W}from'../core/config.js';
import{CHARACTERS}from'../core/characters.js';
import{isItem}from'../core/items.js';
import{CARDS,CHAR_REQ,CHAR_SHOP,LOOT,availablePacks,packCount,RARITY,SHOP,SKIN_POOL,STAGE_NAMES,STAGE_POOL,FREE_STAGES,canBuy,canBuyChar,cardsOwned,charReqMet,ownsChar,ownsSkin,ownsStage,sellPreview,sellable,shopCount}from'../core/loot.js';
import{drawFrameScaled,drawFullFrame,groupScale}from'./sprites.js';



import{skinName}from'./skins.js';
import{F_TECH}from'./fonts.js';
import{NEON_MINT,NEON_MINT_GLOW}from'./fonts.js';
import{glitch}from'./titlefx.js';
import{drawSlots,slotOpenRect}from'./slotui.js';
import{teslaPanel}from'./tesla.js';
import{PCB,pcbPanel}from'./pcb.js';
// Booster-Overlay (Taste B im Startmenü bzw. nach Story-Ende): Übersicht mit Sammlung, Booster öffnen mit Karten-Aufdeckung, Shop (Taste P / Button) zum Kaufen von Boostern für Coins.
// u = {open, mode:'main'|'reveal'|'shop'|'sell' (Karten gegen Coins tauschen; u.sell = {kartenId:anzahl}), rewards, t, sel, msg, msgAt}  (Zustand liegt in renderer.lootUi, Tasten in main.js)
export const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
// Sammelkarten-Bild (window.__CARDS__[id], vom Build aus assets/cards/<id>.png|webp|jpg eingebettet); null, solange es fehlt oder lädt
export function cardImg(id){const S=typeof window!=='undefined'&&window.__CARDS__&&window.__CARDS__[id];if(!S||typeof Image==='undefined')return null;
 cardImg.c=cardImg.c||{};let im=cardImg.c[id];if(!im){im=cardImg.c[id]=new Image();im.src=S}return im.complete&&im.naturalWidth>0?im:null}
export function cover(g,im,x,y,w,h){const k=Math.max(w/im.naturalWidth,h/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(im,x+(w-dw)/2,y+(h-dh)/2,dw,dh);g.restore()}
// Abgerundetes Rechteck (Pfad) – Sammelkarten haben runde statt abgeschnittene Ecken
function rr(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.arcTo(x+w,y,x+w,y+r,r);g.lineTo(x+w,y+h-r);g.arcTo(x+w,y+h,x+w-r,y+h,r);g.lineTo(x+r,y+h);g.arcTo(x,y+h,x,y+h-r,r);g.lineTo(x,y+r);g.arcTo(x,y,x+r,y,r);g.closePath()}
export function card(g,hud,x,y,w,h,col,t1,t2,t3,flip=1,img=null){
 const fs=(b,s)=>Math.round(Math.min(b,w*1.65/Math.max(6,String(s).length)));g.save();g.translate(x+w/2,y+h/2);g.scale(Math.max(.025,Math.abs(flip)),1);const front=flip>=0,bx=-w/2,by=-h/2;const bk=front?null:cardImg('back');   // Rückseite: assets/cards/back.webp (tools/make-cardback.py); fehlt das Bild, bleibt die alte Text-Rückseite
 // Machined card chassis, raised outer lip and deep black-glass inset.
 g.shadowColor=front?col:bk?'#a56bff':'#6a9aa8';g.shadowBlur=front?18:8;g.fillStyle='#03080d';rr(g,bx,by,w,h,10);g.fill();g.shadowBlur=0;
 const shell=g.createLinearGradient(bx,by,bx+w,by+h);shell.addColorStop(0,'#b9d1d5');shell.addColorStop(.12,'#354a52');shell.addColorStop(.42,'#0b151c');shell.addColorStop(.78,'#24363e');shell.addColorStop(1,'#050b10');g.fillStyle=shell;rr(g,bx+2,by+2,w-4,h-4,8);g.fill();
 g.strokeStyle=front?col:'rgba(171,214,222,.55)';g.lineWidth=1.2;rr(g,bx+3,by+3,w-6,h-6,7);g.stroke();
 g.save();rr(g,bx+7,by+7,w-14,h-14,4);g.clip();const well=g.createLinearGradient(0,by+7,0,by+h-7);well.addColorStop(0,'#142630');well.addColorStop(.4,'#061018');well.addColorStop(1,'#020609');g.fillStyle=well;g.fillRect(bx+7,by+7,w-14,h-14);
 if(front&&img){cover(g,img,bx+8,by+8,w-16,h-16);const fade=g.createLinearGradient(0,by+h*.55,0,by+h*.86);fade.addColorStop(0,'#02060900');fade.addColorStop(1,'#020609ee');g.fillStyle=fade;g.fillRect(bx+8,by+h*.55,w-16,h*.31)}
 const sheen=g.createLinearGradient(bx,by,bx+w,by+h);sheen.addColorStop(0,'rgba(255,255,255,.16)');sheen.addColorStop(.22,'rgba(255,255,255,.025)');sheen.addColorStop(.52,'rgba(90,224,235,.035)');sheen.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=sheen;g.fillRect(bx+7,by+7,w-14,h-14);
 g.restore();
 if(bk){g.save();rr(g,bx+2,by+2,w-4,h-4,8);g.clip();g.drawImage(bk,bx+2,by+2,w-4,h-4);g.restore()}   // Rückseite füllt die ganze Karte
 // Corner fasteners and a small energized spine.
 if(!bk){g.fillStyle='#d7f7fa';for(const [xx,yy] of [[bx+11,by+11],[bx+w-11,by+11],[bx+11,by+h-11],[bx+w-11,by+h-11]]){g.beginPath();g.arc(xx,yy,1.8,0,Math.PI*2);g.fill()}
 g.fillStyle=col;g.shadowColor=col;g.shadowBlur=9;g.fillRect(bx+10,by+15,2,h-30);g.shadowBlur=0}
 if(front){if(img){hud.txt(g,t1,0,h/2-h*.16,fs(h*.075,t1),'#f5ffff','center',col);hud.txt(g,t2+(t3?'  /  '+t3:''),0,h/2-h*.09,fs(h*.042,t2+(t3?'  /  '+t3:'')),col,'center')}
  else{hud.txt(g,t1,0,-h*.22,fs(h*.105,t1),'#f5ffff','center',col);hud.txt(g,t2,0,0,fs(h*.09,t2),col,'center');hud.txt(g,t3,0,h*.27,fs(h*.065,t3),'#a9cbd0','center')}
 }else if(!bk){hud.fam('900 22px Orbitron, sans-serif',()=>hud.fancy(g,'H!T',0,-4,Math.round(h*.24),['#eaffff',col],'center',col,0,false,false,900,2));hud.txt(g,'SEALED DATA',0,h*.24,Math.round(h*.06),'#9bbcc2','center')}
 g.restore()}


// Inhalt der Preis-Karte: Farbe, drei Textzeilen, id = Sammelkarten-Bild (falls vorhanden)
export function prizeFace(r){if(r.type==='coins')return{col:'#ffd23f',t1:'COINS',t2:'+'+r.n,t3:r.big?'KORVUS-Spezialpreis':'für den Shop',id:null};
 if(r.type==='ticket')return{col:'#ff7ae6',t1:'LOS-TICKET',t2:'+'+r.n,t3:'für Verlosungen',id:null};
 if(r.type==='golden')return{col:'#ffd23f',t1:'GOLDEN TICKET',t2:'T-SHIRT',t3:r.demo?'DEMO · ohne Gewinnanspruch':'sofort gewonnen · keine Verlosung',id:null};
 if(r.type==='card')return{col:RARITY[r.r].c,t1:r.name,t2:RARITY[r.r].n,t3:r.isNew?'NEU!':'schon gesammelt',id:r.id};
 if(r.type==='stage')return{col:'#8f7bff',t1:'NEUE STAGE',t2:r.name,t3:'NEU · 2 Spieler / Melee',id:null};
 return{col:r.col,t1:r.char.toUpperCase()+' SKIN',t2:r.name,t3:'NEU · Taste C im Menü',id:null}}
// ---- Shop: Klickflächen (logische 960×540) ----
export const inR=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
export const SHOP_ONLINE_URL='https://kawaii-clothes.onrender.com/';
export const shopViewport=()=>({x:56,y:146,w:W-112,h:260});
const SHOP_CARD_W=196,SHOP_CARD_GAP=18,SHOP_CARD_H=250;
export const shopOnlineIndex=()=>shopCount();   // zusätzliche Karte hinter den kaufbaren Angeboten
export const shopTotal=()=>shopCount()+1;
export const shopCardRect=i=>{const V=shopViewport();return{x:V.x+i*(SHOP_CARD_W+SHOP_CARD_GAP),y:V.y,w:SHOP_CARD_W,h:SHOP_CARD_H}};
export const shopMaxScroll=()=>Math.max(0,shopTotal()*SHOP_CARD_W+(shopTotal()-1)*SHOP_CARD_GAP-shopViewport().w);
export const shopScroll=u=>Math.max(0,Math.min(shopMaxScroll(),(u&&u.shopScroll)||0));
export const shopCardScreenRect=(i,u)=>{const r=shopCardRect(i);r.x-=shopScroll(u);return r};
export const shopEnsureVisible=u=>{const V=shopViewport(),r=shopCardRect(u.sel|0),s=shopScroll(u);if(r.x<s)u.shopScroll=r.x;else if(r.x+r.w>s+V.w)u.shopScroll=r.x+r.w-V.w};
export const shopArrowRects=()=>{const V=shopViewport(),y=V.y+V.h/2-18;return[{x:V.x-28,y,w:22,h:36},{x:V.x+V.w+6,y,w:22,h:36}]};
export const hitShopArrow=(lx,ly)=>{const a=shopArrowRects();return inR(a[0],lx,ly)?-1:inR(a[1],lx,ly)?1:0};
export const shopBackRect=()=>({x:W/2-80,y:H-84,w:160,h:28});
// Leiste oben rechts (STARTSEITE · SHOP · BOOSTER · COINS): exakt an der Mittelachse gespiegelte Modus-Leiste links (MODE_PILL in select.js: gleiche Knopfgröße, gleiche Abstände, gleiche Höhe, gleicher Abstand zum Titel)
const topBtn=i=>{const k=3-i,w=73.5,x=14+k*74;return{x:W-(x+w),y:12,w,h:20}};   // Spiegel der Modus-Leiste (select.js modeBtnRect): 73,5 px breit, 0,5 px Abstand
export const shopSelRect=()=>topBtn(1);
export const hitShopSel=(lx,ly)=>inR(shopSelRect(),lx,ly);
export const startSelRect=()=>topBtn(0);   // „STARTSEITE“: 1. Knopf der Leiste (Spiegel von MELEE links), führt zurück zur Startseite mit dem Demokampf
export const hitStartSel=(lx,ly)=>inR(startSelRect(),lx,ly);
export const boosterRect=()=>topBtn(2);   // Booster-Zähler oben rechts
export const coinsRect=()=>topBtn(3);   // Coins-Anzeige (Spiegel von ARCADE links)
export const lootOpenRect=()=>({x:W/2-196,y:H-62,w:186,h:26});
export const lootCloseRect=()=>({x:W/2+10,y:H-62,w:186,h:26});   // Booster-Übersicht: „Booster öffnen“ / „Schließen“ per Maus
export const sellBtnRect=()=>({x:18,y:16,w:150,h:28});   // „TAUSCHEN“-Knopf (Karten gegen Coins) links oben in der Booster-Übersicht; im Tausch-Modus liegt „ALLE DOPPELTEN“ auf shopBtnRect
export const shopBtnRect=()=>({x:W-168,y:16,w:150,h:28});   // „SHOP“-Knopf in der Booster-Übersicht
export function hitShopCard(lx,ly,u){const x=lx+shopScroll(u);for(let i=0;i<shopTotal();i++)if(inR(shopCardRect(i),x,ly))return i;return -1}
export const hitShopBack=(lx,ly)=>inR(shopBackRect(),lx,ly);
export const hitShopBtn=(lx,ly)=>inR(shopBtnRect(),lx,ly);
export const hitSellBtn=(lx,ly)=>inR(sellBtnRect(),lx,ly);
// Pack-Sprites (assets/packs/CardPacks.png, vom Build als window.__PACKS__ eingebettet): 9 Farben (Spalten c) x 20 Motive (Zeilen d), je 84x154 Pixel
export const PACK={cols:9,rows:20,x0:3,y0:3,pw:84,ph:154,gx:95,gy:157};
export function packImg(){const S=typeof window!=='undefined'&&window.__PACKS__;if(!S||typeof Image==='undefined')return null;
 if(!packImg.im){packImg.im=new Image();packImg.im.src=S}const im=packImg.im;return im.complete&&im.naturalWidth>0?im:null}
export function shirtImg(){const S=typeof window!=='undefined'&&window.__SHIRTIMG__;if(!S||typeof Image==='undefined')return null;
 if(!shirtImg.im){shirtImg.im=new Image();shirtImg.im.src=S}const im=shirtImg.im;return im.complete&&im.naturalWidth>0?im:null}
export const packStyle=(rnd=Math.random)=>({d:Math.floor(rnd()*PACK.rows),c:Math.floor(rnd()*PACK.cols),k:'first'});   // Standard-Pack = „First Edition Ultimate Pack“ (k); d/c = altes Sheet als Fallback, falls die Pack-Art fehlt
// Pack-Art (assets/packs/art, tools/import-pack-sheets.py; vom Build als window.__PACKART__ eingebettet): je Pack k='first' (Standard, „Ultimate Pack“) bzw. 'premium' (KORVUS-Spezialpack)
// Vollabbildung (freigestellt) + Aufreiß-Frames (Atlas mit cols Spalten, Zelle cw x ch, Packhöhe bh, Pack-Unterkante by px über dem Zellboden, ab Frame tear löst sich der Streifen)
export function packArt(k){const A=typeof window!=='undefined'&&window.__PACKART__&&window.__PACKART__[k];if(!A||typeof Image==='undefined')return null;
 if(!A.imF){A.imF=new Image();A.imF.src=A.full;A.imA=new Image();A.imA.src=A.frames}return A}
const artOk=im=>!!im&&im.complete&&im.naturalWidth>0;
export const packArtReady=k=>{const A=packArt(k);return !!A&&artOk(A.imF)&&artOk(A.imA)};
// Frame i der Aufreiß-Animation: Pack-Unterkante mittig bei (cx,by), h = Höhe des heilen Packs; false, solange die Art fehlt
export function packFrame(g,k,i,cx,cy,h){const A=packArt(k);if(!A||!artOk(A.imA))return false;i=Math.max(0,Math.min(A.n-1,i|0));const s=h/A.bh,col=i%A.cols,row=(i/A.cols)|0;
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(A.imA,col*A.cw,row*A.ch,A.cw,A.ch,cx-A.cw/2*s,cy+h/2-(A.ch-A.by)*s,A.cw*s,A.ch*s);g.restore();return true}
// Ein Pack mittig bei (cx,cy), h = Höhe in Pixeln (Breite folgt dem Seitenverhältnis). Ab Faktor 1 pixelscharf, darunter geglättet. false, solange das Sheet noch lädt.
export function packSprite(g,st,cx,cy,h){const A=st&&st.k?packArt(st.k):null;if(A){if(!artOk(A.imF))return false;const w=h*A.aspect;g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(A.imF,cx-w/2,cy-h/2,w,h);g.restore();return true}   // Pack-Art vorhanden, lädt aber noch: lieber nichts als das falsche Pack
 const im=packImg();if(!im)return false;const k=h/PACK.ph,w=PACK.pw*k,d=((st&&st.d)|0)%PACK.rows,c=((st&&st.c)|0)%PACK.cols;
 g.save();g.imageSmoothingEnabled=k<1;g.imageSmoothingQuality='high';g.drawImage(im,PACK.x0+c*PACK.gx,PACK.y0+d*PACK.gy,PACK.pw,PACK.ph,cx-w/2,cy-h/2,w,h);g.restore();return true}
// Booster-Päckchen (Sprite aus dem Pack-Sheet); n = Anzahl gestapelter Päckchen (max. 3 sichtbar), h = Höhe, w wird nur vom Fallback genutzt
export function boosterArt(g,hud,cx,cy,w,h,col,n,tilt=0,st=null,alpha=1){const s0=st||{d:0,c:0,k:'first'},A=s0.k?packArt(s0.k):null;if(!packImg()&&!(A&&artOk(A.imF)))return boosterArtVector(g,hud,cx,cy,w,h,col,n,tilt);
 const count=Math.min(3,n),pw=(A&&artOk(A.imF)?A.aspect*PACK.ph:PACK.pw)*h/PACK.ph;
 for(let j=count-1;j>=0;j--){const o=j-(count-1)/2;g.save();g.translate(cx+o*pw*.46,cy+Math.abs(o)*3);g.rotate(tilt+o*.1);if(alpha<1){g.filter='grayscale(.75) brightness(.7)'}   // nicht leistbar: gedimmt statt durchsichtig (Safari ignoriert den Filter)
  
  g.shadowColor=col;g.shadowBlur=alpha>=1?14:0;packSprite(g,{d:s0.d,c:s0.c+j*2,k:s0.k},0,0,h);g.restore()}}
// Altes Vektor-Päckchen (Fallback, solange das Sprite-Sheet fehlt)
export function boosterArtVector(g,hud,cx,cy,w,h,col,n,tilt=0){const count=Math.min(3,n);
 for(let j=count-1;j>=0;j--){g.save();g.translate(cx+(j-(count-1)/2)*w*.34,cy+Math.abs(j-(count-1)/2)*3);g.rotate(tilt+(j-(count-1)/2)*.09);
  const x=-w/2,y=-h/2,cut=Math.max(5,w*.075);
  // Thick sealed alloy foil with crimped edges, not a flat coloured wrapper.
  g.shadowColor=col;g.shadowBlur=16;g.fillStyle='#010509';g.beginPath();g.moveTo(x+cut,y);g.lineTo(x+w-cut,y);g.lineTo(x+w,y+cut);g.lineTo(x+w-cut,y+h-cut);g.lineTo(x+w-cut*.5,y+h);g.lineTo(x+cut*.5,y+h);g.lineTo(x+cut,y+h-cut);g.lineTo(x,y+cut);g.closePath();g.fill();g.shadowBlur=0;
  const metal=g.createLinearGradient(x,y,x+w,y+h);metal.addColorStop(0,'#c6d8dc');metal.addColorStop(.09,'#536b73');metal.addColorStop(.2,'#172a33');metal.addColorStop(.43,'#050d14');metal.addColorStop(.61,'#263b45');metal.addColorStop(.78,'#101c26');metal.addColorStop(.91,'#536b76');metal.addColorStop(1,'#05090e');
  g.fillStyle=metal;g.beginPath();g.moveTo(x+cut,y+3);g.lineTo(x+w-cut,y+3);g.lineTo(x+w-3,y+cut);g.lineTo(x+w-4,y+h-cut);g.lineTo(x+w-cut,y+h-3);g.lineTo(x+cut,y+h-3);g.lineTo(x+4,y+h-cut);g.lineTo(x+3,y+cut);g.closePath();g.fill();
  g.strokeStyle='rgba(226,250,255,.82)';g.lineWidth=1;g.stroke();g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=2;g.beginPath();g.moveTo(x+5,y+10);g.lineTo(x+w-5,y+10);g.moveTo(x+5,y+h-10);g.lineTo(x+w-5,y+h-10);g.stroke();
  g.save();g.beginPath();g.moveTo(x+4,y+13);g.lineTo(x+w-4,y+13);g.lineTo(x+w-5,y+h-13);g.lineTo(x+5,y+h-13);g.closePath();g.clip();
  const foil=g.createLinearGradient(x,y,x+w,y+h);foil.addColorStop(0,'rgba(255,255,255,.28)');foil.addColorStop(.22,'rgba(255,255,255,.02)');foil.addColorStop(.48,'rgba(70,215,230,.12)');foil.addColorStop(.7,'rgba(130,112,255,.11)');foil.addColorStop(1,'rgba(0,0,0,.42)');g.fillStyle=foil;g.fillRect(x+4,y+13,w-8,h-26);
  g.fillStyle='rgba(220,252,255,.11)';g.beginPath();g.moveTo(x+w*.14,y+14);g.lineTo(x+w*.32,y+14);g.lineTo(x+w*.08,y+h-14);g.lineTo(x-w*.06,y+h-14);g.closePath();g.fill();
  // Alien insignia / energy core.
  const rr=Math.min(w*.27,h*.15),ey=y+h*.47;g.save();g.translate(0,ey);g.rotate(Math.PI/4);g.strokeStyle=col;g.lineWidth=1.5;g.shadowColor=col;g.shadowBlur=10;g.strokeRect(-rr,-rr,rr*2,rr*2);g.rotate(-Math.PI/4);g.beginPath();g.arc(0,0,rr*.58,0,Math.PI*2);g.stroke();g.fillStyle='#eaffff';g.shadowBlur=12;g.fillRect(-2,-2,4,4);g.restore();g.restore();
  g.fillStyle='rgba(220,250,255,.86)';g.fillRect(x+7,y+5,w-14,1);g.fillRect(x+7,y+h-6,w-14,1);
  hud.txt(g,'H!T',0,y+h*.32,Math.round(w*.28),'#efffff','center',col);glitch(g,()=>hud.txt(g,'XENOS / SUPPLY',0,y+h*.72,Math.max(7,Math.round(w*.09)),NEON_MINT,'center',NEON_MINT_GLOW));
  g.restore()}}

export const SHOP_PACK_H=118,SHOP_STYLE=[{d:2,c:8,k:'first'},{d:17,c:2,k:'first'},{d:18,c:6,k:'first'}];   // Motiv/Farbe der Packs im Shop (1 / 3 / 5 Booster)
export const SPECIAL_STYLE={d:1,c:3,k:'premium'};   // Pack-Motiv des KORVUS-Spezialpacks (Blitz in Orange-Gold, unterscheidet sich von den Shop-Packs)
// ---- Glas-Look (einheitlich mit den HTML-Menüs und der Startseite) ----
// Weichgezeichneter Szenenhintergrund: einmal beim Öffnen aus dem Schnappschuss des Auswahlbildschirms (hud.backdrop) erzeugt (klein skaliert + leichter Blur = billig, läuft in jedem Browser).
// Ohne frischen Schnappschuss (z. B. Kampf-Ende) bleibt die dunkle Fläche.
function lootBackdrop(g,hud,u){
 if(u.bgBlur===undefined){u.bgBlur=false;u.bgFrost=false;
  try{const b=hud.backdrop;if(b&&b.width>0&&typeof document!=='undefined'){const w=Math.max(16,Math.round(b.width/2)),h=Math.max(16,Math.round(b.height/2)),mk=f=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';if(f&&'filter' in x)x.filter=f;x.drawImage(b,0,0,w,h);return c};u.bgBlur=mk('saturate(1.2)');u.bgFrost=mk('blur(5px) saturate(1.3)')}}catch(e){u.bgBlur=false;u.bgFrost=false}}   // bgBlur = scharfe Szene (wie in der Charakterwahl sichtbar), bgFrost = weichgezeichnete Kopie fürs Milchglas der Panels/Karten
 if(u.bgBlur){g.drawImage(u.bgBlur,0,0,W,H);g.fillStyle='rgba(3,8,28,.16)'}else{const f=g.createLinearGradient(0,0,0,H);f.addColorStop(0,'#1a1450');f.addColorStop(.55,'#25207a');f.addColorStop(1,'#0e2a63');g.fillStyle=f}
 g.fillRect(0,0,W,H)}
// Milchglas: weichgezeichnete Szene nur innerhalb der Panel-Form (entspricht hud.backdropBlur in der Charakterwahl, aber ohne Filter pro Bild)
function frostFill(g,hud,u,x,y,w,h,r){if(!u.bgFrost)return;g.save();hud.kChamfer(g,x,y,w,h,r);g.clip();g.drawImage(u.bgFrost,0,0,W,H);g.restore()}
// Große Loot-Panels (Shop, Vault, Tausch): fast durchsichtig, gleiche Optik wie die Glas-Rahmen der Charakterauswahl (select.js glassPanel) – dünner Verlauf, heller Rand, kein Glanzstreifen
function frostDeck(g,hud,u){
 g.save();hud.kChamfer(g,14,12,W-28,H-24,22);hud.sapphire(g,14,12,W-28,H-24);const gl=g.createLinearGradient(0,12,0,H-12);gl.addColorStop(0,'rgba(235,248,255,.14)');gl.addColorStop(.22,'rgba(124,110,235,.08)');gl.addColorStop(.62,'rgba(7,12,25,.13)');gl.addColorStop(1,'rgba(4,8,18,.22)');g.fillStyle=gl;g.fill();
 g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=1;g.stroke();hud.kChamfer(g,21,19,W-42,H-38,17);g.strokeStyle='rgba(127,232,255,.33)';g.stroke();g.restore();
 (()=>{const r={x:14,y:12,w:W-28,h:H-24},clip=()=>hud.kChamfer(g,15,13,W-30,H-26,22);if(PCB.mode==='tesla')teslaPanel(g,r,clip);else pcbPanel(g,r,clip)})()}   // Tesla-Kugel im Glas, hinter den Karten
// Neon-Leuchtrahmen wie bei den Karten der Charakterwahl (select.js): mehrlagiger Glow in der Kartenfarbe (gh = weich ein-/ausblendende Stärke 0..1)
function neonGlow(g,hud,r,col,gh,corner=15){
 if(!(gh>.01))return;
 g.save();g.globalCompositeOperation='lighter';const a0=g.globalAlpha;g.fillStyle=col;g.globalAlpha=a0*gh*.16;hud.kChamfer(g,r.x,r.y,r.w,r.h,corner);g.fill();
 g.strokeStyle=col;g.shadowColor=col;g.shadowBlur=30;g.lineJoin='round';
 [[22,.07],[14,.12],[8,.2],[3,.6],[1.5,1]].forEach(([lw,ga])=>{g.lineWidth=lw;g.globalAlpha=a0*gh*ga;hud.kChamfer(g,r.x,r.y,r.w,r.h,corner);g.stroke()});
 g.restore()}
// Kartenrand wie in select.js (glassPanel): dünne Glaskante + Innenlinie in Kartenfarbe; ausgewählt zusätzlich farbiger Kantenschein + Neon-Glow (kein weißer Rahmen mehr)
function cardEdge(g,hud,r,on,u,col,key){
 hud.kChamfer(g,r.x,r.y,r.w,r.h,15);g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=1;g.stroke();
 hud.kChamfer(g,r.x+5,r.y+5,r.w-10,r.h-10,11);g.strokeStyle=`${col}55`;g.lineWidth=1;g.stroke();
 const gl=u.gl||(u.gl={}),cv=gl[key]||0,gh=gl[key]=cv+((on?1:0)-cv)*.2;
 if(on){g.save();g.globalCompositeOperation='lighter';g.shadowColor=col;g.shadowBlur=18;g.strokeStyle=col;g.lineWidth=1;hud.kChamfer(g,r.x-2,r.y-2,r.w+4,r.h+4,15);g.stroke();g.restore()}
 neonGlow(g,hud,r,col,gh)}
function glassCard(g,hud,r,on,u,col='#7fe8ff',key=0,edge=true){u=u||{};
 frostFill(g,hud,u,r.x,r.y,r.w,r.h,15);
 hud.kChamfer(g,r.x,r.y,r.w,r.h,15);const glass=g.createLinearGradient(0,r.y,0,r.y+r.h);
 glass.addColorStop(0,'rgba(235,248,255,.16)');glass.addColorStop(.22,'rgba(124,110,235,.09)');glass.addColorStop(.62,'rgba(7,12,25,.16)');glass.addColorStop(1,'rgba(4,8,18,.24)');g.fillStyle=glass;g.fill();hud.sapphire(g,r.x,r.y,r.w,r.h);
 g.save();hud.kChamfer(g,r.x+2,r.y+2,r.w-4,r.h-4,13);g.clip();g.fillStyle=`${col}10`;g.fillRect(r.x+2,r.y+2,r.w-4,r.h-4);g.restore();
 g.save();hud.kChamfer(g,r.x,r.y,r.w,r.h,15);g.clip();const sheen=g.createLinearGradient(r.x,0,r.x+r.w,0);sheen.addColorStop(0,'rgba(255,255,255,.22)');sheen.addColorStop(.18,'rgba(255,255,255,0)');sheen.addColorStop(.78,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(255,255,255,.10)');g.fillStyle=sheen;g.fillRect(r.x,r.y,r.w,r.h);g.restore();
 if(edge)cardEdge(g,hud,r,on,u,col,key)}
export function drawShop(g,hud,u){const sel=u.sel|0,V=shopViewport(),sc=shopScroll(u);
 g.save();hud.kChamfer(g,V.x-10,V.y-34,V.w+20,V.h+68,16);g.clip();g.translate(-sc,0);
 SHOP.forEach((o,i)=>{const r=shopCardRect(i),on=i===sel,ok=canBuy(i),col=ok?'#65e5ed':'#536d78',cx=r.x+r.w/2;
  g.save();g.translate(cx,r.y+r.h/2);const sc=on?1.05+.012*Math.sin(u.t*.12):.97;g.scale(sc,sc);g.translate(-cx,-(r.y+r.h/2));g.globalAlpha=on?1:.88;
  glassCard(g,hud,r,on,u,col,i);
  boosterArt(g,hud,cx,r.y+88,r.w<130?64:76,SHOP_PACK_H,ok?'#69e9ef':'#596c83',o.n,on?-.05:0,SHOP_STYLE[i%SHOP_STYLE.length],ok?1:.5);
  hud.txt(g,o.n===1?'1 BOOSTER':o.n+' BOOSTER',cx,r.y+170,r.w<130?16:19,'#ffffff','center',on?col:null);
  if(o.n>1)hud.txt(g,'SPARE '+Math.round((1-o.price/(o.n*SHOP[0].price))*100)+' %',cx,r.y+188,r.w<130?10:11,'#7dff9a','center');
  hud.txt(g,o.price+' CREDITS',cx,r.y+222,r.w<130?16:20,ok?'#a9faff':'#78909a','center',ok&&on?'#65e5ed':null);
  if(!ok)hud.txt(g,'noch '+(o.price-LOOT.coins)+' fehlen',cx,r.y+r.h-8,r.w<130?9:10,'#ff9aa6','center');
  g.restore()});
 const figW=shopCardRect(SHOP.length).w-(shopCardRect(SHOP.length).w<130?2:24),figS=groupScale(CHAR_SHOP.map(o=>CHARACTERS[o.id]),figW,128);   // gemeinsamer Maßstab nach den Spiel-Größenverhältnissen (sprites.js, SPRITE_CHARS.rs)
 CHAR_SHOP.forEach((o,j)=>{const i=SHOP.length+j,r=shopCardRect(i),on=i===sel,own=ownsChar(o.id),ok=canBuyChar(o.id),ch=CHARACTERS[o.id],col=own?'#7dff9a':ok?'#65e5ed':'#536d78',cx=r.x+r.w/2;
  g.save();g.translate(cx,r.y+r.h/2);const sc=on?1.05+.012*Math.sin(u.t*.12):.97;g.scale(sc,sc);g.translate(-cx,-(r.y+r.h/2));g.globalAlpha=on?1:.88;
  glassCard(g,hud,r,on,u,ch.glow||col,i);
  g.save();g.shadowColor=ch.glow;g.shadowBlur=on?18:8;if(!(figS&&drawFrameScaled(g,ch,cx,r.y+12+128,figS)))drawFullFrame(g,ch,r.x+(r.w<130?14:30),r.y+12,r.w-(r.w<130?28:60),128);g.restore();
  hud.txt(g,ch.name,cx,r.y+170,r.w<115?14:r.w<130?16:19,'#ffffff','center',on?col:null);
  hud.txt(g,'KÄMPFER FREISCHALTEN',cx,r.y+188,r.w<115?7:r.w<130?8:10,'#9bbcc2','center');
  if(own)hud.txt(g,'BESITZT ✓',cx,r.y+222,r.w<115?14:r.w<130?16:20,'#7dff9a','center',on?'#7dff9a':null);
  else if(!charReqMet(o.id)){hud.txt(g,'GESPERRT',cx,r.y+222,r.w<115?14:r.w<130?16:20,'#78909a','center');hud.txt(g,CHAR_REQ[o.id].txt,cx,r.y+r.h-8,r.w<115?7:r.w<130?8:10,'#ff9aa6','center')}   // Voraussetzung (z. B. Kapitel 3) noch nicht erfüllt
  else{hud.txt(g,o.price+' CREDITS',cx,r.y+222,r.w<115?14:r.w<130?16:20,ok?'#a9faff':'#78909a','center',ok&&on?'#65e5ed':null);
   if(!ok)hud.txt(g,'noch '+(o.price-LOOT.coins)+' fehlen',cx,r.y+r.h-8,r.w<115?8:r.w<130?9:10,'#ff9aa6','center');else hud.txt(g,r.w<130?'dauerhaft frei':'einmaliger Kauf · dauerhaft',cx,r.y+r.h-8,r.w<115?8:r.w<130?9:10,'#9bbcc2','center')}
  g.restore()});
 {const i=shopOnlineIndex(),r=shopCardRect(i),on=i===sel,cx=r.x+r.w/2;
  g.save();g.translate(cx,r.y+r.h/2);const z=on?1.05+.012*Math.sin(u.t*.12):.97;g.scale(z,z);g.translate(-cx,-(r.y+r.h/2));g.globalAlpha=on?1:.88;
  glassCard(g,hud,r,on,u,'#ff7ae6',i,false);
  const im=shirtImg();
  g.save();hud.kChamfer(g,r.x,r.y,r.w,r.h,14);g.clip();
  if(im){const sx=im.naturalWidth*.18,sy=im.naturalHeight*.12,sw=im.naturalWidth*.64,sh=im.naturalHeight*.88,k=Math.max(r.w/sw,r.h/sh),dw=sw*k,dh=sh*k;
   g.drawImage(im,sx,sy,sw,sh,r.x+(r.w-dw)/2,r.y+(r.h-dh)/2,dw,dh)}
  else{g.save();g.translate(cx,r.y+r.h*.38);g.fillStyle=on?'#ff8bd8':'#a97bb8';g.shadowColor='#ff7ae6';g.shadowBlur=on?18:8;
   g.beginPath();g.moveTo(-34,-18);g.lineTo(-14,-30);g.lineTo(0,-18);g.lineTo(14,-30);g.lineTo(34,-18);g.lineTo(24,-2);g.lineTo(16,-6);g.lineTo(16,38);g.lineTo(-16,38);g.lineTo(-16,-6);g.lineTo(-24,-2);g.closePath();g.fill();g.restore()}
  const gr=g.createLinearGradient(0,r.y+r.h*.30,0,r.y+r.h);gr.addColorStop(0,'rgba(4,2,12,0)');gr.addColorStop(.55,'rgba(4,2,12,.62)');gr.addColorStop(1,'rgba(4,2,12,.95)');g.fillStyle=gr;g.fillRect(r.x,r.y,r.w,r.h);
  g.textAlign='center';g.font=`italic 900 20px ${F_TECH}`;g.shadowColor='#ff4fd8';g.shadowBlur=18;g.fillStyle='#ff8ae6';g.fillText('kawaii clothes',cx,r.y+r.h-106);g.shadowColor='#7fe8ff';g.shadowBlur=8;g.fillStyle='#eafcff';g.fillText('kawaii clothes',cx,r.y+r.h-106);g.shadowBlur=0;
  hud.txt(g,'GIVEAWAY STARTET 2027',cx,r.y+r.h-89,11,'#ffb3ec','center','#ff4fd8');
  hud.txt(g,'COLLECT TICKETS',cx,r.y+r.h-70,13,'#ffffff','center');
  hud.txt(g,'AND WIN A SHIRT',cx,r.y+r.h-51,13,'#ffffff','center');
  hud.txt(g,'TICKETS  '+LOOT.tickets,cx,r.y+r.h-32,12,'#ffd23f','center');
  hud.txt(g,'kawaii-clothes.onrender.com',cx,r.y+r.h-14,8,'#b79bc9','center');
  g.restore();
  cardEdge(g,hud,r,on,u,'#ff7ae6',i);
  g.restore()}
 g.restore();
 const max=shopMaxScroll();if(max>0){const V=shopViewport(),s=shopScroll(u),tw=Math.max(48,V.w*V.w/(V.w+max)),tx=V.x+(V.w-tw)*s/max;
  g.save();g.fillStyle='rgba(127,232,255,.18)';g.fillRect(V.x,V.y+V.h+8,V.w,4);g.fillStyle='rgba(127,232,255,.75)';g.fillRect(tx,V.y+V.h+8,tw,4);
  const ar=shopArrowRects();[-1,1].forEach((d,k)=>{const r=ar[k];g.fillStyle='rgba(127,232,255,.12)';hud.kChamfer(g,r.x,r.y,r.w,r.h,6);g.fill();g.strokeStyle='rgba(255,255,255,.4)';g.stroke();g.fillStyle='#dffbff';g.beginPath();const mx=r.x+r.w/2,my=r.y+r.h/2;if(d<0){g.moveTo(mx+5,my-9);g.lineTo(mx-4,my);g.lineTo(mx+5,my+9)}else{g.moveTo(mx-5,my-9);g.lineTo(mx+4,my);g.lineTo(mx-5,my+9)}g.closePath();g.fill()});g.restore()}
 const b=shopBackRect();hud.kBtn(g,b.x,b.y,b.w,b.h,'ZURÜCK',{col:'#b98bff',t:u.t});
 const age=u.t-(u.msgAt==null?-999:u.msgAt);if(u.msg&&age<110){g.save();g.globalAlpha=Math.min(1,(110-age)/30);hud.txt(g,u.msg,W/2,H-112,20,u.msgOk?'#7dff9a':'#ff6f7f','center',u.msgOk?'#7dff9a':'#ff6f7f');g.restore()}
}
// ---- Karten-Ansicht (Klick auf eine Karte = groß anzeigen) ----
export const gridGeom=()=>{const n=CARDS.length,gx=8,AVAIL=292;let cols=6,cw=112,ch=152;for(cols=6;cols<=24;cols++){cw=Math.min(112,Math.floor((W-110-(cols-1)*gx)/cols));ch=Math.round(cw*152/112);if(Math.ceil(n/cols)*(ch+gx)<=AVAIL||cols===24)break}return{cols,cw,ch,gx,y0:104,rows:Math.ceil(n/cols)}};   // wächst mit der Kartenzahl: so wenige Spalten wie nötig, damit alle Reihen auf den Bildschirm passen
export const cardGridRect=i=>{const G=gridGeom(),x0=W/2-(G.cols*G.cw+(G.cols-1)*G.gx)/2;return{x:x0+(i%G.cols)*(G.cw+G.gx),y:G.y0+Math.floor(i/G.cols)*(G.ch+G.gx),w:G.cw,h:G.ch}};
export function hitCardGrid(lx,ly){for(let i=0;i<CARDS.length;i++)if(inR(cardGridRect(i),lx,ly)&&(LOOT.cards[CARDS[i].id]|0)>0)return i;return -1}   // nur besessene Karten lassen sich ansehen
export const cardFace=c=>({col:RARITY[c.r].c,t1:c.name,t2:RARITY[c.r].n,t3:'x'+(LOOT.cards[c.id]|0)+' gesammelt'+(isItem(c.id)?' · '+(LOOT.items[c.id]|0)+' im Beutel':''),id:c.id});
export const cardFaceAt=i=>cardFace(CARDS[i]);
export function drawZoom(g,hud,u){const z=u&&u.zoom;if(!z)return;u.zt=(u.zt||0)+1;const e=Math.min(1,u.zt/10),k=1-Math.pow(1-e,3),w=300,h=414;
 g.save();g.globalAlpha=.95*k;g.fillStyle='#010409';g.fillRect(0,0,W,H);g.globalAlpha=1;
 g.save();g.globalCompositeOperation='lighter';const R=330,gr=g.createRadialGradient(W/2,H/2,20,W/2,H/2,R);gr.addColorStop(0,z.col+'55');gr.addColorStop(1,z.col+'00');g.globalAlpha=k;g.fillStyle=gr;g.fillRect(W/2-R,H/2-R,R*2,R*2);g.restore();
 g.translate(W/2,H/2-6);const sc=.82+.18*k;g.scale(sc,sc);g.globalAlpha=k;
 card(g,hud,-w/2,-h/2,w,h,z.col,z.t1,z.t2,z.t3,1,z.id?cardImg(z.id):null);
 g.restore();hud.txt(g,'Klick / ESC / ENTER – schließen',W/2,H-22,14,'#ffffff','center')}
// Booster-Auswahl (Modus 'packs'): die gewählte Edition groß in voller Auflösung (freigestellte Vollabbildung), die übrigen kleiner daneben. ◀ ▶ / Klick wählt, ENTER / Klick auf das große Pack öffnet.
const PK={cy:274,h:274,sh:182,dx:200};
export const packPickBox=d=>{const h=d===0?PK.h:PK.sh,A=typeof window!=='undefined'&&window.__PACKART__&&window.__PACKART__.first,w=h*(A&&A.aspect||.5786),cx=W/2+d*PK.dx*(d===0?1:1.05);return{x:cx-w/2,y:PK.cy-h/2,w,h,cx}};
export const hitPackPick=(x,y,u)=>{const L=availablePacks();for(let i=0;i<L.length;i++)if(inR(packPickBox(i-(u.pi|0)),x,y))return i;return -1};
function drawPackPick(g,hud,u){const L=availablePacks(),n=L.length;if(!n)return;u.pi=Math.max(0,Math.min(n-1,u.pi|0));const T=u.t||0;
 hud.txt(g,n>1?'BOOSTER WÄHLEN':'DEIN BOOSTER',W/2,122,20,'#ffffff','center','#62ddea');
 L.forEach((ed,i)=>{const d=i-u.pi,b=packPickBox(d),c=ed.special?'#7dff9a':'#7fe8ff',bob=d===0?Math.sin(T*.05)*4:0;
  g.save();g.globalAlpha=d===0?1:.5;
  if(d===0){const gr=g.createRadialGradient(b.cx,PK.cy,10,b.cx,PK.cy,230);gr.addColorStop(0,c+'40');gr.addColorStop(1,c+'00');g.fillStyle=gr;g.fillRect(b.cx-230,PK.cy-230,460,460)}
  g.shadowColor=c;g.shadowBlur=d===0?26:8;
  if(!packSprite(g,{k:ed.k,d:0,c:0},b.cx,PK.cy+bob,b.h)){g.fillStyle='#16303a';g.fillRect(b.x,b.y,b.w,b.h)}
  g.restore();
  hud.txt(g,'x'+packCount(ed.id),b.cx,PK.cy+b.h/2+(d===0?24:16)+(d===0?0:4),d===0?18:13,d===0?'#ffd23f':'#9cebf2','center')});
 const ed=L[u.pi];hud.txt(g,ed.name+'  ·  '+ed.sub,W/2,PK.cy+PK.h/2+44,15,'#ffffff','center',ed.special?'#7dff9a':'#62ddea');
 if(n>1){const a=.55+.3*Math.sin(T*.08);g.save();g.globalAlpha=a;hud.txt(g,'◀',W/2-PK.dx*2.2,PK.cy,34,'#7fe8ff','center');hud.txt(g,'▶',W/2+PK.dx*2.2,PK.cy,34,'#7fe8ff','center');g.restore()}
 const o=lootOpenRect(),c=lootCloseRect();hud.kBtn(g,o.x,o.y,o.w,o.h,'ÖFFNEN',{col:'#7fe8ff',on:true,t:u.t});hud.kBtn(g,c.x,c.y,c.w,c.h,'ZURÜCK',{col:'#b98bff',t:u.t});
 hud.txt(g,n>1?'◀ ▶ – Booster wählen   ·   ENTER / Klick – öffnen   ·   ESC – zurück':'ENTER / Klick – öffnen   ·   ESC – zurück',W/2,H-16,12,'#ffffff','center')}
// ---- Kopfleiste: Packs · Credits · Tickets · (Golden) · Karten als Knopf-Karten (gleiche Form wie die Knöpfe) mit Symbol statt Schrift ----
function statIcon(g,hud,kind,cx,cy){g.save();
 if(kind==='pack'){g.restore();boosterArt(g,hud,cx,cy,13,17,'#b98bff',1,0,null,1);return}
 if(kind==='coin'){const gr=g.createRadialGradient(cx-2,cy-3,1,cx,cy,9);gr.addColorStop(0,'#fff3b0');gr.addColorStop(1,'#e9a82a');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,8.5,0,7);g.fill();g.strokeStyle='#fff6c8';g.lineWidth=1.2;g.stroke();g.strokeStyle='rgba(120,70,0,.55)';g.lineWidth=1.3;g.beginPath();g.arc(cx,cy,5,0,7);g.stroke()}
 else if(kind==='ticket'||kind==='golden'){const c=kind==='golden'?['#fff0a0','#e9a82a']:['#ff9fe8','#b64fd6'],w=20,h=12,x=cx-w/2,y=cy-h/2,gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,c[0]);gr.addColorStop(1,c[1]);
  g.fillStyle=gr;g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w,cy-2.5);g.arc(x+w,cy,2.5,-Math.PI/2,Math.PI/2,true);g.lineTo(x+w,y+h);g.lineTo(x,y+h);g.lineTo(x,cy+2.5);g.arc(x,cy,2.5,Math.PI/2,-Math.PI/2,true);g.closePath();g.fill();
  g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1;g.stroke();g.setLineDash([2,2]);g.strokeStyle='rgba(60,10,70,.55)';g.beginPath();g.moveTo(cx+3,y+2);g.lineTo(cx+3,y+h-2);g.stroke()}
 else{const w=13,h=17,x=cx-w/2,y=cy-h/2;g.fillStyle='rgba(127,232,255,.22)';g.strokeStyle='#9fe8ff';g.lineWidth=1.3;g.beginPath();g.roundRect?g.roundRect(x,y,w,h,2.5):g.rect(x,y,w,h);g.fill();g.stroke();
  g.fillStyle='#e8fbff';g.beginPath();g.moveTo(cx,cy-4.5);g.lineTo(cx+3.5,cy);g.lineTo(cx,cy+4.5);g.lineTo(cx-3.5,cy);g.closePath();g.fill()}
 g.restore()}
function statStrip(g,hud,u){const items=[['pack',String(LOOT.packs)+(LOOT.specials>0?'  ·  '+LOOT.specials+' SPEZIAL':'')],['coin',String(LOOT.coins)],['ticket',String(LOOT.tickets)]];
 if(LOOT.golden.length)items.push(['golden',String(LOOT.golden.length)]);items.push(['card',cardsOwned()+'/'+CARDS.length]);
 const h=26,y=66,gap=10,sk=Math.round(h*.21),iw=38;let ws=[];hud.fam(F_TECH,()=>{ws=items.map(it=>Math.max(78,Math.round(sk+iw+hud.mw(g,it[1],13)+it[1].length+14)))});
 let x=W/2-(ws.reduce((a,b)=>a+b,0)+gap*(items.length-1))/2;
 items.forEach((it,k)=>{const col=k%2?'#b98bff':'#7fe8ff';hud.kPlate(g,x,y,ws[k],h,{col,t:u.t,hot:false});statIcon(g,hud,it[0],x+sk+19,y+h/2);
  hud.fam(F_TECH,()=>hud.txt(g,it[1],x+sk+iw,y+h/2+5,13,'#f8fdff','left',col));x+=ws[k]+gap})}
export function drawLoot(g,hud,u){if(!u||!u.open){if(u)u.bgBlur=undefined;return}u.t=(u.t||0)+1;
 g.save();lootBackdrop(g,hud,u);
 // Vault chassis and recessed glass work surface.
 frostDeck(g,hud,u);
 if(u.mode==='reveal'&&u.po){u.po.draw(g,hud,u);g.restore();drawZoom(g,hud,u);return}   // Booster aufreißen (render/packopen.js)
 glitch(g,()=>hud.txt(g,u.mode==='shop'?'XENOS SUPPLY EXCHANGE':u.mode==='slots'?'SLOTMASCHINE':u.mode==='sell'?'DATA CARD  EXCHANGE':'REWARD VAULT  /  DATA ARCHIVE',W/2,52,29,NEON_MINT,'center',NEON_MINT_GLOW))

 statStrip(g,hud,u);
 if(u.mode==='shop')drawShop(g,hud,u);
 else if(u.mode==='packs')drawPackPick(g,hud,u);
 else if(u.mode==='slots')drawSlots(g,hud,u);
 else if(u.mode==='reveal'&&u.rewards){const R=u.rewards,cw=210,ch=290,gap=34,x0=W/2-(cw*3+gap*2)/2;
  R.forEach((r,i)=>{const fl=Math.cos(cl((u.t-i*18)/20,0,1)*Math.PI),x=x0+i*(cw+gap),y=130;
   if(r.type==='coins')card(g,hud,x,y,cw,ch,'#ffd23f','COINS','+'+r.n,'für den Shop',fl);
   else if(r.type==='ticket')card(g,hud,x,y,cw,ch,'#ff7ae6','LOS-TICKET','+'+r.n,'für Verlosungen',fl);
   else if(r.type==='golden')card(g,hud,x,y,cw,ch,'#ffd23f','GOLDEN TICKET','T-SHIRT',r.demo?'DEMO – ohne Gewinnanspruch':'sofort gewonnen · keine Verlosung',fl);
   else if(r.type==='card')card(g,hud,x,y,cw,ch,RARITY[r.r].c,r.name,RARITY[r.r].n,(r.isNew?'NEU!':'schon gesammelt')+(r.item?' · +1 ITEM':''),fl,cardImg(r.id));
   else if(r.type==='stage')card(g,hud,x,y,cw,ch,'#8f7bff','NEUE STAGE',r.name,'NEU – im 2-Spieler/Melee-Menü',fl);
   else card(g,hud,x,y,cw,ch,r.col,r.char.toUpperCase()+' SKIN',r.name,'NEU – Farbe im Menü mit C',fl)});
  if(u.t>70)hud.txt(g,LOOT.packs>0?`ENTER – weiter (noch ${LOOT.packs} Booster)`:'ENTER – weiter',W/2,H-34,15,'#ffffff','center')}
 else{const{cols,cw,ch,gx,y0,rows}=gridGeom(),x0=W/2-(cols*cw+(cols-1)*gx)/2;
  const small=cw<80,sm=u.mode==='sell';
  CARDS.forEach((c,i)=>{const x=x0+(i%cols)*(cw+gx),y=y0+Math.floor(i/cols)*(ch+gx),n=LOOT.cards[c.id]|0,col=RARITY[c.r].c,im=n?cardImg(c.id):null;
   g.fillStyle='rgba(12,26,52,.42)';g.strokeStyle=n?col:'rgba(180,215,255,.35)';g.lineWidth=1.3;g.fillRect(x,y,cw,ch);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x,y,cw,ch*.5);g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x+2,y+2,cw-4,2);g.strokeStyle='rgba(150,225,235,.18)';g.strokeRect(x+4,y+4,cw-8,ch-8);
   if(im){cover(g,im,x,y,cw,ch);const gr=g.createLinearGradient(0,y+ch-40,0,y+ch);gr.addColorStop(0,'#04020a00');gr.addColorStop(1,'#04020aee');g.fillStyle=gr;g.fillRect(x,y+ch-40,cw,40);if(!small)hud.txt(g,c.name,x+cw/2,y+ch-18,10,'#ffffff','center');hud.txt(g,'x'+n,x+cw-(small?10:14),y+(small?11:14),small?9:11,'#ffffff','center',col)}   // kleine Kacheln (viele Karten): Name erst in der Großansicht
   else if(n){const lb=c.s||c.name;hud.txt(g,lb,x+cw/2,y+ch*.38,Math.max(6,Math.min(12,Math.floor(cw*1.7/Math.max(6,lb.length)))),'#ffffff','center');if(!small)hud.txt(g,RARITY[c.r].n,x+cw/2,y+ch*.38+20,9,col,'center');hud.txt(g,'x'+n,x+cw/2,y+ch-(small?9:18),small?9:11,'#aab2e8','center')}
   else hud.txt(g,'?',x+cw/2,y+ch*.6,30,'#2a2a50','center');
   g.strokeRect(x,y,cw,ch);
   if(sm){const sn=sellable(c.id),pk=(u.sell&&u.sell[c.id])|0;   // Tausch-Modus: nichts Verkaufbares = abgedunkelt, gewählte Karten gold mit „−Anzahl“, Cursor cyan
    if(n&&!sn){g.fillStyle='rgba(2,6,10,.62)';g.fillRect(x,y,cw,ch)}
    if(pk){g.save();g.strokeStyle='#ffd23f';g.lineWidth=2.4;g.shadowColor='#ffd23f';g.shadowBlur=12;g.strokeRect(x+1,y+1,cw-2,ch-2);g.restore();g.fillStyle='#ffd23f';g.fillRect(x+cw/2-19,y+ch/2-13,38,26);hud.txt(g,'−'+pk,x+cw/2,y+ch/2+5,15,'#1a1200','center')}
    if(n&&i===u.sel){g.save();g.strokeStyle='#7fe8ff';g.lineWidth=1.6;g.strokeRect(x-3,y-3,cw+6,ch+6);g.restore()}}});
  const own=SKIN_POOL.filter(([id,k])=>ownsSkin(id,k)).map(([id,k])=>id.toUpperCase()+' '+skinName(id,k));
  hud.txt(g,'FARBEN: '+(own.length?own.join(' · '):'noch keine – Booster bringen neue Farben'),W/2,y0+rows*(ch+gx)+18,12,'#c9d0ff','center');
  const ow2=STAGE_POOL.filter(i=>ownsStage(i)).map(i=>STAGE_NAMES[i]);hud.txt(g,'STAGES: '+FREE_STAGES.map(i=>STAGE_NAMES[i]).concat(ow2).join(' · ')+'   ('+(FREE_STAGES.length+ow2.length)+'/'+(FREE_STAGES.length+STAGE_POOL.length)+')',W/2,y0+rows*(ch+gx)+38,12,'#c9d0ff','center');
  if(sm){const sp=sellPreview(u.sell||{}),b=shopBtnRect(),o=lootOpenRect(),c=lootCloseRect(),ok=sp.n>0;
   hud.kBtn(g,b.x,b.y,b.w,b.h,'A – ALLE DOPPELTEN',{col:'#7fe8ff',t:u.t,size:11});
   hud.kBtn(g,o.x,o.y,o.w,o.h,'V – VERKAUFEN',{col:'#7fe8ff',on:ok,dim:!ok,t:u.t});
   hud.kBtn(g,c.x,c.y,c.w,c.h,'ZURÜCK',{col:'#b98bff',t:u.t});
   const age=u.t-(u.msgAt==null?-999:u.msgAt);
   if(u.msg&&age<260){g.save();g.globalAlpha=Math.min(1,(260-age)/40);hud.txt(g,u.msg,W/2,H-76,17,u.msgOk?'#7dff9a':'#ff6f7f','center',u.msgOk?'#7dff9a':'#ff6f7f');g.restore()}
   else if(sp.n)hud.txt(g,`AUSGEWÄHLT: ${sp.n} ${sp.n===1?'Karte':'Karten'}   ·   mindestens ${sp.min} Coins  +  Zufallsbonus 0–${sp.bonus}`,W/2,H-76,14,'#ffd23f','center');
  }
  else{{const b=sellBtnRect();hud.kBtn(g,b.x,b.y,b.w,b.h,'T – TAUSCHEN',{col:'#7fe8ff',t:u.t})}
  {const b=slotOpenRect();hud.kBtn(g,b.x,b.y,b.w,b.h,'S – SLOTS',{col:'#ff7ae6',on:true,t:u.t})}
  {const b=shopBtnRect();hud.kBtn(g,b.x,b.y,b.w,b.h,'P – SHOP',{col:'#b98bff',on:true,t:u.t})}
  {const o=lootOpenRect(),c=lootCloseRect(),pk=LOOT.packs>0;
   hud.kBtn(g,o.x,o.y,o.w,o.h,'BOOSTER ÖFFNEN',{col:'#7fe8ff',on:pk,dim:!pk,t:u.t});
   hud.kBtn(g,c.x,c.y,c.w,c.h,'SCHLIESSEN',{col:'#b98bff',t:u.t})}
  hud.txt(g,LOOT.packs>0?'Karte anklicken – groß ansehen   ·   ENTER – Booster öffnen   ·   S – Slots   ·   P – Shop   ·   B / ESC – schließen':'Karte anklicken – groß ansehen   ·   Keine Booster – Story-Modus oder Shop (P)   ·   S – Slots   ·   B / ESC – schließen',W/2,H-16,12,'#ffffff','center')}}
 g.restore();drawZoom(g,hud,u)}
