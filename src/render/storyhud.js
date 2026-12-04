import{DEALER,ROLL,wrapText}from'../core/blackmarket.js';
import{CHARACTERS,CLEAR_UNLOCKS}from'../core/characters.js';
import{GROUND,H,W}from'../core/config.js';
import{ITEMS}from'../core/items.js';
import{DIE,LOOT,dieWins,itemCount,ownsChar}from'../core/loot.js';
import{CHAPTERS,LV}from'../core/story.js';

import{drawPortrait,drawSpriteFrame}from'./sprites.js';
import{drawParkourScene}from'./parkourdeco.js';
import{drawQuestHud,drawQuestWorld}from'./questdeco.js';
import{glitchFk}from'./titlefx.js';
import{teslaPanel}from'./tesla.js';
import{PCB,pcbPanel}from'./pcb.js';
// Story-Modus: nur Spiellogik (Kanten, Parkour-Plattformen, Händler). Die gezeichnete Kulisse entfällt zugunsten des Hintergrundbilds.
export function storyWorld(g,game,t){const L=(game.story&&game.story.cfg||CHAPTERS[0]).look;g.save();g.restore();drawLedges(g,game,t,L);drawParkourScene(g,game,t,L);drawQuestWorld(g,game,t);drawDealer(g,game,t)}
// Kanten/Ebenen (Kapitel-Config: ledges, core/terrain.js): Steinblock mit leuchtender Oberkante und Seitenkanten. Die Figuren stehen auf der Oberkante (Standfläche = GROUND - h).
function drawLedges(g,game,t,L){const T=game.story&&game.story.terrain;if(!T)return;const G=L.ground||['#1b1430','#0a0714'];g.save();
 for(const l of[...T.ledges].sort((a,b)=>a.h-b.h)){const w=l.x1-l.x0,y=GROUND-l.h,bot=GROUND+16;
  g.save();g.shadowColor=L.acc;g.shadowBlur=18;g.fillStyle='#1b1430';g.fillRect(l.x0,y,w,bot-y);g.restore();
  g.save();g.beginPath();g.rect(l.x0,y,w,bot-y);g.clip();
  const gr=g.createLinearGradient(0,y,0,bot);gr.addColorStop(0,G[0]);gr.addColorStop(1,G[1]);g.fillStyle=gr;g.globalAlpha=.92;g.fillRect(l.x0,y,w,bot-y);
  g.globalAlpha=.3;g.strokeStyle=L.line;g.lineWidth=1;   // Steinfugen
  for(let yy=y+30,r=0;yy<bot;yy+=30,r++){g.beginPath();g.moveTo(l.x0,yy);g.lineTo(l.x1,yy);for(let xx=l.x0+(r%2?40:0);xx<l.x1;xx+=80){g.moveTo(xx,yy);g.lineTo(xx,yy-30)}g.stroke()}
  g.restore();
  g.fillStyle=L.line;g.globalAlpha=.95;g.fillRect(l.x0-3,y,w+6,4);g.globalAlpha=.3;g.fillRect(l.x0-3,y+4,w+6,8);   // leuchtende Oberkante
  g.globalAlpha=.8;g.fillStyle=L.acc;g.fillRect(l.x0-3,y,3,bot-y);g.fillRect(l.x1,y,3,bot-y);g.globalAlpha=1}   // Seitenkanten
 g.restore()}
