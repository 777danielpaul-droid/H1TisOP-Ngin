// Slotmaschine im Reward Vault (100 Coins pro Spin): Kämpferbilder als Symbole, H!T x3 = Hauptgewinn (Ticket).
// Glas-Optik wie das restliche HUD; rein renderseitig, Logik/Open-Persistenz liegt in core/loot.js.
import{H,W}from'../core/config.js';
import{CHARACTERS}from'../core/characters.js';
import{LOOT,SLOT_SYMBOLS,SLOT_BONUS,SLOT_COST,spinSlots,slotClaimBonus}from'../core/loot.js';
import{drawFullFrame}from'./sprites.js';
import{F_TECH}from'./fonts.js';
import{drawDemoNotice}from'./demonotice.js';

const SYM={tiger:{n:'H!T',col:'#7fe8ff',hi:'#dffbff'},st3g0:{n:'ST3-G0',col:'#7dff9a',hi:'#e6ffe9'},kitsune:{n:'KITSUNE',col:'#b98bff',hi:'#f0e6ff'},anubis:{n:'ANUBIS',col:'#ffd45a',hi:'#fff4c2'},rabe:{n:'KORVUS',col:'#ff7ae6',hi:'#ffe0f7'}};
const RES={ticket:{t:'HAUPTGEWINN  ·  H!T x3  ·  TICKET',col:'#ffe27a'},code25:{t:'25 % RABATT  ·  ANUBIS x3',col:'#ffd45a'},code15:{t:'15 % RABATT  ·  KITSUNE x3',col:'#b98bff'},code10:{t:'10 % RABATT  ·  ST3-G0 x3',col:'#7dff9a'},brand:{t:'BRAND-REWARD  ·  KORVUS x3',col:'#ff7ae6'},
 pack:{t:'TROSTPREIS  ·  BOOSTER',col:'#7dffd0'},coins:{t:'TROSTPREIS  ·  COINS',col:'#7dffd0'},small:{t:'KLEINER TREFFER',col:'#7dffd0'},miss:{t:'NIETE',col:'#9bbcc2'},bonus:{t:'KORVUS BONUS  ·  GEWONNEN',col:'#ff7ae6'}};
const STOPS=[2200,3000,3800];   // langsam auslaufende Walzen mit Spannungsbogen (Reihenfolge 0/1/2)
const PANEL={x:24,y:104,w:912,h:390};
export const slotInR=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
export const slotOpenRect=()=>({x:180,y:16,w:140,h:28});
export const slotSpinRect=()=>({x:W/2-140,y:424,w:280,h:40});
export const slotBackRect=()=>({x:W/2-80,y:H-56,w:160,h:28});
export const slotBonusRect=i=>{const w=190,h=210,gap=24,x0=W/2-(w*3+gap*2)/2;return{x:x0+i*(w+gap),y:190,w,h}};
export const hitSlotOpen=(x,y)=>slotInR(slotOpenRect(),x,y);
export const hitSlotSpin=(x,y)=>slotInR(slotSpinRect(),x,y);
export const hitSlotBack=(x,y)=>slotInR(slotBackRect(),x,y);
export function hitSlotBonus(x,y){for(let i=0;i<SLOT_BONUS.length;i++)if(slotInR(slotBonusRect(i),x,y))return i;return -1}

export function slotBegin(u){if(!u.slot)u.slot={phase:'idle'};if(LOOT.coins<SLOT_COST)return false;const r=spinSlots();if(!r)return false;
 u.slot={phase:'spin',start:performance.now(),final:r.reels,outcome:r,bonusSel:0};return true}
export function slotPickBonus(u,i){if(!u.slot||u.slot.phase!=='bonus')return false;const p=slotClaimBonus(i);if(!p)return false;u.slot.phase='result';u.slot.outcome={kind:'bonus',prize:p};return true}

function glass(g,hud,r,col='#7fe8ff',al=1){g.save();g.globalAlpha=al;hud.kChamfer(g,r.x,r.y,r.w,r.h,16);
 const gr=g.createLinearGradient(0,r.y,0,r.y+r.h);gr.addColorStop(0,'rgba(235,248,255,.16)');gr.addColorStop(.3,'rgba(105,172,240,.07)');gr.addColorStop(1,'rgba(4,8,18,.28)');g.fillStyle=gr;g.fill();
 g.strokeStyle='rgba(255,255,255,.42)';g.lineWidth=1;g.stroke();hud.kChamfer(g,r.x+4,r.y+4,r.w-8,r.h-8,12);g.strokeStyle=col+'77';g.stroke();g.restore()}
