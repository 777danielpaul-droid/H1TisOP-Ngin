import{AIR,BARRIER,BOUNCE,COMBO_SCALE,EFFECT,METER,PHYS,STAMINA}from'./config.js';
import{meleeHit}from'./melee.js';

import{hitSounds}from'./sfx.js';

// Trefferauflösung pro Frame: Normals/Specials, Projektile, Projektil-Clash.
export function resolveCombat(game){
 const{p1,p2}=game;
 for(const[a,b]of(game.story?game.story.pairs():[[p1,p2],[p2,p1]])){
  if(game.phase!=='fight'||b.state==='ko'||b.dead>0||a.dead>0)continue;
  const ah=a.activeHitbox();
  if(ah&&ah.rect.overlaps(b.hurtbox())&&!b.invulnerable())hit(game,a,b,ah.move,ah.rect,false);
  // H!T 10er-Combo-Finisher Phase 2: gewaltiger Himmelsblitz direkt auf die aktuelle Gegnerposition (unblockbar, extrem hoher Schaden)
  // KORVUS-Finisher „Rabensturz“: der Schwarm stürzt auf die aktuelle Gegnerposition (unblockbar) – harter Boden-Prall, KEIN Launcher
  if(a.state==='attack'&&a.move&&a.move.skyBolt&&a.move.skyBolt.swarm&&a.mf===a.move.skyBolt.strikeAt&&!a._skyBolt&&b.state!=='ko'&&!(b.dead>0)){
   const sb=a.move.skyBolt;
   a._skyBolt={x:b.x,y:b.y,floor:b.floor,t:0};a._skyWarn=null;
   game.flash=Math.max(game.flash,16);game.flashColor='#ecdcff';game.shake=Math.max(game.shake,22);game.aberr=1;
   game.slow=game.slowMax=34;game.camera.kick(.07);
   game.fx.slam(b.x,b.floor,'#b57cff');game.fx.explode(b.x,b.y-60,'#d9b8ff',1.1);
   game.sfx('ground_slam',{vol:1});game.sfx('heavy_hit_impact',{vol:1});game.sfx('fw_finale',{vol:.8});
   b.noGrav=false;
   hit(game,a,b,{dmg:sb.dmg,minScale:1,unblockable:true,hard:true,cfin:true,hs:44,bs:22,pb:8,pbb:8,hstop:18,shake:20,lv:'mid'},b.hurtbox(),true)}   // hard = Prall nach unten (Knockdown)
  // H!T 10er-Combo-Finisher Phase 2 (siehe oben)
  if(a.state==='attack'&&a.move&&a.move.skyBolt&&!a.move.skyBolt.swarm&&a.mf===a.move.skyBolt.strikeAt&&!a._skyBolt&&b.state!=='ko'&&!(b.dead>0)){
   const sb=a.move.skyBolt;
   a._skyBolt={x:b.x,y:b.y,floor:b.floor,t:0};a._skyWarn=null;
   game.flash=Math.max(game.flash,18);game.flashColor='#e4f8ff';game.shake=Math.max(game.shake,24);game.aberr=1;
   game.slow=game.slowMax=36;game.camera.kick(.08);
   game.fx.slam(b.x,b.floor,'#8a4dff');game.fx.explode(b.x,b.y-60,'#5ce6ff',1.2);
   game.sfx('ground_slam',{vol:1});game.sfx('heavy_hit_impact',{vol:1});game.sfx('fw_finale',{vol:.9});
   const skyMv={dmg:sb.dmg,minScale:1,unblockable:true,hard:false,cfin:true,hs:44,bs:22,pb:8,pbb:8,hstop:18,shake:22,lv:'mid',launch:{vx:0,vy:-21},explode:true};
   hit(game,a,b,skyMv,b.hurtbox(),true);
   if(a.stamOn){a.exh=false;a.stDelay=0;a.st=Math.min(a.stMax,a.st+a.stMax*.55)}   // Blitz-Aufladung frischt H!Ts Ausdauer für den direkten Luft-Follow-up auf
   if(!game.melee&&b.hp>0&&b.state!=='ko'){
    // Blitz schleudert den Gegner vom Boden erneut hoch – immer in Richtung H!T, damit man ihn mit gutem Timing aus der Luft weiterkombinieren kann
    const dx=a.x-b.x,toHit=Math.abs(dx)<8?-a.facing:Math.sign(dx);
    const pull=Math.min(18,Math.max(1.2,Math.max(0,Math.abs(dx)-130)/28));
    b.state='airhit';b.sf=0;b.pop=false;b.hard=false;b.launched=true;b.slam=false;b.finDone=true;b._shock=180;
    b.juggle=1;b.stun=9999;b.relaunch=0;b.slams=0;
    b.vx=toHit*pull;b.vy=b.y<b.floor-110?-16:-21.5;b.y=Math.min(b.y,b.floor-2)}}}
 for(const pr of game.projectiles){
  if(pr.dead||game.phase!=='fight')continue;const a=pr.owner,b=game.story?(a===p1?game.story.nearest(pr):p1):(a===p1?p2:p1);
  if(b&&b.state!=='ko'&&!(b.dead>0)&&pr.rect().overlaps(b.hurtbox())&&(!b.invulnerable()||(pr.def.hitsDown&&(b.state==='knockdown'||b.state==='wakeup')))){pr.dead=true;hit(game,a,b,pr.asMove(),pr.rect(),true)}}
 const ps=game.projectiles;
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
  if(ps[i].owner!==ps[j].owner&&!ps[i].dead&&!ps[j].dead&&ps[i].rect().overlaps(ps[j].rect())){
   ps[i].dead=true;ps[j].dead=true;game.fx.hit((ps[i].x+ps[j].x)/2,ps[i].y,2,'#ffffff',1)}}}