// ---------- Schwarzmarkthändler KORVUS (NPC): Rabe in der Welt, Dialog-Panel im HUD ----------
// Welt (unter der Kamera, vor den Kämpfern gezeichnet): nur der Rabe mit Sprech-Gesten (Frames aus assets/rabe: Dealer.frame()).
export function drawDealer(g,game,t){const d=game.story&&game.story.dealer;if(!d||d.alpha<=.01)return;const x=d.x,a=d.alpha,y0=d.y;
 g.save();g.globalAlpha=a;   // nur Corvus selbst – kein Marktstand (Kisten, Tuch, Laterne) mehr
 drawSpriteFrame(g,DEALER.id,d.frame(game.frame),x,y0,d.facing,.96,a,true,true);
 // Hinweis: E – ansprechen
 if(d.near&&!d.active&&a>.9){const bob=Math.sin(t*4)*3,bx=x,by=y0-262+bob,pu=.6+.4*Math.sin(t*6),col=CHARACTERS[DEALER.id].glow,sk=9,w=196,h=30,x1=bx-w/2,y1=by-h/2,poly=()=>{g.beginPath();g.moveTo(x1+sk,y1);g.lineTo(x1+w,y1);g.lineTo(x1+w-sk,y1+h);g.lineTo(x1,y1+h);g.closePath()};   // Hinweis: gleiche eckige Schrägplatte wie die Buttons (keine runden Ecken)
  g.save();poly();g.fillStyle='rgba(12,10,40,.6)';g.fill();g.fillStyle='rgba(105,172,240,.14)';g.fill();
  g.shadowColor=col;g.shadowBlur=10+8*pu;g.strokeStyle=col;g.lineWidth=1.6;g.stroke();g.shadowBlur=0;
  g.shadowColor='hsla(200,100%,70%,1)';g.shadowBlur=8;g.fillStyle='#ffffff';g.font='italic 900 15px Rajdhani, "Segoe UI", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('[E]  ANSPRECHEN',bx,by-1);g.restore()}
 g.restore()}
// Dialog-Panel (Bildschirmraum): Porträt, Name, Text (tippt sich ein), Auswahlzeilen rechts (Maus + Tasten), Coins/Booster oben.
export const DLG={x:24,y:76,w:W-48,h:214};   // oben, damit der Händler (Sprech-Gesten) und der Spieler darunter sichtbar bleiben
export const dealerOptRect=i=>({x:W-362,y:DLG.y+14+i*36,w:322,h:31});
export function hitDealerOpt(lx,ly,n){for(let i=0;i<n;i++){const r=dealerOptRect(i);if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return i}return -1}
// Würfel-Animation beim Plaudern (Tageswurf): ein W20 taumelt und springt, wird langsamer und bleibt liegen (Zeiten: ROLL in core/blackmarket.js); danach TREFFER! (pink, Leuchten) oder NIETE.
// Zustand: Dealer.roll {t, show (gezeigte Zahl), val (Endzahl), res 'won'|'miss'}. Treffer = obere Zahlen (dieWins in core/loot.js).
function drawDie(g,hud,d,cx,cy){const r=d.roll,E=ROLL.settle,k=Math.min(1,r.t/E),ease=1-Math.pow(1-k,3),landed=r.t>=E,won=r.res==='won',col=landed?(won?'#ff7ae6':'#8aa0c8'):'#d6b8ff',R=40,
  bounce=landed?0:Math.abs(Math.sin(r.t*.3))*46*(1-ease),rot=landed?0:r.t*.42*(1-ease)+Math.sin(r.t*.9)*.15*(1-ease),pop=landed?1+Math.max(0,1-(r.t-E)/10)*.22:1;
 g.save();g.translate(cx,cy-bounce);g.scale(pop,pop);
 g.save();g.globalAlpha=.35*(1-bounce/46*.6);g.fillStyle='#000';g.beginPath();g.ellipse(0,R+12+bounce,R*.9,7,0,0,7);g.fill();g.restore();   // Schatten am Boden
 g.rotate(rot);g.shadowColor=col;g.shadowBlur=landed&&won?30:14;
 const P=[];for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;P.push([Math.cos(a)*R,Math.sin(a)*R])}
 g.fillStyle='#150c2a';g.strokeStyle=col;g.lineWidth=3;g.lineJoin='round';g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();g.stroke();g.shadowBlur=0;
 g.globalAlpha=.55;g.lineWidth=1.4;g.beginPath();[0,2,4].forEach((i,j)=>{const p=P[i];j?g.lineTo(p[0]*.55,p[1]*.55):g.moveTo(p[0]*.55,p[1]*.55)});g.closePath();g.stroke();   // Facetten: inneres Dreieck + Kanten zu den Ecken
 g.beginPath();[0,2,4].forEach(i=>{g.moveTo(P[i][0]*.55,P[i][1]*.55);g.lineTo(P[i][0],P[i][1]);g.moveTo(P[i][0]*.55,P[i][1]*.55);g.lineTo(P[(i+1)%6][0],P[(i+1)%6][1]);g.moveTo(P[i][0]*.55,P[i][1]*.55);g.lineTo(P[(i+5)%6][0],P[(i+5)%6][1])});g.stroke();g.globalAlpha=1;
 g.rotate(-rot);hud.txt(g,String(r.show),0,10,landed?32:28,'#ffffff','center',col);   // Zahl bleibt gerade lesbar
 g.restore();
 hud.txt(g,`W${DIE}  ·  AB ${DIE-dieWins()+1} = SPEZIALPACK`,cx,DLG.y+DLG.h-44,12,'#9aa4e8','center');
 if(landed){g.save();const s=1+Math.max(0,1-(r.t-E)/8)*.5;g.translate(cx,DLG.y+DLG.h-68);g.scale(s,s);hud.txt(g,won?'TREFFER!':'NIETE',0,0,22,won?'#ffffff':'#c8d4f0','center',col);g.restore()}}