function reelFrame(g,hud,r,id,fade=1){const s=SYM[id]||SYM.tiger;g.save();g.globalAlpha=fade;
 hud.kChamfer(g,r.x,r.y,r.w,r.h,12);const gr=g.createLinearGradient(0,r.y,0,r.y+r.h);gr.addColorStop(0,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(4,8,20,.42)');g.fillStyle=gr;g.fill();
 g.restore()}
function symbolArt(g,hud,id,x,y,w,h,shift=0,fade=1){const s=SYM[id]||SYM.tiger;g.save();g.globalAlpha=fade;
 g.save();hud.kChamfer(g,x+2,y+2,w-4,h-4,11);g.clip();g.translate(0,shift);
 if(!drawFullFrame(g,CHARACTERS[id],x+8,y+6,w-16,h-12,0)){hud.txt(g,s.n[0],x+w/2,y+h*.55,Math.min(52,h*.6),s.col,'center',s.col);hud.txt(g,s.n,x+w/2,y+h-10,8,'#dffbff','center')}
 g.restore();g.strokeStyle=s.col;g.lineWidth=1.5;g.shadowColor=s.col;g.shadowBlur=10;hud.kChamfer(g,x,y,w,h,12);g.stroke();g.restore()}

// Eine Stelle für „welches Symbol steht bei Walzenschritt k in der Mitte“ und „auf welchem Schritt bleibt die Walze für ein Ergebnis-Symbol stehen“:
// Anzeige und Endposition können dadurch nie auseinanderlaufen (früher war die Endposition je Walze um i verschoben – die Walzen zeigten dann andere Symbole als das Ergebnis).
export const symbolAt=k=>SLOT_SYMBOLS[((Math.round(k)%SLOT_SYMBOLS.length)+SLOT_SYMBOLS.length)%SLOT_SYMBOLS.length];
export const reelTarget=id=>SLOT_SYMBOLS.length*3+Math.max(0,SLOT_SYMBOLS.indexOf(id));
function drawStrip(g,hud,r,pos,cellH,dir=1){const L=SLOT_SYMBOLS.length,mid=Math.floor(pos),n=Math.ceil(r.h/cellH/2)+2;
 g.save();hud.kChamfer(g,r.x+2,r.y+2,r.w-4,r.h-4,11);g.clip();
 for(let k=mid-n;k<=mid+n;k++){const y=r.y+r.h/2+dir*(pos-k)*cellH-cellH/2;if(y+cellH<r.y||y>r.y+r.h)continue;
 const id=symbolAt(k),isWin=Math.abs(k-pos)<.5;
  symbolArt(g,hud,id,r.x+3,y,r.w-6,cellH-2,0,isWin?1:.78)}
 g.strokeStyle='rgba(127,232,255,.28)';g.lineWidth=1;for(let j=1;j<3;j++){const y=r.y+j*cellH;g.beginPath();g.moveTo(r.x+5,y);g.lineTo(r.x+r.w-5,y);g.stroke()}
 g.restore();
const sy=r.y+r.h/2-cellH/2;g.save();g.strokeStyle='rgba(127,232,255,.8)';g.lineWidth=1.4;g.shadowColor='#7fe8ff';g.shadowBlur=10;hud.kChamfer(g,r.x+3,sy,r.w-6,cellH-2,10);g.stroke();g.restore()}

export function drawSlots(g,hud,u){
 const s=u.slot||(u.slot={phase:'idle'}),now=performance.now();
 glass(g,hud,PANEL,'#7fe8ff',.96);
 g.save();hud.lab(g,'SLOTMASCHINE  //  '+SLOT_COST+' COINS PRO SPIN',PANEL.x+20,PANEL.y+22,10,'#7fe8ff','left',2,null,'700');
 drawDemoNotice(g,hud,PANEL.x+PANEL.w-20-220,PANEL.y+18);   // leuchtender Demo-Hinweis, rechts neben der Überschrift
 if(s.phase==='idle')hud.txt(g,'H!T x3 TICKET  ·  ANUBIS x3 25 %  ·  KITSUNE x3 15 %  ·  ST3-G0 x3 10 %  ·  KORVUS x3 BRAND-REWARD',W/2,380,10,'#8fb4ff','center');   // Gewinnübersicht vor dem ersten Spin
 const rw=150,rh=196,gap=26,x0=W/2-(rw*3+gap*2)/2,ry=162;
 // mittlere Gewinnlinie
 let spinning=s.phase==='spin';
 if(spinning&&now-s.start>=STOPS[2]){s.phase=s.outcome&&s.outcome.bonus?'bonus':'result';spinning=false}
 const pulse=spinning?.32+.32*Math.sin(now/105):.32;
 g.save();g.strokeStyle=`rgba(127,232,255,${pulse})`;g.lineWidth=spinning?2+Math.sin(now/140)*.7:2;g.shadowColor='#7fe8ff';g.shadowBlur=spinning?18:10;g.beginPath();g.moveTo(x0-16,ry+rh/2);g.lineTo(x0+rw*3+gap*2+16,ry+rh/2);g.stroke();g.restore();
 const cellH=rh/3,L=SLOT_SYMBOLS.length;
 for(let i=0;i<3;i++){const r={x:x0+i*(rw+gap),y:ry,w:rw,h:rh},el=now-s.start,stop=STOPS[i],stopped=!spinning||el>=stop,final=s.final?s.final[i]:SLOT_SYMBOLS[i];
  const target=reelTarget(final),start=i*2;
  const pos=stopped?target:start+(target-start)*(1-Math.pow(1-Math.min(1,el/stop),4));   // stetig, monoton, endet exakt auf dem Endsymbol – kein Zurückspringen
  reelFrame(g,hud,r,final,stopped?1:.85);drawStrip(g,hud,r,pos,cellH,i===1?1:-1);
  const hit=Math.max(0,1-(el-stop)/280);if(hit>0){g.save();g.globalAlpha=hit*.9;g.strokeStyle=SYM[final].col;g.lineWidth=2.5;g.shadowColor=SYM[final].col;g.shadowBlur=24;hud.kChamfer(g,r.x,r.y,r.w,r.h,12);g.stroke();g.restore()}}
 // Jackpot-Strahlen
 if(s.phase==='result'&&s.outcome&&s.outcome.kind==='ticket'){g.save();g.globalCompositeOperation='lighter';const q=g.createRadialGradient(W/2,ry+rh/2,10,W/2,ry+rh/2,320);q.addColorStop(0,'rgba(127,232,255,.55)');q.addColorStop(.5,'rgba(185,139,255,.25)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(W/2-320,ry-160,640,500);g.restore()}
 if(s.phase==='result'&&s.outcome&&(s.outcome.kind==='ticket'||/^(code\d+|brand)$/.test(s.outcome.kind))){
  if(!s.fx){const big=s.outcome.kind==='ticket',pal=big?['#ffe27a','#7fe8ff','#b98bff','#ff7fc8','#7dffd0','#ffffff']:[SYM[s.outcome.reels[0]].col,'#ffffff','#ffe27a'],N=big?16:3,bursts=[];
   for(let k=0;k<N;k++)bursts.push({d:k*(big?230:260)+Math.random()*120,x:W/2+(Math.random()-.5)*(big?620:300),y:150+Math.random()*(big?150:90),col:pal[k%pal.length],n:big?46:24,sp:big?2.3+Math.random()*.9:1.6+Math.random()*.5,seed:Math.random()*6.28});
   s.fx={t0:now,bursts}}
  const fxT=now-s.fx.t0;g.save();g.globalCompositeOperation='lighter';
  for(const b of s.fx.bursts){const t=fxT-b.d;if(t<0||t>1500)continue;const life=t/1500,fade=Math.pow(1-life,1.4);
   for(let i=0;i<b.n;i++){const an=b.seed+i*6.2832/b.n,v=b.sp*(.65+.35*((i*7)%5)/4),dist=v*Math.sqrt(t)*15,px=b.x+Math.cos(an)*dist,py=b.y+Math.sin(an)*dist+t*t*.00013;
    g.globalAlpha=fade;g.fillStyle=b.col;g.shadowColor=b.col;g.shadowBlur=8;g.beginPath();g.arc(px,py,1.2+2*(1-life),0,6.2832);g.fill()}
   if(t<160){g.globalAlpha=(1-t/160)*.7;g.fillStyle='#fff';g.beginPath();g.arc(b.x,b.y,16*(1-t/160)+4,0,6.2832);g.fill()}}
  g.restore()}
 if(s.phase==='result'&&s.outcome){const o=s.outcome,K=RES[o.kind]||RES.miss,col=K.col;
  hud.txt(g,K.t,W/2,382,22,col,'center',col);
  if(o.prize){const p=o.prize,parts=[];if(p.tickets)parts.push(p.tickets+' TICKET'+(p.tickets>1?'S':'')+' (SPECIAL EVENTS & VERLOSUNGEN)');if(p.percent)parts.push(p.percent+' % KAWAII-RABATT');if(p.brand)parts.push(p.label);if(p.packs)parts.push(p.packs+' BOOSTER');if(p.coins)parts.push(p.coins+' COINS');if(o.kind==='miss')parts.push('DIESMAL NICHTS – NÄCHSTES MAL!');hud.txt(g,parts.join('   ·   '),W/2,408,13,'#ffffff','center')}
 }
 if(s.phase==='idle'||s.phase==='result'){const r=slotSpinRect(),on=LOOT.coins>=SLOT_COST;g.save();g.globalAlpha=on?1:.45;hud.kBtn(g,r.x,r.y,r.w,r.h,on?'SPIN  ·  '+SLOT_COST+' COINS':'ZU WENIG COINS',{col:on?'#7fe8ff':'#78909a',on:true,t:u.t,size:17});g.restore()}
 if(s.phase==='bonus'){ // KORVUS-Bonusspiel: drei Glaskarten zum Wählen
  g.save();g.fillStyle='rgba(3,6,18,.72)';g.fillRect(PANEL.x,PANEL.y,PANEL.w,PANEL.h);g.restore();
  hud.fam(F_TECH,()=>hud.fancy(g,'KORVUS BONUS',W/2,158,30,['#ffffff','#ff7ae6'],'center','#ff4fd8',u.t,true));
  hud.txt(g,'WÄHLE EINE KARTE',W/2,180,11,'#d9c8ff','center');
  SLOT_BONUS.forEach((p,i)=>{const r=slotBonusRect(i),on=s.bonusSel===i;
   g.save();g.translate(r.x+r.w/2,r.y+r.h/2);const sc=on?1.05+.012*Math.sin(u.t*.14):.98;g.scale(sc,sc);g.translate(-(r.x+r.w/2),-(r.y+r.h/2));
   glass(g,hud,r,on?'#ff7ae6':'#b98bff',on?1:.72);
   const q=g.createRadialGradient(r.x+r.w/2,r.y+70,4,r.x+r.w/2,r.y+70,64);q.addColorStop(0,'rgba(255,122,230,.45)');q.addColorStop(1,'rgba(255,122,230,0)');g.fillStyle=q;g.fillRect(r.x,r.y,r.w,150);
   hud.txt(g,[' BOOSTER','COINS','RABATT'][i],r.x+r.w/2,r.y+58,32,['#ff7ae6','#ffd23f','#b98bff'][i],'center',on?'#ff7ae6':null);
   hud.txt(g,p.label,r.x+r.w/2,r.y+122,17,'#ffffff','center');
   hud.txt(g,p.percent?'CODE  KAWAII'+p.percent:'SOFORT GUTGESCHRIEBEN',r.x+r.w/2,r.y+158,10,'#a9faff','center');
   hud.txt(g,'KLICK / ENTER',r.x+r.w/2,r.y+186,9,'#9bbcc2','center');g.restore()});
 }
 const last=LOOT.codes[LOOT.codes.length-1];if(last)hud.txt(g,(last.kind==='brand'?'BRAND-REWARD  '+last.label:'RABATTMARKE  '+last.percent+' %')+'  ·  '+last.code,W/2,474,10,'#ffb3ec','center','#ff4fd8');
 const b=slotBackRect();hud.kBtn(g,b.x,b.y,b.w,b.h,'ZURÜCK',{col:'#b98bff',t:u.t});
 if(s.phase==='spin')hud.txt(g,'WALZEN LAUFEN …',W/2,H-12,12,'#d6c8ff','center');
 g.restore()}