export const bounceOf=(mv,isProj)=>mv.bounce||(isProj?BOUNCE.proj:mv.multi?BOUNCE.multi:mv.dmg<BOUNCE.mid?BOUNCE.L:mv.dmg<BOUNCE.heavy?BOUNCE.M:BOUNCE.H);
export function hit(game,a,b,mv,rect,isProj){
 const hurt=b.hurtbox();
 const sx=(Math.max(rect.x,hurt.x)+Math.min(rect.x+rect.w,hurt.x+hurt.w))/2,sy=(Math.max(rect.y,hurt.y)+Math.min(rect.y+rect.h,hurt.y+hurt.h))/2;
 const col=a.char.glow||'#fff';
 const A=game.arena,pinned=(b.grounded||b.pop)&&A.sideAt(b.x)!==null; // Gegner steht an der Barriere (vor dem Treffer geprüft)
 if(!isProj){if(mv.multi)a.hitCd=mv.multi;else a.hitDone=true}
 a.contact=true;
 const def=b.char.def||1,mtr=a.char.meter||1;
 const power=mv.hstop>=11?3:mv.hstop>=8?2:1;
 if(game.melee)return meleeHit(game,a,b,mv,sx,sy,col,power,isProj);   // Melee: Prozent + Rückstoß statt HP
 // ---- Luftkampf: Angreifer hängt nach Kontakt kurz in der Luft (flüssige Luft-Ketten, kein Absinken) ----
 if(mv.air&&!mv.dive&&!mv.super&&!a.grounded&&a.state==='attack'){a.vy=Math.min(a.vy,AIR.hover.vy);a.hoverF=AIR.hover.frames}
 // ---- Rüstung: steckt den Treffer ein (60 % Schaden), kein Hitstun, Move läuft weiter ----
 if(b.state==='attack'&&b.move&&b.move.armor&&b.mf>=b.move.armor[0]&&b.mf<=b.move.armor[1]){
  const ad=Math.max(1,Math.round(mv.dmg*a.dmgMul()*def*.6*COMBO_SCALE[Math.min(b.comboHits,COMBO_SCALE.length-1)]));
  b.hp-=ad;if(a.sc){a.sc.hits++;a.sc.dmg+=ad}if(b.sc){b.sc.taken++;b.sc.roundTaken++}b.armorFlash=8;if(!mv.cfin)a.meter=Math.min(METER.max,a.meter+ad*.28*mtr);b.meter=Math.min(METER.max,b.meter+ad*.2);
  game.hitstop=Math.max(game.hitstop,Math.min(mv.hstop,6));game.shake=Math.max(game.shake,3);game.fx.block(sx,sy,'#ffd23f');game.fx.hit(sx,sy,1,'#ffd23f',a.facing);game.sfx('heavy_hit_impact',{vol:.6});
  if(b.hp<=0){b.hp=0;game.knockout(b,a)}return}
 // ---- Block ----
 if(b.isBlocking(mv)){
  const chip=Math.round(mv.dmg*a.dmgMul()*def*.1*(b.stamOn&&b.exh?STAMINA.exhaust.chip:1));b.hp=Math.max(1,b.hp-chip);if(b.sc)b.sc.blocks++;
  if(b.stamOn)b.spendSt(STAMINA.block.base+mv.dmg*a.dmgMul()*STAMINA.block.perDmg);   // Blocken kostet Ausdauer (leer + erschöpft: mehr Block-Schaden)
  b.blockCrouch=b.grounded&&b.input.dy>0;b.move=null;b.state='block';b.sf=0;b.stun=mv.bs;b.vx=a.facing*mv.pbb;
  if(pinned)a.vx=-a.facing*mv.pbb;
  if(pinned)A.hitWall(game,b,mv.dmg*a.dmgMul()*BARRIER.hitMul*BARRIER.blockMul,{launch:false});
  game.hitstop=Math.max(game.hitstop,Math.min(mv.hstop,6));
  a.meter=Math.min(METER.max,a.meter+mv.dmg*.05*mtr);b.meter=Math.min(METER.max,b.meter+mv.dmg*.04);
  game.fx.block(sx,sy,col);game.sfx('block_guard');if(mv.explode){game.fx.explode(sx,sy,col,.6);game.sfx('fw_finale',{vol:.45})}game.camera.kick(.004);game.kickX+=a.facing*2;return}
 // ---- Treffer: Schadensskalierung pro Combo-Treffer (nach H!Ts Himmelsblitz hält elektrischer Schock den Luft-Follow-up kraftvoll) ----
 const scale=Math.max(COMBO_SCALE[Math.min(b.comboHits,COMBO_SCALE.length-1)],mv.minScale||0,b._shock>0?.95:0);
 const rv=b.state==='rest'?STAMINA.rest.vuln:1;   // Verschnaufender wird mit Extra-Schaden erwischt (und unterbrochen)
 const dmg=Math.max(1,Math.round(mv.dmg*a.dmgMul()*scale*def*rv));
 if(rv>1)game.pop(b.x,b.y-170,'ERWISCHT!','#ffd166',1.15,{text:true,dx:0});
 b.hp-=dmg;b.comboHits++;b.comboDmg+=dmg;b.comboFlash=10;
 if(a.sc){a.sc.hits++;a.sc.dmg+=dmg;if(b.comboHits>a.sc.maxCombo)a.sc.maxCombo=b.comboHits}if(b.sc){b.sc.taken++;b.sc.roundTaken++}   // Punkte-Statistik (core/score.js)
 const air=!b.grounded;if(air)b.airHits++;b.comboShow={hits:b.comboHits,dmg:b.comboDmg,t:100,air:b.airHits};
 if(!mv.cfin)a.meter=Math.min(METER.max,a.meter+dmg*.28*mtr);b.meter=Math.min(METER.max,b.meter+dmg*.14);
 b.move=null;b.noGrav=false;
 const lastMulti=!mv.multi||a.mf>=mv.su+mv.ac-mv.multi;
 let launch=mv.launch&&lastMulti?mv.launch:null;
 let slam=mv.slam&&lastMulti?mv.slam:null;
 if(slam&&b.slams>=AIR.slamMax)slam=null;   // Boden-Prall nur 1× pro Combo (kein Spike-Loop auf den Rückprall)
 if(launch&&mv.relaunch&&air&&b.relaunch>=AIR.relaunchMax)launch=null;   // Sky-Launcher nur 1× pro Combo, danach normaler Treffer
 if(launch||air||mv.hard||slam){
  b.juggle=air?b.juggle+1:1;
  if(launch&&mv.relaunch&&air){b.relaunch++;b.juggle=Math.max(1,b.juggle-AIR.relaunchJuggle)}   // zweite Combo-Stufe: Juggle-Punkte zurück
  let vy=launch?launch.vy*(air?.8:1):-9,vx=launch?launch.vx*1.35:3;
  if(!launch&&!mv.hard&&b.pop){const bn=bounceOf(mv,isProj);vy=bn.vy*Math.max(.2,1-(b.floor-b.y)/BOUNCE.cap);vx=bn.vx}   // Treffer im Pop-up: sanfter Nachschub, kein Hochschaukeln
  if(!launch&&!mv.hard&&!b.pop&&air){const J=AIR.juggle,h=b.floor-b.y;   // Juggle: jeder weitere Treffer hebt weniger, ab großer Höhe kaum noch -> kein Verschwinden nach oben
   vy*=Math.max(J.minF,1-J.decay*(b.juggle-1));if(h>J.cap)vy*=Math.max(0,1-(h-J.cap)/110)}
  if(slam){vy=slam.vy;vx=slam.vx;b.slam=true;b.slams++;b.pop=false}   // Meteor-Spike: senkrecht nach unten, Boden-Prall (fighter.land)
  if(b.juggle>PHYS.juggleMax)vy=Math.max(vy,2); // Juggle-Limit: danach fällt der Gegner
  if(slam)vy=slam.vy;
  if(launch||mv.hard||slam)b.launched=true;           // Launcher/harter Treffer: keine Luft-Erholung mehr -> Knockdown bei der Landung
  b.state='airhit';b.stun=b.launched?9999:Math.max(mv.hs,34); // großzügiger Luft-Hitstun für Mehrfach-Combos
  if(mv.hard){b.state='tumble';vy=11;vx=6;b.hard=true}
  if(launch||mv.hard||slam)b.pop=false;
  b.sf=0;b.vx=a.facing*vx;b.vy=vy;b.y=Math.min(b.y,b.floor-1)}
 else{ // Normaler Bodentreffer: Feder-Effekt -> Gegner hüpft in die Luft (Pop-up), Combo geht in der Luft weiter
  const bn=bounceOf(mv,isProj);
  b.juggle=1;b.pop=true;b.state='airhit';b.sf=0;b.stun=Math.max(mv.hs,34);b.vx=a.facing*bn.vx*1.8;b.vy=bn.vy;b.y=Math.min(b.y,b.floor-1);
  game.fx.ps.ring(b.x,b.floor-8,col,48+bn.vy*-3)}
 if(pinned&&b.hp>0){const heavy=launch||mv.hard?BARRIER.heavyMul:1;A.hitWall(game,b,mv.dmg*a.dmgMul()*BARRIER.hitMul*heavy)}     // Wand nimmt Schaden; bricht sie, fliegt b hindurch
 if(launch&&!air&&!game.melee){game.fx.launch(b.x,b.floor,col);if(!mv.explode)game.sfx('heavy_hit_whoosh',{vol:.9,rate:.9})}                       // Launcher-Start: Druckwelle + Lichtsäule
 if(launch&&air&&mv.relaunch){game.fx.launch(b.x,b.y,col);game.sfx('heavy_hit_whoosh',{vol:.8,rate:1.1})}   // Sky-Launcher
 if(slam){game.camera.kick(.05);game.kickY+=6}
 if(mv.explode){game.fx.explode(sx,sy,col,1);game.flash=Math.max(game.flash,7);game.flashColor='#cfeaff';game.shake=Math.max(game.shake,16);game.camera.kick(.07);game.sfx('fw_finale',{vol:.95})}   // Energiekugel: Explosion beim Treffer
 game.hitstop=Math.max(game.hitstop,mv.hstop);game.shake=Math.max(game.shake,b.comboHits>=2?EFFECT.comboShake:mv.shake||power*1.5);
 game.fx.hit(sx,sy,power,col,a.facing);game.hitFeel(sx,sy,a.facing,power,dmg,col,{launch:!!launch,hard:!!mv.hard,hits:b.comboHits});
 if(!mv.explode)game.sfxList(hitSounds(mv,{launch:!!launch,proj:isProj}));   // Explosions-Projektile (Anubis-Hyper): nur der Feuerwerks-Böller (fw_finale), keine Standard-Treffer-Sounds
 if(b.comboHits>=2){game.fx.combo(sx,sy,b.comboHits,col,a.facing);}
 if(b.hp<=0){b.hp=0;game.knockout(b,a)}}
