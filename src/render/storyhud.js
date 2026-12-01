import{DEALER,ROLL,wrapText}from'../core/blackmarket.js';
import{CHARACTERS,CLEAR_UNLOCKS}from'../core/characters.js';
import{GROUND,H,W}from'../core/config.js';
import{ITEMS}from'../core/items.js';
import{DIE,LOOT,dieWins,itemCount,ownsChar}from'../core/loot.js';
import{CHAPTERS,LV}from'../core/story.js';

import{drawPortrait,drawSpriteFrame}from'./sprites.js';
import{drawParkourScene}from'./parkourdeco.js';
import{drawQuestHud,drawQuestWorld}from'./questdeco.js';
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
 drawSpriteFrame(g,DEALER.id,d.frame(game.frame),x,y0,d.facing,.96,a);
 // Hinweis: E – ansprechen
 if(d.near&&!d.active&&a>.9){const bob=Math.sin(t*4)*3,bx=x,by=y0-262+bob;g.fillStyle='rgba(10,6,20,.82)';g.strokeStyle='#b98bff';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(bx-74,by-16,148,28,8):g.rect(bx-74,by-16,148,28);g.fill();g.stroke();
  g.fillStyle='#ffffff';g.font='700 15px Rajdhani, "Segoe UI", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('E  –  ANSPRECHEN',bx,by-1)}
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
export function drawDealerUi(g,hud,game,t){const d=game.story&&game.story.dealer;if(!d||!d.active)return;const ch=CHARACTERS[DEALER.id],col=ch.glow;
 g.save();g.globalAlpha=.32;g.fillStyle='#04020a';g.fillRect(0,0,W,H);g.globalAlpha=1;
 hud.kPlate(g,DLG.x,DLG.y,DLG.w,DLG.h,{col,on:true,sk:10,t});
 g.fillStyle='#0b0716cc';g.fillRect(DLG.x+14,DLG.y+14,150,150);g.strokeStyle=col;g.lineWidth=2;g.strokeRect(DLG.x+14,DLG.y+14,150,150);
 g.save();g.beginPath();g.rect(DLG.x+15,DLG.y+15,148,148);g.clip();   // Porträt = aktuelle Sprech-Pose (Oberkörper), die Gesten wechseln mit dem Text
 if(!drawSpriteFrame(g,DEALER.id,d.frame(game.frame),DLG.x+89,DLG.y+19+246,1,1.2,1,false))drawPortrait(g,ch,DLG.x+89,DLG.y+82,138,false);
 g.restore();
 hud.txt(g,DEALER.name,DLG.x+89,DLG.y+184,20,'#ffffff','center',col);hud.txt(g,DEALER.title,DLG.x+89,DLG.y+202,10,'#d6b8ff','center');
 const tx=DLG.x+190,ls=wrapText(d.say.slice(0,Math.floor(d.shown)),44);
 if(!d.roll)ls.forEach((ln,i)=>hud.txt(g,ln,tx,DLG.y+40+i*25,16,'#f2ecff','left'));else drawDie(g,hud,d,tx+150,DLG.y+80);
 if(!d.roll&&!d.typing&&d.node==='menu'&&Math.floor(t*2)%2===0)hud.txt(g,'▼',tx+330,DLG.y+DLG.h-62,14,col,'center');
 hud.txt(g,`COINS ${LOOT.coins}  ·  BOOSTER ${LOOT.packs}  ·  TICKETS ${LOOT.tickets}`,tx,DLG.y+DLG.h-32,13,'#ffd23f','left');
 hud.txt(g,d.roll?'ENTER – überspringen':'↑↓ wählen · ENTER / E bestätigen · ESC zurück',tx,DLG.y+DLG.h-14,11,'#9aa4e8','left');
 d.opts.forEach((o,i)=>{const r=dealerOptRect(i),on=i===d.sel;hud.kPlate(g,r.x,r.y,r.w,r.h,{col:o.ok?col:'#6a6a80',on,sk:6,t,al:o.ok?1:.6});
  hud.txt(g,o.label,r.x+16,r.y+20,14,o.ok?(on?'#ffffff':'#d6c8ff'):'#8a8aa0','left',on&&o.ok?col:null);
  if(o.sub)hud.txt(g,o.sub,r.x+r.w-14,r.y+20,11,o.ok?'#ffd23f':'#a06a70','right')});
 g.restore()}
export function storyMobBars(g,game){const s=game.story;if(!s)return;
 for(const it of s.items||[]){const b=Math.sin(game.frame/12+it.x)*3,x=it.x,y=it.y+b;const pk=it.kind==='pack'||it.kind==='ticket'||it.kind==='special',c=it.kind==='ticket'?'#ffd23f':it.kind==='special'?'#7dff9a':pk?'#72e9f4':'#9a8dff';g.save();g.shadowColor=c;g.shadowBlur=14;g.fillStyle=pk?'#082b37':'#171333';g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.moveTo(x-8,y-30);g.lineTo(x+13,y-30);g.lineTo(x+13,y-5);g.lineTo(x+8,y);g.lineTo(x-13,y);g.lineTo(x-13,y-25);g.closePath();g.fill();g.stroke();
  g.fillStyle=c;if(pk){g.beginPath();for(let i=0;i<10;i++){const r=i%2?4:9,a=i*Math.PI/5-Math.PI/2;g.lineTo(x+Math.cos(a)*r,y-15+Math.sin(a)*r)}g.fill()}else{g.fillRect(x-3,y-24,6,18);g.fillRect(x-9,y-18,18,6)}g.restore()}
 for(const m of s.alive()){const z=m.char.size||1,w=52*z,x=m.x-w/2,y=m.y-168*z,a=m.char.id==='mantisAlpha';if(m.char.storyBoss||(!a&&m.hp>=m.maxHp))continue;
  g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-1,y-1,w+2,7);g.fillStyle=a?'#ff7a3a':'#8dff6a';g.fillRect(x,y,w*Math.max(0,m.hp/m.maxHp),5)}}