// Saphirglas (wie Shop/Vault/Charakterwahl): Tanzanit-Tönung (hud.sapphire) + dünner Glasverlauf, heller Rand, innerer Cyan-Rand; o.glow = Randleuchten für aktive Elemente
function glassPlate(g,hud,x,y,w,h,r,o={}){const k=o.k==null?.55:o.k,al=o.al==null?1:o.al;
 g.save();g.globalAlpha*=al;hud.kChamfer(g,x,y,w,h,r);hud.sapphire(g,x,y,w,h,k);

 if(o.glow){g.shadowColor=o.glow;g.shadowBlur=o.gb||16;g.strokeStyle=o.glow;g.lineWidth=1.4;g.stroke();g.shadowBlur=0}   // kein weißer Rahmen: nur Neon-Rand in der Farbe
 if(o.inner!==false){const i=Math.max(4,r*.45);hud.kChamfer(g,x+i,y+i,w-i*2,h-i*2,Math.max(3,r-i*.6));g.strokeStyle='rgba(127,232,255,.28)';g.lineWidth=1;g.stroke()}
 g.restore()}
export function drawDealerUi(g,hud,game,t){const d=game.story&&game.story.dealer;if(!d||!d.active)return;const ch=CHARACTERS[DEALER.id],col=ch.glow;
 g.save();g.globalAlpha=.32;g.fillStyle='#04020a';g.fillRect(0,0,W,H);g.globalAlpha=1;
 glassPlate(g,hud,DLG.x,DLG.y,DLG.w,DLG.h,22,{k:.62});   // Saphirglas-Panel (ohne farbigen Außenrahmen)
 {const r={x:DLG.x,y:DLG.y,w:DLG.w,h:DLG.h},clip=()=>hud.kChamfer(g,DLG.x+1,DLG.y+1,DLG.w-2,DLG.h-2,22);if(PCB.mode==='tesla')teslaPanel(g,r,clip);else pcbPanel(g,r,clip)}   // Leiterbahnen im Glas wie bei Shop/Charakterwahl, hinter Porträt und Texten
 glassPlate(g,hud,DLG.x+14,DLG.y+14,150,150,12,{k:.35,inner:false});g.save();g.fillStyle='rgba(5,8,24,.38)';hud.kChamfer(g,DLG.x+15,DLG.y+15,148,148,11);g.fill();hud.kChamfer(g,DLG.x+15,DLG.y+15,148,148,11);g.clip();   // Porträt = aktuelle Sprech-Pose (Oberkörper), die Gesten wechseln mit dem Text
 if(!drawSpriteFrame(g,DEALER.id,d.frame(game.frame),DLG.x+89,DLG.y+19+246,1,1.2,1,false,true))drawPortrait(g,ch,DLG.x+89,DLG.y+82,138,false);
 g.restore();
 hud.txt(g,DEALER.name,DLG.x+89,DLG.y+184,20,'#ffffff','center',col);hud.txt(g,DEALER.title,DLG.x+89,DLG.y+202,10,'#d6b8ff','center');
 const tx=DLG.x+190,ls=wrapText(d.say.slice(0,Math.floor(d.shown)),44);
 if(!d.roll)ls.forEach((ln,i)=>hud.txt(g,ln,tx,DLG.y+40+i*25,16,'#f2ecff','left'));else drawDie(g,hud,d,tx+150,DLG.y+80);
 if(!d.roll&&!d.typing&&d.node==='menu'&&Math.floor(t*2)%2===0)hud.txt(g,'▼',tx+330,DLG.y+DLG.h-62,14,col,'center');
 hud.txt(g,`COINS ${LOOT.coins}  ·  BOOSTER ${LOOT.packs}  ·  TICKETS ${LOOT.tickets}`,tx,DLG.y+DLG.h-32,13,'rgba(122,255,228,.68)','left');
 hud.txt(g,d.roll?'ENTER – überspringen':'↑↓ wählen · ENTER / E bestätigen · ESC zurück',tx,DLG.y+DLG.h-14,11,'#9aa4e8','left');
 d.opts.forEach((o,i)=>{const r=dealerOptRect(i),on=i===d.sel;hud.kPlate(g,r.x,r.y,r.w,r.h,{col:o.ok?col:'#6a6a80',on,sk:6,t,al:o.ok?1:.6});
  hud.txt(g,o.label,r.x+16,r.y+20,14,o.ok?(on?'#ffffff':'#d6c8ff'):'#8a8aa0','left',on&&o.ok?col:null);
  if(o.sub)hud.txt(g,o.sub,r.x+r.w-14,r.y+20,11,o.ok?'rgba(122,255,228,.68)':'#a06a70','right')});
 g.restore()}
