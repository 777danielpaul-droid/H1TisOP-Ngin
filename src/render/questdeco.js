import{GROUND,H,W}from'../core/config.js';
import{ABILITIES,LOOT}from'../core/loot.js';
// Story-Aufgabe (core/story.js quest) und Fähigkeiten: NUR Rendering. Bilder = Gemini-Sprites aus assets/tiles (window.__TILES__, tools/import-tile-sheets.py),
// alles Übrige sind Code-Effekte (Leuchten, Partikel, Lichtstrahlen, Energiebarriere). Nichts hier verändert Spielzustand.
const TILE_IM={};
export function tileImg(k){if(k in TILE_IM)return TILE_IM[k];const src=typeof window!=='undefined'&&window.__TILES__&&window.__TILES__[k];if(!src||typeof Image==='undefined')return TILE_IM[k]=null;const im=new Image();im.src=src;return TILE_IM[k]=im}
const qOk=im=>!!im&&im.complete&&im.naturalWidth>0;
const Q_PINK='#ff7ae6',Q_VIO='#d96bff';
function qGlow(g,x,y,r,col,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore()}
// Funken ohne Zustand: aus der Zeit abgeleitet (aufsteigend, leicht pendelnd, ausblendend)
function qSparks(g,x,y,spread,rise,n,t,col,a,seed=0){g.save();g.globalCompositeOperation='lighter';g.fillStyle=col;
 for(let i=0;i<n;i++){const ph=((t*.45+i/n+seed*.137)%1),sx=x+Math.sin(i*12.9898+seed)*spread+Math.sin(t*2+i)*8,sy=y-ph*rise;g.globalAlpha=a*Math.sin(ph*Math.PI);g.beginPath();g.arc(sx,sy,1.6+(i%3),0,7);g.fill()}
 g.restore()}
// Welt (unter den Kämpfern): Schalter + Tor
export function drawQuestWorld(g,game,t){const s=game.story,q=s&&s.quest;if(!q)return;
 const sw=tileImg(q.done?'switch_on':'switch_off'),gt=tileImg('gate');
 // --- Tor ---
 {const gx=q.gate.x,gh=300,gw=gh*530/412,gy=GROUND+10,o=q.open;
  // offenes Tor: Lichtstrahlen aus der Öffnung nach hinten/oben
  if(o>0){g.save();g.globalCompositeOperation='lighter';const a=.34*o;for(let i=0;i<5;i++){const ang=-Math.PI/2+(i-2)*.2+Math.sin(t*.8+i)*.03,L=360+i%2*80,gr=g.createLinearGradient(gx,gy-110,gx+Math.cos(ang)*L,gy-110+Math.sin(ang)*L);gr.addColorStop(0,'rgba(255,122,230,'+a+')');gr.addColorStop(1,'rgba(255,122,230,0)');g.fillStyle=gr;g.beginPath();g.moveTo(gx-22,gy-110);g.lineTo(gx+22,gy-110);g.lineTo(gx+Math.cos(ang)*L+70,gy-110+Math.sin(ang)*L);g.lineTo(gx+Math.cos(ang)*L-70,gy-110+Math.sin(ang)*L);g.closePath();g.fill()}g.restore()}
  if(qOk(gt))g.drawImage(gt,gx-gw/2,gy-gh,gw,gh);
  else{g.save();g.strokeStyle=Q_VIO;g.lineWidth=6;g.strokeRect(gx-gw*.3,gy-gh*.8,gw*.6,gh*.8);g.restore()}
  // Energiebarriere zwischen den Torpfeilern: pulsierend + Scanlinien, zerfällt beim Öffnen in Funken
  const bx=gx-gw*.17,bw=gw*.34,by=gy-gh*.62,bh=gh*.62,al=1-o;
  if(al>.01){g.save();g.beginPath();g.rect(bx,by,bw,bh);g.clip();
   const gr=g.createLinearGradient(0,by,0,by+bh);gr.addColorStop(0,'rgba(217,107,255,'+(.15+.1*Math.sin(t*3))*al+')');gr.addColorStop(1,'rgba(255,122,230,'+(.5+.12*Math.sin(t*3.4))*al+')');g.fillStyle=gr;g.fillRect(bx,by,bw,bh);
   g.globalCompositeOperation='lighter';g.strokeStyle=Q_PINK;g.lineWidth=2;g.globalAlpha=.5*al;for(let i=0;i<9;i++){const yy=by+((i/9+t*.25)%1)*bh;g.beginPath();g.moveTo(bx,yy);g.lineTo(bx+bw,yy);g.stroke()}g.restore();
   g.save();g.shadowColor=Q_PINK;g.shadowBlur=18;g.strokeStyle=Q_VIO;g.globalAlpha=.8*al;g.lineWidth=3;g.strokeRect(bx,by,bw,bh);g.restore()}
  qGlow(g,gx,gy-gh*.35,150,q.done?Q_PINK:Q_VIO,q.done?.35+.1*Math.sin(t*3):.16);
  if(o>0&&o<1)qSparks(g,gx,gy-20,bw*.5,gh*.7,26,t*3,Q_PINK,.9,3)   // Zerfall der Barriere
  else if(q.done)qSparks(g,gx,gy-30,bw*.45,gh*.55,8,t,Q_PINK,.55,3)}
 // --- Schalter ---
 {const sx=q.sw.x,sh=190,sw_=sh*611/661,sy=GROUND+8,pulse=.5+.5*Math.sin(t*2.4);
  qGlow(g,sx,sy-sh*.5,q.done?210:120,q.done?Q_PINK:Q_VIO,q.done?.5:.12+.1*pulse);   // aus: sanftes Locken, an: kräftiges Leuchten
  if(qOk(sw))g.drawImage(sw,sx-sw_/2,sy-sh,sw_,sh);
  else{g.save();g.fillStyle=q.done?Q_PINK:'#4a3b78';g.fillRect(sx-40,sy-sh,80,sh);g.restore()}
  if(q.done)qSparks(g,sx,sy-sh*.4,50,200,14,t,Q_PINK,.9,1);
  else qSparks(g,sx,sy-sh*.45,34,120,4,t,Q_VIO,.45,5)}}