export const bar=(g,x,y,w,h,v,c0,c1)=>{g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-2,y-2,w+4,h+4);const gr=g.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.fillRect(x,y,w*Math.max(0,Math.min(1,v)),h)};
export function drawStoryHud(g,hud,game,t,cv){const s=game.story,p=game.p1,A=game.arcade;if(!s)return;const E=s.encs,L=s.cfg.look,ACC=L.acc;
 g.save();
 hud.storyBase(g,game,game.frame);   // gleiche Leiste wie in den anderen Modi
 const wv=Math.min(s.enc+(s.state==='fight'?1:0),E.length);g.save();g.globalAlpha=.82;hud.lab(g,`KAPITEL ${s.ch}  ·  WELLE ${wv}/${E.length}`,W-28,26,9,'#d4f6fa','right',2,'#63e5ee');hud.lab(g,`BESIEGT  ${s.kills}`,W-28,40,8,'#8fa6c8','right',2);hud.lab(g,`BOOSTER ${LOOT.packs}  ·  COINS ${LOOT.coins}`,W-28,53,8,'#c9a93a','right',2);g.restore();   // klein + dezent

 {const pk=s.cfg.parkour;if(pk&&p.y<GROUND-110){const hgt=Math.max(0,(GROUND-p.y)/100),tot=pk.height/100,bx=W-22,by=140,bh=250,f=Math.min(1,hgt/tot);   // Höhenanzeige beim Klettern
  g.save();g.fillStyle='rgba(185,196,255,.25)';g.fillRect(bx,by,4,bh);g.fillStyle='#ffd23f';g.shadowColor='#ffd23f';g.shadowBlur=8;g.fillRect(bx,by+bh*(1-f),4,bh*f);g.beginPath();g.arc(bx+2,by+bh*(1-f),6,0,7);g.fill();g.restore();
  hud.lab(g,`HÖHE ${hgt.toFixed(0)} m`,W-34,by+bh*(1-f)+4,11,'#ffd23f','right',2,'#ffd23f');hud.lab(g,`SCHATZ ${tot.toFixed(0)} m`,W-34,by-8,9,'#ffd23f','right',2)}}
 {const px=W/2-40,pw=260,py=30,TQ='#63e5ee',pr=Math.max(0,Math.min(1,(p.x-LV.start)/(LV.x1-LV.start))),pxp=px+pr*pw;   // Fortschrittsleiste: schmale Glaskapsel, türkis leuchtende Linie
  g.save();g.globalAlpha=.78;
  g.fillStyle='rgba(6,12,30,.4)';g.strokeStyle='rgba(99,229,238,.2)';g.lineWidth=1;hud.kChamfer(g,px-12,py-8,pw+24,18,5);g.fill();g.stroke();
  g.lineCap='round';g.strokeStyle='rgba(99,229,238,.28)';g.lineWidth=1.2;g.beginPath();g.moveTo(px,py+1);g.lineTo(px+pw,py+1);g.stroke();   // Gesamtstrecke
  g.save();g.strokeStyle=TQ;g.shadowColor=TQ;g.shadowBlur=7;g.lineWidth=1.6;g.beginPath();g.moveTo(px,py+1);g.lineTo(pxp,py+1);g.stroke();g.restore();   // geschafft
  for(let i=0;i<E.length;i++){const x=px+(E[i].x-LV.start)/(LV.x1-LV.start)*pw,done=i<s.cp,bs=!!E[i].boss,c=done?'#7dffc8':bs?'#ff9a5a':'#aebfe0',z=bs?3.2:2.5;
   g.save();g.fillStyle=c;if(done||bs){g.shadowColor=c;g.shadowBlur=6}g.globalAlpha=done||bs?1:.75;g.translate(x,py+1);g.rotate(Math.PI/4);g.fillRect(-z,-z,z*2,z*2);g.restore()}
  g.save();g.fillStyle='#e4fdff';g.shadowColor=TQ;g.shadowBlur=10;g.beginPath();g.arc(pxp,py+1,3,0,7);g.fill();g.restore();   // Spieler
  g.restore()}
 if(s.msg){const m=s.msg,a=Math.min(1,m.t/25,(170-Math.min(170,m.t))/12+.2);g.globalAlpha=Math.max(0,Math.min(1,a));hud.txt(g,m.title,W/2,150,38,'#ffffff','center',ACC);hud.txt(g,m.say,W/2,182,16,'#e8ecff','center');g.globalAlpha=1}
 if(s.state==='walk'&&s.goT>70&&s.enc<E.length&&!(s.dealer&&s.dealer.active)){g.save();g.globalAlpha=.55+.4*Math.sin(t*4);hud.txt(g,'WEITER  ➜',W-96,250,15,'#7ff0f8','center','#63e5ee');g.restore()}
 const bo=s.alive().find(m=>m.char.storyBoss);   // Boss-Leiste (oben Mitte): Name, Lebensbalken, Marke bei 50 % (Wutphase)
 if(bo&&game.phase==='fight'){const bw=480,bx=W/2-bw/2,by=92;hud.lab(g,bo.char.name,W/2,78,14,'#ffffff','center',5,bo.char.glow);hud.kBar(g,bx,by,bw,12,bo.hp/bo.maxHp,'#ff4a5a',game.frame,8);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(bx+bw/2-1,by-3,2,18);if(s.rage&&Math.floor(t*3)%2===0)hud.txt(g,'WUT',bx+bw+34,by+13,12,'#ff6a7a','center')}
 if(game.phase==='fight'&&s.cp===0&&s.ft<420&&s.state==='walk')hud.txt(g,'A / D laufen · W springen · J K L Angriff · U Special · O Dash · 1 2 3 Items',W/2,H-24,13,'#c9d0ff','center');
 if(game.phase==='intro'&&s.cp===0){const a=game.pf<190?1:Math.max(0,1-(game.pf-190)/70);g.globalAlpha=.78*a;g.fillStyle='#04020a';g.fillRect(0,0,W,H);g.globalAlpha=a;
  hud.txt(g,'KAPITEL '+s.ch,W/2,190,16,ACC,'center');hud.txt(g,s.cfg.name,W/2,240,s.cfg.name.length>14?40:50,'#ffffff','center',ACC);
  hud.txt(g,s.cfg.intro[0],W/2,290,15,'#e8ecff','center');hud.txt(g,s.cfg.intro[1],W/2,314,15,'#e8ecff','center');g.globalAlpha=1}
 if(A&&(A.state==='gameover'||A.state==='victory')){const v=A.state==='victory';g.globalAlpha=.7;g.fillStyle='#04020a';g.fillRect(0,0,W,H);g.globalAlpha=1;
  hud.txt(g,v?s.cfg.win.title:'BESIEGT',W/2,230,v&&s.cfg.win.title.length>14?46:54,'#ffffff','center',v?ACC:'#ff4a5a');
  hud.txt(g,v?s.cfg.win.say:'ENTER – weiter ab Checkpoint',W/2,280,18,'#e8ecff','center');
  if(v&&A.hasNextChapter){const nx=CHAPTERS[s.ch];hud.txt(g,`ENTER – Kapitel ${nx.id}: ${nx.name}`,W/2,318,20,'#ffffff','center',nx.look.acc)}
  if(v&&s.ch===5&&!ownsChar('cyberdemon'))hud.txt(g,`NEU IM SHOP: ${CHARACTERS.cyberdemon.name} – als Kämpfer kaufbar (Taste P)`,W/2,A.hasNextChapter?378:340,18,'#ffb347','center','#ffb347');   // Finale (Kapitel 5) geschafft (steht unter der ESC-Zeile): A1LIEN wird im Shop kaufbar
  if(v&&s.ch===4&&!ownsChar('anubis')){const au=CLEAR_UNLOCKS.find(u=>u.id==='anubis');hud.txt(g,`${CHARACTERS.anubis.name}: im Shop kaufbar (Taste P)${au?` oder nach ${au.n} Durchläufen frei`:''}`,W/2,A.hasNextChapter?378:340,18,'#ffd45a','center','#ffd45a')}   // Kapitel 4 geschafft: Hinweis auf Anubis
  if(v&&s.ch===3&&!ownsChar('bear')){const bu=CLEAR_UNLOCKS.find(u=>u.id==='bear');hud.txt(g,`${CHARACTERS.bear.name}: im Shop kaufbar (Taste P)${bu?` oder nach ${bu.n} Durchläufen frei`:''}`,W/2,A.hasNextChapter?378:340,18,'#e08a4a','center','#e08a4a')}   // Kapitel 3 geschafft: Hinweis auf URSUS
  if(v&&A.newUnlock)hud.txt(g,`NEUER KÄMPFER FREIGESCHALTET: ${CHARACTERS[A.newUnlock].name}`,W/2,372,18,'#7dff4a','center','#7dff4a');   // z. B. ST3-G0 nach dem 3. Durchlauf
  hud.txt(g,'ESC – Menü'+(LOOT.packs>0?`   ·   B – Booster öffnen (${LOOT.packs})`:''),W/2,v&&A.hasNextChapter?348:308,14,'#9aa4e8','center')}
 drawQuestHud(g,hud,game,t);
 drawItemBar(g,hud,game,t);
 drawDealerUi(g,hud,game,t);
 g.restore()}