export function storyMobBars(g,game){const s=game.story;if(!s)return;
 for(const it of s.items||[]){const b=Math.sin(game.frame/12+it.x)*3,x=it.x,y=it.y+b;const pk=it.kind==='pack'||it.kind==='ticket'||it.kind==='special',c=it.kind==='ticket'?'#ffd23f':it.kind==='special'?'#7dff9a':pk?'#72e9f4':'#9a8dff';g.save();g.shadowColor=c;g.shadowBlur=14;g.fillStyle=pk?'#082b37':'#171333';g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.moveTo(x-8,y-30);g.lineTo(x+13,y-30);g.lineTo(x+13,y-5);g.lineTo(x+8,y);g.lineTo(x-13,y);g.lineTo(x-13,y-25);g.closePath();g.fill();g.stroke();
  g.fillStyle=c;if(pk){g.beginPath();for(let i=0;i<10;i++){const r=i%2?4:9,a=i*Math.PI/5-Math.PI/2;g.lineTo(x+Math.cos(a)*r,y-15+Math.sin(a)*r)}g.fill()}else{g.fillRect(x-3,y-24,6,18);g.fillRect(x-9,y-18,18,6)}g.restore()}
 for(const m of s.alive()){const z=m.char.size||1,w=52*z,x=m.x-w/2,y=m.y-168*z,a=m.char.id==='mantisAlpha';if(m.char.storyBoss||(!a&&m.hp>=m.maxHp))continue;
  g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-1,y-1,w+2,7);g.fillStyle=a?'#ff7a3a':'#8dff6a';g.fillRect(x,y,w*Math.max(0,m.hp/m.maxHp),5)}}