// HUD (Bildschirmraum): freigeschaltete Fähigkeiten als Icons + Einblendung „NEUE FÄHIGKEIT“
export function drawQuestHud(g,hud,game,t){const s=game.story;if(!s)return;
 // Fähigkeiten-Icons: klein, unten rechts, direkt links neben der Item-Leiste (Item-Leiste = 3×88 + 2×5 px, rechtsbündig bei W-30)
 {let i=0;for(const id of Object.keys(ABILITIES)){if(!LOOT.abilities[id])continue;const a=ABILITIES[id],im=tileImg(a.icon),x=W-30-274-12-22-i*28,y=H-38,r=11,cx=x+r,cy=y+r;i++;
  qGlow(g,cx,cy,r+7,Q_VIO,.28+.08*Math.sin(t*2+i));
  g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();if(qOk(im))g.drawImage(im,x,y,r*2,r*2);else{g.fillStyle='#3a2468';g.fillRect(x,y,r*2,r*2)}g.restore();
  g.save();g.strokeStyle=Q_PINK;g.lineWidth=1.5;g.shadowColor=Q_PINK;g.shadowBlur=6;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();g.restore()}}
 // Einblendung (ca. 4,5 s)
 const ab=s.abil;if(ab&&ab.t<270){const a=ABILITIES[ab.id],T=ab.t,fi=Math.min(1,T/24),fo=Math.min(1,(270-T)/36),al=Math.max(0,Math.min(fi,fo)),im=tileImg(a.icon),cx=W/2,cy=250,R=64*(1+(1-fi)*.6);
  g.save();g.globalAlpha=al;
  qGlow(g,cx,cy,R*2.6,Q_VIO,.55+.15*Math.sin(T/6));
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=al*.35;for(let i=0;i<8;i++){const ang=T/90+i*Math.PI/4;g.fillStyle=Q_PINK;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(ang-.07)*R*3,cy+Math.sin(ang-.07)*R*3);g.lineTo(cx+Math.cos(ang+.07)*R*3,cy+Math.sin(ang+.07)*R*3);g.closePath();g.fill()}g.restore();   // rotierende Lichtstrahlen
  if(qOk(im))g.drawImage(im,cx-R,cy-R,R*2,R*2);
  hud.txt(g,'NEUE FÄHIGKEIT',cx,cy+R+38,30,'#ffffff','center',Q_PINK);hud.txt(g,a.name,cx,cy+R+70,22,Q_PINK,'center',Q_VIO);if(a.txt)hud.txt(g,a.txt,cx,cy+R+96,14,'#e8ecff','center');
  g.restore()}}