// Item-Leiste unten RECHTS, klein und flach (Hyper-Anzeige sitzt unten links): Taste 1/2/3, Name, Anzahl im Beutel (grau = leer, Rahmen = zuletzt gewähltes Item für Q / R3)
export function drawItemBar(g,hud,game,t){const s=game.story;if(!s||game.phase!=='fight'||s.state==='done'||(s.dealer&&s.dealer.active))return;
 const w=88,h=22,gap=5,x0=W-30-(ITEMS.length*w+(ITEMS.length-1)*gap),y=H-38;   // x0 = rechtsbündig (W-30); die Fähigkeiten-Icons in questdeco.js sitzen links daneben
 ITEMS.forEach((it,i)=>{const n=itemCount(it.id),x=x0+i*(w+gap),on=n>0&&i===s.isel;
  hud.kPlate(g,x,y,w,h,{col:n?it.col:'#6a6a80',on,sk:4,t,al:n?1:.55});
  hud.txt(g,String(i+1),x+11,y+16,12,n?'#ffffff':'#8a8aa0','center',n?it.col:null);
  hud.txt(g,it.short,x+w/2-2,y+15,9,n?'#ffffff':'#8a8aa0','center');
  hud.txt(g,'x'+n,x+w-12,y+16,11,n?'#ffd23f':'#8a8aa0','center')})}