export const bar=(g,x,y,w,h,v,c0,c1)=>{g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-2,y-2,w+4,h+4);const gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.fillRect(x,y,w*Math.max(0,Math.min(1,v)),h)};
export function drawStoryHud(g,hud,game,t,cv){const s=game.story,p=game.p1,A=game.arcade;if(!s)return;const E=s.encs,L=s.cfg.look,ACC=L.acc,T2=(g,txt,x,y,sz,col,al)=>hud.elec(g,String(txt),x,y,sz>=30?sz:Math.round(sz*.88),al,t,sz>=30?.9:0,0);   // Elektro-Schrift (Titel-/K.O.-Look) für alle Story-Hinweise
 g.save();
 hud.storyBase(g,game,game.frame);   // gleiche Leiste wie in den anderen Modi
 const wv=Math.min(s.enc+(s.state==='fight'?1:0),E.length);hud.elec(g,`KAPITEL ${s.ch}  ·  WELLE ${wv}/${E.length}`,W-28,28,14,'right',t,.35,0);hud.elec(g,`BESIEGT ${s.kills}`,W-28,52,11,'right',t,0,0);hud.elec(g,`BOOSTER ${LOOT.packs}  ·  COINS ${LOOT.coins}`,W-28,70,11,'right',t,0,0);

 {const pk=s.cfg.parkour;if(pk&&p.y<GROUND-110){const hgt=Math.max(0,(GROUND-p.y)/100),tot=pk.height/100,bx=W-22,by=140,bh=250,f=Math.min(1,hgt/tot);   // Höhenanzeige beim Klettern
  g.save();g.fillStyle='rgba(185,196,255,.25)';g.fillRect(bx,by,4,bh);g.fillStyle='rgba(122,255,228,.68)';g.shadowColor='rgba(122,255,228,.68)';g.shadowBlur=8;g.fillRect(bx,by+bh*(1-f),4,bh*f);g.beginPath();g.arc(bx+2,by+bh*(1-f),6,0,7);g.fill();g.restore();
  hud.lab(g,`HÖHE ${hgt.toFixed(0)} m`,W-34,by+bh*(1-f)+4,11,'rgba(122,255,228,.68)','right',2,'rgba(122,255,228,.68)');hud.lab(g,`SCHATZ ${tot.toFixed(0)} m`,W-34,by-8,9,'rgba(122,255,228,.68)','right',2)}}
 {const pw=224,px=424,py=34,pr=Math.max(0,Math.min(1,(p.x-LV.start)/(LV.x1-LV.start))),pxp=px+pr*pw,T=game.frame,pu=.5+glitchFk()*.6;   // Fortschrittsleiste: Glasrohr ohne Hintergrundkasten, rechts neben dem Lebensbalken (HB reicht bis x≈400); Blitze am Kopf
  const tube=()=>hud.kChamfer(g,px-5,py-5,pw+10,10,3);
  g.save();
  tube();const gl=g.createLinearGradient(0,py-5,0,py+5);gl.addColorStop(0,'rgba(215,228,255,.30)');gl.addColorStop(.5,'rgba(150,170,255,.07)');gl.addColorStop(1,'rgba(215,228,255,.2)');g.fillStyle=gl;g.fill();
  if(pxp>px+1){g.save();g.shadowColor='hsla(230,100%,66%,1)';g.shadowBlur=14*pu;g.strokeStyle='hsla(230,100%,70%,.55)';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(px,py);g.lineTo(pxp,py);g.stroke();g.restore();   // Schein um die Füllung
   g.save();tube();g.clip();const gr=g.createLinearGradient(px,0,pxp,0);gr.addColorStop(0,'hsla(268,100%,62%,.9)');gr.addColorStop(.72,'hsla(218,100%,66%,.9)');gr.addColorStop(1,'hsla(200,100%,92%,.95)');g.fillStyle=gr;g.fillRect(px-5,py-5,pxp-px+5,10);   // Flüssigglas
   g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.4;g.beginPath();for(let x=px-14+(T*.9)%14;x<pxp;x+=14){g.moveTo(x,py+4);g.lineTo(x+5,py-4)}g.stroke();   // fließende Energiestreifen
   g.fillStyle='rgba(255,255,255,.32)';g.fillRect(px-5,py-4.5,pxp-px+5,3);g.restore()}
  tube();g.strokeStyle='rgba(238,244,255,.6)';g.lineWidth=1;g.stroke();   // Glaskante
  g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.rect(px-2,py-4.2,pw+4,2.4);g.fill();   // Glanzstreifen oben
  for(let i=0;i<E.length;i++){const x=px+(E[i].x-LV.start)/(LV.x1-LV.start)*pw,done=i<s.cp,bs=!!E[i].boss,nxt=i===s.cp,h=done?150:bs?275:200,z=bs?4.6:3.6;
   g.save();g.translate(x,py);g.shadowColor=`hsla(${h},100%,70%,1)`;g.shadowBlur=(done||bs||nxt?11:4)*(nxt?pu:1);g.fillStyle=`hsla(${h},100%,72%,${done?.9:.3})`;g.strokeStyle=`hsla(${h},100%,88%,1)`;g.lineWidth=1.3;g.rotate(Math.PI/4);g.beginPath();g.rect(-z,-z,z*2,z*2);g.fill();g.stroke();g.restore()}   // Glas-Marker: mint = geschafft, lila = Boss, pulsiert = nächste Welle
  g.save();g.globalCompositeOperation='lighter';const hr=g.createRadialGradient(pxp,py,0,pxp,py,16*pu);hr.addColorStop(0,'#ffffff');hr.addColorStop(.35,'hsla(215,100%,68%,.8)');hr.addColorStop(1,'hsla(268,100%,55%,0)');g.fillStyle=hr;g.beginPath();g.arc(pxp,py,16*pu,0,7);g.fill();g.restore();   // Kopf (Spieler)
  for(let b=0;b<2;b++){if(Math.random()<.4)continue;const up=Math.random()<.5?-1:1,pts=hud.zig(pxp,py,pxp+(Math.random()-.5)*46,py+up*(10+Math.random()*13),5,3);g.save();g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((q,k)=>k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.strokeStyle='hsla(200,100%,78%,1)';g.shadowColor='hsla(200,100%,70%,1)';g.shadowBlur=9;g.lineWidth=1.6;g.stroke();g.strokeStyle='#fff';g.shadowBlur=0;g.lineWidth=.7;g.stroke();g.restore()}   // Blitze am Kopf
  g.restore();
  hud.elec(g,Math.round(pr*100)+'%',px+pw+26,py+1,13,'left',t,0,0)}
 if(s.msg){const m=s.msg,a=Math.min(1,m.t/25,(170-Math.min(170,m.t))/12+.2);g.globalAlpha=Math.max(0,Math.min(1,a));T2(g,m.title,W/2,150,38,'#ffffff','center',ACC);T2(g,m.say,W/2,182,16,'#e8ecff','center');g.globalAlpha=1}
 if(s.state==='walk'&&s.goT>70&&s.enc<E.length&&!(s.dealer&&s.dealer.active)){g.save();g.globalAlpha=.55+.4*Math.sin(t*4);hud.elec(g,'WEITER  >>',W-96,250,17,'center',t,.5,0);g.restore()}
 const bo=s.alive().find(m=>m.char.storyBoss);   // Boss-Leiste (oben Mitte): Name, Lebensbalken, Marke bei 50 % (Wutphase)
 if(bo&&game.phase==='fight'){const bw=480,bx=W/2-bw/2,by=92;hud.elec(g,bo.char.name,W/2,76,20,'center',t,.8,0);hud.kBar(g,bx,by,bw,12,bo.hp/bo.maxHp,'#ff4a5a',game.frame,8);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(bx+bw/2-1,by-3,2,18);if(s.rage&&Math.floor(t*3)%2===0)hud.elec(g,'WUT',bx+bw+34,by+6,16,'center',t,1,0)}
 if(game.phase==='fight'&&s.cp===0&&s.ft<420&&s.state==='walk')T2(g,'A / D laufen · W springen · J K L Angriff · U Special · O Dash · 1 2 3 Items',W/2,H-24,13,'#c9d0ff','center');
 if(game.phase==='intro'&&s.cp===0){const a=game.pf<190?1:Math.max(0,1-(game.pf-190)/70);g.globalAlpha=.78*a;g.fillStyle='#04020a';g.fillRect(0,0,W,H);g.globalAlpha=a;
  T2(g,'KAPITEL '+s.ch,W/2,190,16,ACC,'center');T2(g,s.cfg.name,W/2,240,s.cfg.name.length>14?40:50,'#ffffff','center',ACC);
  T2(g,s.cfg.intro[0],W/2,290,15,'#e8ecff','center');T2(g,s.cfg.intro[1],W/2,314,15,'#e8ecff','center');g.globalAlpha=1}
 if(A&&(A.state==='gameover'||A.state==='victory')){const v=A.state==='victory';g.globalAlpha=.7;g.fillStyle='#04020a';g.fillRect(0,0,W,H);g.globalAlpha=1;
  T2(g,v?s.cfg.win.title:'BESIEGT',W/2,230,v&&s.cfg.win.title.length>14?46:54,'#ffffff','center',v?ACC:'#ff4a5a');
  T2(g,v?s.cfg.win.say:'ENTER – weiter ab Checkpoint',W/2,280,18,'#e8ecff','center');
  if(v&&A.hasNextChapter){const nx=CHAPTERS[s.ch];T2(g,`ENTER – Kapitel ${nx.id}: ${nx.name}`,W/2,318,20,'#ffffff','center',nx.look.acc)}
  if(v&&s.ch===5&&!ownsChar('cyberdemon'))T2(g,`NEU IM SHOP: ${CHARACTERS.cyberdemon.name} – als Kämpfer kaufbar (Taste P)`,W/2,A.hasNextChapter?378:340,18,'#ffb347','center','#ffb347');   // Finale (Kapitel 5) geschafft (steht unter der ESC-Zeile): A1LIEN wird im Shop kaufbar
  if(v&&s.ch===4&&!ownsChar('anubis')){const au=CLEAR_UNLOCKS.find(u=>u.id==='anubis');T2(g,`${CHARACTERS.anubis.name}: im Shop kaufbar (Taste P)${au?` oder nach ${au.n} Durchläufen frei`:''}`,W/2,A.hasNextChapter?378:340,18,'#ffd45a','center','#ffd45a')}   // Kapitel 4 geschafft: Hinweis auf Anubis
  if(v&&s.ch===3&&!ownsChar('bear')){const bu=CLEAR_UNLOCKS.find(u=>u.id==='bear');T2(g,`${CHARACTERS.bear.name}: im Shop kaufbar (Taste P)${bu?` oder nach ${bu.n} Durchläufen frei`:''}`,W/2,A.hasNextChapter?378:340,18,'#e08a4a','center','#e08a4a')}   // Kapitel 3 geschafft: Hinweis auf URSUS
  if(v&&A.newUnlock)T2(g,`NEUER KÄMPFER FREIGESCHALTET: ${CHARACTERS[A.newUnlock].name}`,W/2,372,18,'#7dff4a','center','#7dff4a');   // z. B. ST3-G0 nach dem 3. Durchlauf
  T2(g,'ESC – Menü'+(LOOT.packs>0?`   ·   B – Booster öffnen (${LOOT.packs})`:''),W/2,v&&A.hasNextChapter?348:308,14,'#9aa4e8','center')}
 drawQuestHud(g,hud,game,t);
 drawItemBar(g,hud,game,t);
 drawDealerUi(g,hud,game,t);
 g.restore()}
// Item-Leiste unten RECHTS, klein und flach (Hyper-Anzeige sitzt unten links): Taste 1/2/3, Name, Anzahl im Beutel (grau = leer, Rahmen = zuletzt gewähltes Item für Q / R3)
export function drawItemBar(g,hud,game,t){const s=game.story;if(!s||game.phase!=='fight'||s.state==='done'||(s.dealer&&s.dealer.active))return;
 const w=88,h=22,gap=5,x0=W-30-(ITEMS.length*w+(ITEMS.length-1)*gap),y=H-38;   // x0 = rechtsbündig (W-30); die Fähigkeiten-Icons in questdeco.js sitzen links daneben
 ITEMS.forEach((it,i)=>{const n=itemCount(it.id),x=x0+i*(w+gap),on=n>0&&i===s.isel;
  hud.kPlate(g,x,y,w,h,{col:n?it.col:'#6a6a80',on,sk:4,t,al:n?1:.55,blur:false,nofill:true});   // Form + Farben wie vorher, nur ohne Hintergrundfläche (nofill: keine Glasfüllung, kein Weiß-Verlauf)
  hud.txt(g,String(i+1),x+11,y+16,12,n?'#ffffff':'#8a8aa0','center',n?it.col:null);
  hud.txt(g,it.short,x+w/2-2,y+15,9,n?'#ffffff':'#8a8aa0','center');
  hud.txt(g,'x'+n,x+w-12,y+16,11,n?'rgba(122,255,228,.68)':'#8a8aa0','center')})}
