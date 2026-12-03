import{EFFECT,GFX,GROUND,H,STAMINA,W,WORLD}from'../core/config.js';
import{sparkDraw,sparkIdx}from'../core/particles.js';
import{LOOT}from'../core/loot.js';
import{LV}from'../core/story.js';
import{JUMP_RISE}from'../core/camera.js';


import{Backdrop,STD_BG,demoBounds}from'./backdrop.js';
import{PostFX}from'./fx.js';
import{GLPost}from'./gl.js';
import{NeonFog}from'./fog.js';
import{Hud}from'./hud.js';
import{drawLoot,shopSelRect,startSelRect,boosterRect,coinsRect,boosterArt}from'./lootui.js';
import{HoverFx,drawEndBtns}from'./hover.js';
import{drawMeleeHud,meleeHalo,meleeStage}from'./meleehud.js';
import{drawFighter,drawTrail}from'./rig.js';
import{SelectScreen}from'./select.js';
import{Stage,THEMES}from'./stage.js';
import{Rain}from'./rain.js';
import{Mist}from'./mist.js';
import{weatherAmt,weatherMode,weatherPick}from'../core/weather.js';
import{drawBossCine}from'./bosscine.js';
import{drawStoryHud,storyMobBars,storyWorld}from'./storyhud.js';
// Story-Hintergrund: ein Bild über die ganze Levellänge (Kamera-Bereich von LV.x0 bis LV.x1 + Finale-Gebäude), bewegt sich mit px der Kamera (< 1 = Fernparallaxe, damit das Bild nicht übermäßig vergrößert werden muss)
const STORY_ZOOM=.88,STORY_FINALE_VIEW=460,STORY_BG_PX=.3;
const storyBgAnchor=()=>{const hw=W/2/STORY_ZOOM;return{wy:GROUND,dy:40,px:STORY_BG_PX,zb:STORY_ZOOM,cy0:H-H/2/STORY_ZOOM,rise:JUMP_RISE+20,range:{min:Math.max(LV.x0,WORLD.x0)+hw,max:Math.min(LV.x1+STORY_FINALE_VIEW,WORLD.x1)-hw}}};
const DEMO_PAD=60;   // Titel-Demo: Abstand der Kämpfer zum Bildrand (px), damit sie am Rand nicht halb aus dem Bild ragen
// Render-Pipeline:  [Screen-Shake] → [Kamera-Transform: Stage, Fighter, Projektile, Partikel, Debug-Boxen] → restore → [HUD unskaliert]
export class Renderer{
 constructor(canvas){this.cv=canvas;this.g=canvas.getContext('2d');this.applyGfx();this.stages=THEMES.map(t=>new Stage(W,H,GROUND,WORLD,t));this.stage=this.stages[0];this.hud=new Hud(W,H);this.sel=new SelectScreen(this.hud);this.bd=new Backdrop();this.hov=new HoverFx();this.endBtns=null;this.endHot=-1;this.post=new PostFX();this.selT=0;this.lootUi={open:false,mode:'main',rewards:null,t:0};this.rain=new Rain();this.mist=new Mist();this.wxMode='all';this.wx=weatherPick('all');this.wxLatch=false;this.wxAmt={leaves:1,rain:1,fog:2};this.scale=canvas.width/W}
 // Qualität anwenden. Niedrig: shadowBlur (Leuchten) am Canvas aus, Nachbearbeitung aus, alles direkt auf den sichtbaren Canvas.
 // Mittel/Hoch: Szene (gs) wird in ein Offscreen-Canvas gezeichnet und per WebGL (gl.js) veredelt; HUD/UI (g) liegt als transparenter Canvas darüber.
 // Ohne WebGL (oder bei Kontextverlust) bleibt es beim 2D-Pfad (fx.js): gs und g sind dann derselbe Canvas.
 applyGfx(){const want=GFX.bloom>0||GFX.aberr||GFX.grain;
  if(want&&!this.glTried){this.glTried=true;try{const p=new GLPost(),host=this.cv.parentNode;
    if(p.ok&&host&&host.insertBefore){host.insertBefore(p.cv,this.cv);p.cv.style.pointerEvents='none';this.glp=p;this.scv=document.createElement('canvas');this.sg=this.scv.getContext('2d',{alpha:false})}}catch(e){this.glp=null}}
  this.useGL=!!(want&&this.glp&&this.glp.ok&&this.sg);
  if(this.useGL){this.gs=this.sg;this.scv.width=this.cv.width;this.scv.height=this.cv.height}else this.gs=this.g;
  if(this.glp&&this.glp.cv&&this.glp.cv.style)this.glp.cv.style.display=this.useGL?'':'none';
  for(const c of[this.g,this.sg]){if(!c)continue;if(GFX.shadow)delete c.shadowBlur;else Object.defineProperty(c,'shadowBlur',{configurable:true,get(){return 0},set(){}})}}
 resize(w,h){this.cv.width=w;this.cv.height=h;if(this.scv){this.scv.width=w;this.scv.height=h}this.scale=w/W}
 uiClear(){const u=this.g;u.setTransform(1,0,0,1,0,0);u.clearRect(0,0,this.cv.width,this.cv.height);u.setTransform(this.scale,0,0,this.scale,0,0)}
 // GPU-Durchgang auf die fertige Szene; bei Fehler: Szene unverändert übernehmen und ab dem nächsten Bild den 2D-Pfad nutzen
 glFinish(P){try{this.glp.render(this.scv,P)}catch(e){this.glp.ok=false;const u=this.g;u.save();u.setTransform(1,0,0,1,0,0);u.drawImage(this.scv,0,0);u.restore()}}
 sceneParams(game){const hp=Math.min(...(game.story?[game.p1]:game.fighters).map(f=>f.hp/f.maxHp)),low=game.phase==='fight'?Math.max(0,Math.min(1,(.28-hp)/.28)):0,ab=GFX.aberr?(game.aberr||0):0,t=game.frame,k=.38+low*.25+(low>0?Math.sin(t*.2)*.04*low:0);
  return{bloom:(.5+(game.aberr||0)*.25)*GFX.bloom,ab:ab>=.05?ab*.0065:0,vc:low>0?[(90+120*low)/255,0,20/255]:[0,0,8/255],va:low>0?Math.min(.85,k+.2):k+.2,grain:GFX.grain?.05:0,t}}
 // Startmenü (Charakterwahl): Stage 1 als Hintergrund, Kamera neutral
 drawSelect(game){const g=this.gs,s=this.scale,A=game.arcade;if(this.useGL)this.uiClear();{const n=performance.now(),d=this._selLast?Math.min(3,(n-this._selLast)/16.667):1;this._selLast=n;this.selT+=d}g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,W,H);
  const st=this.stages[0],T=this.selT/60;this.bd.draw(g,W,H,'select',{dimAdd:0,key:'bunny',cam:game.camera});   // nur das eigene Hintergrundbild, keine gezeichnete Kulisse
  this.post.beams(g,W,H,T,'#7a5cff');this.post.dust(g,W,H,T,'#c9b8ff',60,.8);st.overlay(g,.3);this.hud.captureBackdrop(g);this.sel.draw(g,A,this.selT,W,H);
  if(this.useGL)this.glFinish({bloom:.5*GFX.bloom,ab:0,vc:[0,0,.03],va:0,grain:GFX.grain?.06:0,t:this.selT});else{this.post.bloom(g,this.cv,.5);this.post.grain(g,this.cv,.06)}
  const u=this.g;u.setTransform(s,0,0,s,0,0);if(!this.sel.launching){const h=this.hud,t=this.selT,pk=LOOT.packs>0,bb=boosterRect(),cb=coinsRect();   // Booster + Coins oben rechts (Anzahl der gesammelten)
   // Obere Leiste rechts = exaktes Spiegelbild der Modus-Leiste links (modePill in select.js): Schräge gespiegelt (flip), Farbwechsel cyan/violett spiegelbildlich, gleiche Schriftgröße
   //   links:  ARCADE(cyan) · STORY(violett) · 2 SPIELER(cyan) · MELEE(violett)   rechts: STARTSEITE(violett) · SHOP/KI-KAMPF(cyan) · BOOSTER(violett) · COINS(cyan)
   h.kBtn(u,bb.x,bb.y,bb.w,bb.h,'',{col:'#b98bff',on:pk,dim:!pk,t,size:12,flip:true,blur:true});
   boosterArt(u,h,bb.x+22,bb.y+13,14,18,'#b98bff',1,0,null,pk?1:.55);
   h.txt(u,'× '+LOOT.packs,bb.x+49,bb.y+18,12,pk?'#f8fdff':'#c9d4e0','center','#b98bff');
   h.kBtn(u,cb.x,cb.y,cb.w,cb.h,'COINS '+LOOT.coins,{col:'#7fe8ff',t,size:12,flip:true,blur:true});
   {const r=startSelRect();h.kBtn(u,r.x,r.y,r.w,r.h,'START',{col:'#b98bff',t,size:12,flip:true,blur:true})}   // 4. Knopf rechts: zurück zur Startseite (Demokampf)
   if(!A.pvp){const sb=shopSelRect();h.kBtn(u,sb.x,sb.y,sb.w,sb.h,'SHOP',{col:'#7fe8ff',t,size:12,flip:true,blur:true});   // Shop-Knopf neben dem Booster-Zähler
    this.sel.tagPlate(u,'B – BOOSTER ÖFFNEN  ·  P – SHOP',cb.x+cb.w-6,cb.y+cb.h+16,10,'right','#6fdeeb',6,0);h.txt(u,'B – BOOSTER ÖFFNEN  ·  P – SHOP',cb.x+cb.w-6,cb.y+cb.h+16,10,'#a9b4f0','right')}
   else if(A.mode==='versus'||A.mode==='aivsai'){const sb=shopSelRect(),ai=A.mode==='aivsai';h.kBtn(u,sb.x,sb.y,sb.w,sb.h,ai?'2 SPIELER':'KI-KAMPF',{col:'#7fe8ff',on:ai,t,size:12,flip:true,blur:true});
    this.sel.tagPlate(u,ai?'B – 2 SPIELER':'B – KI-KAMPF',cb.x+cb.w-6,cb.y+cb.h+16,10,'right','#6fdeeb',6,0);h.txt(u,ai?'B – 2 SPIELER':'B – KI-KAMPF',cb.x+cb.w-6,cb.y+cb.h+16,10,'#a9b4f0','right')}}
  drawLoot(u,this.hud,this.lootUi);this.hov.draw(u,this.hud)}
 draw(game){if(this.useGL&&!this.glp.ok)this.applyGfx();if(game.arcade&&game.arcade.state==='select')return this.drawSelect(game);
  const g=this.gs,ui=this.g,s=this.scale,t=game.frame/60,cam=game.camera;this.stage=this.stages[(game.stageIndex||0)%this.stages.length];this.stage.camX=cam.x;for(const st of this.stages)if(st!==this.stage&&st!==this.stages[0]){st.cache=null;st.cacheT=null;st.cacheS=null;st.cacheNF=null;st.cacheNT=null;st.cacheNS=null} // Speicher sparen: nur aktuelles Level + Menü-Hintergrund halten
  if(this.useGL)this.uiClear();g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,W,H);
  g.save();                                              // --- Screen-Space: Shake ---
  g.translate((game.kickX||0)+(game.shake>0?(Math.random()-.5)*game.shake*1.6:0),(game.kickY||0)+(game.shake>0?(Math.random()-.5)*game.shake*1.6:0));
  const bk=(game.story&&game.story.cfg&&game.story.cfg.bg)||STD_BG[(game.stageIndex||0)%STD_BG.length],cbg=this.bd.has('fight',bk);
  if(cbg){if(game.melee){cam.follow=false;cam.limitX=0;this.bd.draw(g,W,H,'fight',{cam,key:bk,lock:cam.bgLock?cam.bgLock():null})}
   else{const ext=this.bd.panExtent('fight',bk,W,H);cam.follow=ext>8;cam.limitX=ext;this.bd.draw(g,W,H,'fight',{cam,key:bk,anchor:game.story?storyBgAnchor():{wy:GROUND,dy:40,px:1}})}}   // Kampf = exakt die Demo-Kamera: maßstabsfester Boden-Anker, Schwenk im Bildbereich
  else{cam.follow=false;cam.limitX=0}
  g.save();cam.apply(g);                                 // --- Welt: alles unter derselben Kamera-Matrix ---
  if(game.melee&&!cbg)this.stage.draw(g,t,false,false);game.particles.drawFw(g);   // Melee unverändert; alle anderen Modi zeigen nur das Hintergrundbild
  const ML=!!game.melee,ST=!!game.story;if(ST){storyWorld(g,game,t)}else if(ML){meleeStage(g,this.stage.theme,t,cbg);for(const f of game.fighters)meleeHalo(g,f,t)}   // keine Häuser/Kulissen außerhalb vom Melee
  if(game.finA>.01){g.save();g.setTransform(s,0,0,s,0,0);g.globalAlpha=Math.min(1,game.finA);g.fillStyle='#000';g.fillRect(0,0,W,H);g.restore()}   // Combo-Finisher: Hintergrund komplett schwarz (Figuren, Projektile, Effekte und HUD bleiben)
  for(const f of game.fighters)if(!ML||(f.onStage&&!f.under&&!(f.dead>0))){this.post.floorGlow(g,f,f.floor,t);this.post.hyperAura(g,f,f.floor,t)}
  this.celeb(g,game);
  for(const f of game.fighters)if(!(f.dead>0))drawTrail(g,f,t);
  for(const f of[...game.fighters].filter(f=>!(f.dead>0)).sort((a,b)=>drawPri(a)-drawPri(b)||a.y-b.y))drawFighter(g,f,t,ML&&f.inv>0&&game.frame%6<3?.5:1,ML&&!(f.onStage&&!f.under)?99999:f.floor);   // Melee: nach dem Respawn blinkt die Figur; Schatten nur auf der Plattform;   // Zeichenreihenfolge: Angreifer immer VOR dem Getroffenen (siehe drawPri)
  if(ST)storyMobBars(g,game);
  this.celeb(g,game,true);                                // Aura-Vordergrund: Figur steht IN der Aura
  for(const p of game.projectiles)this.projectile(g,p,p.owner);
  game.particles.draw(g,true);
  if(game.debug)this.debugBoxes(g,game);                 // Kollisionsboxen skalieren mit der Welt
  g.restore();g.restore();                               this.weather(g,game,0);   // Wetter (Blätter und/oder Regen, Optionen-Menü) auch in Kampf, Story und Melee: vor der Welt, hinter dem HUD
  // --- zurück in den Screen-Space ---
  if(game.flash>0){const a=game.flash/EFFECT.screenFlash;g.save();g.fillStyle=game.flashColor;g.globalAlpha=.45*a;g.fillRect(0,0,W,H);g.restore()}
  if(this.useGL){this.post.dust(g,W,H,t,'#cdbbff',26,.6);this.glFinish(this.sceneParams(game))}else this.post.scene(g,this.cv,game,game.frame);
  this.post.impact(ui,game);if(!this.useGL)this.post.dust(ui,W,H,t,'#cdbbff',26,.6);
  if(game.phase==='intro'&&game.pf<26){ui.save();ui.globalAlpha=1-game.pf/26;ui.fillStyle='#000';ui.fillRect(0,0,W,H);ui.restore()}   // Einblenden aus Schwarz
  this.stage.overlay(ui);if(ST)drawStoryHud(ui,this.hud,game,t,this.cv);else this.hud.draw(ui,game);if(ML)drawMeleeHud(ui,this.hud,game,t);this.hud.flash(ui,game);this.areaBanner(ui,game,t);if(ST)drawBossCine(ui,this.hud,game,t);   // HUD/UI: unskaliert und scharf
  drawEndBtns(ui,this.hud,this.endBtns,this.endHot,game.frame);drawLoot(ui,this.hud,this.lootUi);this.hov.draw(ui,this.hud);
  if(game.debug)this.debugText(ui,game)}
// Ausdauer-Anzeige unter den Kämpfern im Demokampf (die Startseite hat kein HUD): kleine Leiste, gleiche Farben und Zustände wie im HUD (gold / orange knapp / rot erschöpft / mint verschnaufen)
demoStam(g,f,t){if(!f.stamOn)return;const S=STAMINA,w=72,h=4,x=f.x-w/2,y=GROUND+20,p=Math.max(0,Math.min(1,f.st/f.stMax)),exh=f.exh,rest=f.state==='rest',low=f.st<S.low,pu=.5+.5*Math.sin(t*(exh?.55:.3)),
  c1=exh?'#ff3b57':rest?'#35e8b0':low?'#ff9a3d':'#ffc94d',c2=exh?'#ff9aa8':rest?'#d6fff0':low?'#ffd8a8':'#fff3c2';
  g.save();g.fillStyle='rgba(10, 10, 18, 0.72)';g.fillRect(x-2,y-2,w+4,h+4);
  if(p>0){const gr=g.createLinearGradient(x,0,x+w*p,0);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.globalAlpha=exh?.55+.45*pu:1;g.fillStyle=gr;g.fillRect(x,y,w*p,h);g.globalAlpha=1}
  g.strokeStyle=exh?'#ff6b82':rest?'#7dffd0':'rgba(150,200,255,.55)';g.lineWidth=.9;g.strokeRect(x-2,y-2,w+4,h+4);
  if(exh){g.fillStyle='#ffffffcc';g.fillRect(x+w*S.exhaust.until/f.stMax-.5,y,1,h)}   // weiße Marke: ab hier wieder handlungsfähig
  const txt=exh?'ERSCHÖPFT':rest?'ATMEN':'';if(txt){const c=exh?'#ff7b91':'#7dffd0';this.hud.lab(g,txt,f.x,y+17,8,c,'center',2,c,'700')}
  g.restore()}
// Demokampf im Hintergrund der Startseite: nur die beiden Fighter + Projektile + Partikel, kein Hintergrund/HUD/Häuser
drawDemo(game){const g=this.gs,s=this.scale;if(this.useGL)this.uiClear();g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,W,H);{const ext=this.bd.panExtent('title','start',W,H),c=game.camera;c.follow=ext>8;c.limitX=ext;
  if(ext>8){const A=game.arena,{l,r}=demoBounds(ext,W,DEMO_PAD);if(!A.open||A.open.l!==l||A.open.r!==r)A.setOpen(l,r)}}   // Arena = volle Bildbreite: das Bild liegt in der Welt bei x = -ext … W+ext (Kamera folgt 1:1), die Kämpfer dürfen bis kurz vor beide Bildränder; Kamera schwenkt mit ihnen bis zum Rand des (breiten) Hintergrundbildes
  if(!this.bd.draw(g,W,H,'title',{dimAdd:0,key:'start',cam:game.camera,anchor:{wy:GROUND,dy:40,px:1}})){g.fillStyle='#020312';g.fillRect(0,0,W,H)}const cam=game.camera,DY=40;g.save();g.translate(0,DY);cam.apply(g);game.particles.drawFw(g);this.celeb(g,game);for(const f of[...game.fighters].filter(f=>!(f.dead>0)).sort((a,b)=>drawPri(a)-drawPri(b)||a.y-b.y))drawFighter(g,f,game.frame/60,1,GROUND);for(const f of game.fighters)if(!(f.dead>0))this.demoStam(g,f,game.frame);this.celeb(g,game,true);for(const p of game.projectiles)this.projectile(g,p,p.owner);game.particles.draw(g,true);g.restore();this.weather(g,game,40);if(this.useGL){this.glFinish({bloom:.3*GFX.bloom,ab:0,vc:[0,0,.02],va:.1,grain:GFX.grain?.03:0,t:game.frame})}else this.post.dust(g,this.cv,game.frame/60,'#55eaff',12,.18)}
 // Wetter (Optionen-Menü): 'leaves' | 'rain' | 'fog' | 'both' | 'rainfog' | 'all' | 'random'. Bei 'random' wird zu Beginn jedes Kampfes (Runde 1, Intro) neu gewürfelt, auch beim Demokampf der Startseite.
 setWeatherAmt(k,v){if(k in this.wxAmt)this.wxAmt[k]=weatherAmt(v)}   // Regler: Blättermenge / Regenmenge / Nebeldichte (0..2, 1 = normal, 0 = Effekt unsichtbar)
 setWeather(m){this.wxMode=weatherMode(m);this.wx=weatherPick(this.wxMode);this.wxLatch=false}
 weather(g,game,oy){if(this.wxMode==='random'){const ro=game.phase==='intro'&&game.round===1;if(ro&&!this.wxLatch)this.wx=weatherPick('random');this.wxLatch=ro}
  const A=this.wxAmt;if(this.wx.fog&&A.fog>0)this.mist.draw(g,game,oy,A.fog);   // Nebel zuunterst, Blätter darüber, Regen ganz oben
  if(this.wx.leaves&&A.leaves>0){this.petals(g,game.frame,A.leaves);this.heaps(g,game,A.leaves)}if(this.wx.rain&&A.rain>0)this.rain.draw(g,game,oy,A.rain)}
 // Kirschblütenblätter im Vordergrund (Titelmenü): dezent, rein zeitgesteuert (kein Zustand). Größere = näher an der Kamera = schneller + deckender.
 petals(g,fr,amt=1){const t=fr/60,N=Math.round(28*amt);g.save();for(let i=0;i<N;i++){const h=n=>{const q=Math.sin((i+1)*n)*43758.5453;return q-Math.floor(q)},d=.4+h(12.9898)*.6,y=((t*(22+d*38)+h(78.233)*(H+60))%(H+60))-30,x=(((h(39.346)*W+Math.sin(t*(.5+h(11.135))+i)*28*d+t*8*d)%(W+40))+W+40)%(W+40)-20,r=2+d*3.6;
  g.save();g.translate(x,y);g.rotate(t*(.8+h(5.7))+i);g.scale(1,.55+.45*Math.abs(Math.sin(t*1.3+i)));g.globalAlpha=.35+d*.45;g.fillStyle=i%3?'#ff9bd0':'#ffd0e8';g.beginPath();g.ellipse(0,0,r*1.25,r*.8,0,0,7);g.fill();g.restore()}g.restore()}
 // Liegenbleibende Blütenblätter (Titelmenü): fallen in 6 Häufchen am unteren Rand und bleiben dort liegen (max. 260). Sobald ein Kämpfer eine Spezialattacke startet, wirbeln alle
 // liegenden Blätter in alle Richtungen weg und werden nach kurzer Verzögerung ausgeblendet+entfernt (danach wird nichts mehr gezeichnet); neue Häufchen sammeln sich von vorn.
 heaps(g,game,amt=1){const P=this.pt||(this.pt={a:[],acc:0,pf:null,pm:[]}),fr=game.frame,df=P.pf==null?1:Math.max(0,Math.min(4,fr-P.pf)),dt=df/60,C=[90,250,420,560,730,880],R=Math.random;P.pf=fr;
  const cm=game.camera,fy=cm?(GROUND-cm.y)*(cm.z||1)+H/2:0;P.ref=P.ref==null||fy<P.ref?fy:Math.min(fy,P.ref+6*dt);const dy=Math.max(0,fy-P.ref);   // Kamera geht hoch (Sprung) -> Boden rutscht nach unten -> Haufen bleiben unten zurück (Bezug = tiefste Bodenlage, driftet langsam nach)
  const mk=()=>{const dx=(R()-.5)*56,lx=C[Math.floor(R()*6)]+dx;return{m:'fall',x:lx,y:-20,lx,ly:H-5-R()*6-(1-Math.abs(dx)/28)*7,v:95+R()*60,t:0,ph:R()*6.28,rot:R()*6.28,sy:.55,r:2.6+R()*1.8,c:R()<.67?'#ff9bd0':'#ffd0e8',a:.85}};
  if(!P.init){P.init=1;for(let k=0;k<220;k++){const q=mk();q.m='rest';q.x=q.lx;q.y=q.ly;q.sy=.45;q.rot=q.ph;P.a.push(q)}}   // beim ersten Start liegt schon ein guter Haufen da (erste Spezialattacke wirbelt direkt Blätter auf)
  let boom=0;game.fighters.forEach((f,i)=>{const m=f.move&&f.moves&&f.moves[f.moveName],sp=m&&m.special?m:null;if(sp&&P.pm[i]!==sp)boom=f.facing<0?-1:1;P.pm[i]=sp});
  if(boom)for(const q of P.a)if(q.m==='rest'){q.m='fly';q.y+=dy;q.vx=boom*(160+R()*560)+(R()-.5)*140;q.vy=-(90+R()*430);q.vr=(R()-.5)*14;q.age=0;q.die=1.3+R()*1.7}
  P.acc+=dt*7*amt;while(P.acc>=1){P.acc--;if(P.a.length>=Math.round(260*amt))break;P.a.push(mk())}
  if(!P.a.length)return;const out=[];
  for(const q of P.a){if(q.m==='fall'){q.t+=dt;q.y+=q.v*dt;q.x=q.lx+Math.sin(q.t*.9+q.ph)*28*Math.max(0,1-(q.y+20)/(q.ly+20));q.rot+=dt*1.3;q.sy=.55+.45*Math.abs(Math.sin(q.t*1.3+q.ph));if(q.y>=q.ly){q.m='rest';q.x=q.lx;q.y=q.ly;q.sy=.45;q.rot=q.ph}}
   else if(q.m==='fly'){q.age+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=1-2.2*dt;q.vy=(q.vy+140*dt)*(1-1.6*dt);q.rot+=q.vr*dt;q.sy=.4+.6*Math.abs(Math.sin(q.age*6+q.ph));q.a=q.age>q.die?Math.max(0,.85*(1-(q.age-q.die)/.6)):.85;if(q.a<=0||q.x<-40||q.x>W+40||q.y>H+40)continue}
   out.push(q)}
  P.a=out;g.save();for(const q of out){g.save();g.translate(q.x,q.y+(q.m==='fly'?0:dy));g.rotate(q.rot);g.scale(1,q.sy);g.globalAlpha=q.a;g.fillStyle=q.c;g.beginPath();g.ellipse(0,0,q.r*1.25,q.r*.8,0,0,7);g.fill();g.restore()}g.restore()}
 // Eigener Hintergrund im Kampf: weicher dunkler Verlauf ab der Fußlinie (Weltraum), damit die Figuren nicht im Bild schweben
 floorShade(g){const w=WORLD,gr=g.createLinearGradient(0,GROUND-60,0,GROUND+90);gr.addColorStop(0,'rgba(4,2,10,0)');gr.addColorStop(.45,'rgba(4,2,10,.34)');gr.addColorStop(1,'rgba(4,2,10,.62)');g.fillStyle=gr;g.fillRect(w.x0,GROUND-60,w.x1-w.x0,w.y1-GROUND+60)}
 // Sieger-Finale: Kampfaura hinter/vor dem Gewinner, Welt-Raum. ALLE Figuren: Neon-Nebel (render/fog.js) in der Figurenfarbe + Boden-Glühen/Druckringe + Funkelsterne.
 // H!T (tiger) bekommt zusätzlich seine Blitzaura (Blitze, Kern-Blinken). Die alten Flammen-/Spritesheet-Auren gibt es nicht mehr.
 // Zwei Durchgänge: front=false hinter der Figur (dichter Nebel, Glühen), front=true davor (dünner Nebel, Blitze, vordere Ringhälfte) -> die Figur steht IN der Aura.
 celeb(g,game,front){const c=game.celeb;if(!c)return;const SK=.72;   // Streubreite der Funkelsterne bei Nicht-Blitz-Figuren (1 = so breit wie bei H!T)
  const f=c.f,id=f.char.id,kind=id==='tiger'?'bolt':'fog',k=Math.min(1,c.t/30),T=c.t/60,sz=f.char.size||1,cx=f.x,gy=f.y,bh=210*sz,bw=62*sz,fx=Math.max(.35,GFX.rays);
  const gl=f.char.glow||'#ffffff',P=kind==='bolt'?{o:'#2a8cff',m:'#5fd0ff',i:'#d8fbff',c:'#ffffff',s:['#3fe0ff','#ffffff','#7df9ff']}
   :{o:gl,m:gl,i:'#ffe9a8',c:'#ffffff',s:[gl,'#ffd23f','#ffffff']};
  const H=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};
  // Flackern: Aura pulsiert unregelmäßig und fällt ab und zu fast aus (nicht dauernd voll sichtbar)
  const fl=Math.max(.12,.6+.4*Math.sin(T*21)*Math.sin(T*6.1+1))*(H(Math.floor(T*14)*1.7)<.16?.25:1);
  // Blitz: zackiger Pfad mit Glühen (breit, blau) + heller Kern
  const bolt=(x0,y0,ang,len,seed,wd,al=1,br=1)=>{const n=9;let px=x0,py=y0,a=ang,mx=x0,my=y0,ma=ang;g.beginPath();g.moveTo(x0,y0);for(let q=0;q<n;q++){a+=(H(seed+q*3.7)-.5)*2.2;px+=Math.cos(a)*len/n;py+=Math.sin(a)*len/n;g.lineTo(px,py);if(q===3){mx=px;my=py;ma=a}}
   g.lineJoin='round';g.lineCap='round';g.strokeStyle=P.m;g.globalAlpha=.45*k*al;g.lineWidth=wd*4.5;g.stroke();g.strokeStyle=P.c;g.globalAlpha=Math.min(1,k*al);g.lineWidth=wd;g.stroke();
   if(br)bolt(mx,my,ma+(H(seed+50)<.5?-1:1)*(.7+H(seed+51)*.6),len*.5,seed+9,wd*.7,al,0)};   // Abzweig
  // Nebel-Aura (render/fog.js): Neonnebel in der Figurenfarbe um den Gewinner; ersetzt Flammen-/Spritesheet-Aura aller Figuren, H!T hat ihn zusätzlich zur Blitzaura.
  // Hinten (front=false) wird der Nebel gemalt, vorn (front=true) nur noch einmal schwach über die Figur gelegt (sie steht IM Nebel).
  {const fm=this.auraFog||(this.auraFog={}),fg=fm[id]||(fm[id]=new NeonFog()),fw=bh*3.3,fh=bh*2.05,r={x:cx-fw/2,y:gy-bh*1.5,w:fw,h:fh,hole:cx};
   g.save();g.globalAlpha=k*.95;if(!front){fg.draw(g,c.t,r,gl,1);g.globalCompositeOperation='lighter';g.globalAlpha=k*.85;fg.blit(g,r,1)}else{g.globalCompositeOperation='lighter';fg.blit(g,r,.3)}g.restore()}   // Normal malen + additiv nachlegen = leuchtender Nebel
  g.save();g.globalCompositeOperation='lighter';
  // Boden: pulsierendes Glühen + auslaufende Druckringe (flache Ellipsen)
  g.save();g.translate(cx,gy+4);g.scale(1,.26);{const R0=(170+Math.sin(T*6)*14)*sz,rg=g.createRadialGradient(0,0,6,0,0,R0);rg.addColorStop(0,P.c+'cc');rg.addColorStop(.35,P.m+'77');rg.addColorStop(1,P.o+'00');if(!front){g.globalAlpha=k*.9;g.fillStyle=rg;g.beginPath();g.arc(0,0,R0,0,6.283);g.fill()}
   for(let q=0;q<3;q++){const ph=(T*.9+q/3)%1;g.globalAlpha=k*(1-ph)*.7;g.strokeStyle=q%2?P.i:P.m;g.lineWidth=7*(1-ph)+1;g.beginPath();if(front)g.arc(0,0,(40+ph*230)*sz,0,Math.PI);else g.arc(0,0,(40+ph*230)*sz,Math.PI,6.283);g.stroke()}}g.restore();
  // Körper-Glühen hinter der Figur
  if(!front){const R0=bh*1.15*(kind==='bolt'?1:.85),rg=g.createRadialGradient(cx,gy-bh*.5,10,cx,gy-bh*.5,R0);rg.addColorStop(0,P.c+'88');rg.addColorStop(.3,P.m+'55');rg.addColorStop(1,P.o+'00');g.globalAlpha=k*(.5+.5*fl)*(.8+.2*Math.sin(T*8));g.fillStyle=rg;g.fillRect(cx-R0,gy-bh*.5-R0,R0*2,R0*2)}
  // Aufsteigende Funkelsterne (blinken wie die Feuerwerks-Sterne; nur wenige dünne Energie-Streifen bleiben als Hintergrund)
  for(let q=0,N=Math.round(9*fx)+2;q<N;q++){if((q%2===1)!==!!front)continue;const ph=(T*(.8+H(q)*.9)+H(q*3.1))%1,x=cx+(H(q*5.1)-.5)*bw*2.9*(kind==='bolt'?1:SK),y=gy-ph*bh*1.8,len=(30+H(q*2)*50)*sz;g.globalAlpha=k*Math.sin(ph*Math.PI)*.4;g.strokeStyle=P.s[q%3];g.lineWidth=(1+H(q*7)*1.4)*sz;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(T*3+q)*4,y+len);g.stroke()}
  for(let q=0,N=Math.round(11*fx)+3;q<N;q++){if((q%2===1)!==!!front)continue;const sp=.55+H(q+40)*.9,ph=(T*sp+H(q*3.7))%1,x=cx+(H(q*5.9)-.5)*bw*2.7*(kind==='bolt'?1:SK)+Math.sin(T*2.4*sp+q)*7*sz,y=gy-ph*bh*1.7,
    s=.5+.5*Math.sin(T*(9+H(q*2.3)*14)+q*1.9),tw=s*s*s,fade=Math.sin(ph*Math.PI);g.globalAlpha=k*fade*(.25+.75*tw);sparkDraw(g,x,y,(3.2+H(q*7.7)*4.2)*sz*(.65+.6*tw),q%4===0?36:sparkIdx(P.s[q%3]),tw,1)}
  // Glanzpunkte an der Körperkontur: poppen kurz auf (Kreuzglanz) und springen dann an eine neue Stelle
  for(let q=0,N=Math.round(3*fx)+1;q<N;q++){if((q%2===1)!==!!front)continue;const per=.7+H(q*3+90)*.9,u=T/per+H(q*5+90),cyc=Math.floor(u),ph=u-cyc,a=Math.sin(ph*Math.PI),th=H(q*7+cyc*3.3+90)*6.283,
    x=cx+Math.cos(th)*bw*1.15,y=gy-bh*(.08+.92*H(q*3+cyc*1.7+90));g.globalAlpha=k*Math.min(1,a*1.6);sparkDraw(g,x,y,(3.4+H(q*11+cyc)*3.6)*sz*(.4+.8*a*a),q%2?36:sparkIdx(P.s[q%3]),a*a,2)}
  // Blitzaura (H!T): zuckende Blitze um den Körper + zwei lange Blitze Fuß→Kopf, alle 3–4 Frames neu gewürfelt
  if(kind==='bolt'&&front){const fi=Math.floor(c.t/2),str=H(fi*.77+3);   // alle 2 Frames neu gewürfelt = Zucken; je Blitz an/aus = Blinken
   for(let q=0,N=Math.round(13*(.5+fx*.5));q<N;q++){const sd=fi*17+q*5.3;if(H(sd+7)<.4)continue;const a0=H(sd)*6.283,rr=(.6+H(sd+1)*.9)*bw,yy=gy-bh*(.05+H(sd+2)*.95);bolt(cx+Math.cos(a0)*rr,yy,a0+(H(sd+3)-.5)*1.2,(40+H(sd+4)*90)*sz,sd,1.2+H(sd+5)*1.6,.65+H(sd+6)*.35)}
   for(let sdn=0;sdn<3;sdn++){const sd=Math.floor(c.t/3)*31+sdn*100;if(H(sd+9)<.3)continue;const sx=cx+(sdn-1)*bw*(.9+H(sd)*.35);bolt(sx,gy,-Math.PI/2+(H(sd+2)-.5)*.5,bh*(.9+H(sd+4)*.4),sd,1.8+H(sd+5)*1.2,.8+H(sd+6)*.2)}   // lange Blitze Fuß→Kopf
   if(str>.84){g.globalAlpha=k*(.16+(str-.84)*1.4);g.fillStyle=P.c;g.beginPath();g.arc(cx,gy,bh*1.3,Math.PI,6.283);g.closePath();g.fill()}                       // unregelmäßiges Aufblitzen (obere Halbkreis-Scheibe statt Kasten)
   if(c.t%11<2){const R0=bh*.85,rg=g.createRadialGradient(cx,gy-bh*.5,6,cx,gy-bh*.5,R0);rg.addColorStop(0,P.c+'aa');rg.addColorStop(.5,P.m+'44');rg.addColorStop(1,P.m+'00');g.globalAlpha=k*.55;g.fillStyle=rg;g.fillRect(cx-R0,gy-bh*.5-R0,R0*2,R0*2)}}   // Kern-Blinken
  g.restore()}
 // Banner nach dem Durchbruch (Bildschirmraum)
 areaBanner(g,game,t){const m=game.arena.msg;if(!m)return;const a=Math.min(1,m.t/30)*Math.min(1,(170-m.t)/8+.2);
  g.save();g.globalAlpha=Math.max(0,a);this.hud.fancy(g,'DURCH DIE WAND!',W/2,200,22,['#ffffff','#bfe9ff'],'center','#8f7bff',t,false,false,700,4);
  const ex=m.dir>0?W-56:56,p=.6+.4*Math.sin(t*10);g.globalAlpha=Math.max(0,a)*p;this.hud.fancy(g,m.dir>0?'»»':'««',ex,276,28,['#ffffff','#9fe8ff'],'center','#8f7bff',t,false,false,700,0);g.restore()}
 look(g,p,col){const L=p.def.look,t=p.age;g.save();g.translate(p.x,p.y);g.globalCompositeOperation='lighter';
  if(L==='claw'){const d=Math.sign(p.vx);g.strokeStyle='#fff';g.shadowColor=col;g.shadowBlur=14;g.lineWidth=4;
   for(const o of[-12,0,12]){g.beginPath();g.moveTo(-d*34,o*1.3);g.quadraticCurveTo(0,o-8,d*30,o*.8+6);g.stroke()}g.strokeStyle=col;g.lineWidth=2;g.stroke()}
  else if(L==='sickle'){const d=Math.sign(p.vx)||1,R=Math.max(26,p.h*.62),sp=t*.42*d,a=Math.min(1,t/3);   // Schattensichel: drehende, leuchtende Mondsichel mit Nachbildern + Schweif
   const tr=g.createLinearGradient(-d*R*3.2,0,0,0);tr.addColorStop(0,col+'00');tr.addColorStop(1,col+'88');g.fillStyle=tr;g.beginPath();g.ellipse(-d*R*1.6,0,R*1.7,R*.34,0,0,7);g.fill();
   const blade=(rot,al,core)=>{g.save();g.rotate(rot);if(d<0)g.scale(-1,1);g.globalAlpha=al*a;g.beginPath();g.arc(0,0,R,-2.3,2.3);g.quadraticCurveTo(R*2.55,0,R*Math.cos(2.3),-R*Math.sin(2.3));g.closePath();
    const gr=g.createLinearGradient(-R,0,R,0);gr.addColorStop(0,col);gr.addColorStop(.55,core?'#c9a6ff':col);gr.addColorStop(1,'#f3eaff');g.fillStyle=gr;g.shadowColor=col;g.shadowBlur=core?16:0;g.fill();
    if(core){g.strokeStyle='#ffffff';g.lineWidth=1.8;g.stroke()}g.restore()};
   blade(sp-d*.9,.18);blade(sp-d*.6,.3);blade(sp-d*.3,.5);blade(sp,1,true);
   g.globalAlpha=a*.4;const gl=g.createRadialGradient(0,0,2,0,0,R*1.4);gl.addColorStop(0,col+'66');gl.addColorStop(.5,col+'33');gl.addColorStop(1,col+'00');g.fillStyle=gl;g.beginPath();g.arc(0,0,R*1.4,0,7);g.fill()}
  else if(L==='fire'){const d=Math.sign(p.vx),R=p.h/2,fl=1+.12*Math.sin(t*.7),FP=p.def.pal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'];   // Feuerwelle: flackernde Glutballen mit Schweif nach hinten
   for(let i=5;i>=0;i--){const cx=-d*i*R*.62,r=R*(1-i*.11)*fl,cy=Math.sin(t*.5+i*1.7)*R*.18*i/3;g.globalAlpha=Math.max(0,1-i*.15);
    const gr=g.createRadialGradient(cx,cy,r*.1,cx,cy,r);gr.addColorStop(0,FP[0]);gr.addColorStop(.35,FP[1]);gr.addColorStop(.7,FP[2]);gr.addColorStop(1,FP[3]);
    g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r,0,7);g.fill()}}
  else if(L==='orb'){const R=p.h/2*.85,FP=p.def.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],pu=1+.07*Math.sin(t*.35),d=Math.sign(p.vx)||1,a=Math.min(1,t/8);   // Energiekugel: heller Kern, kreisende Ringe, Funken, Zacken, kurzer Schweif
   const rg=(r,s)=>{const gr=g.createRadialGradient(0,0,r*.05,0,0,r);gr.addColorStop(0,s[0]);gr.addColorStop(.16,s[0]);gr.addColorStop(.48,s[1]);gr.addColorStop(.8,s[2]);gr.addColorStop(1,s[3]);return gr};
   g.globalAlpha=a*.3;g.fillStyle=rg(R*1.7,[FP[2],FP[2],FP[2],FP[3]]);g.beginPath();g.arc(0,0,R*1.7,0,7);g.fill();   // Halo
   for(let i=4;i>=1;i--){g.globalAlpha=a*.14*(1-i*.2);g.fillStyle=rg(R*.8,FP);g.beginPath();g.arc(-d*i*R*.55,0,R*.8*(1-i*.14),0,7);g.fill()}   // Schweif
   g.globalAlpha=a;g.fillStyle=rg(R*pu,FP);g.beginPath();g.arc(0,0,R*pu,0,7);g.fill();   // Kern
   g.strokeStyle=FP[0];g.shadowColor=FP[1];g.shadowBlur=12;g.lineWidth=3;
   for(let j=0;j<3;j++){g.save();g.rotate(t*.12*(j%2?-1:1)+j*2.1);g.globalAlpha=a*.9;g.beginPath();g.arc(0,0,R*(.62+.14*j)*pu,0,2.2);g.stroke();g.restore()}   // kreisende Ringe
   g.shadowBlur=0;g.fillStyle=FP[0];
   for(let i=0;i<8;i++){const an=t*.09+i*.785,rr=R*(1.05+.25*Math.sin(t*.2+i));g.globalAlpha=a*.9;g.beginPath();g.arc(Math.cos(an)*rr,Math.sin(an)*rr,2.6,0,7);g.fill()}   // Funken
   g.strokeStyle=FP[1];g.lineWidth=2;const sd=Math.floor(t/2);
   for(let i=0;i<5;i++){const s=Math.sin(sd*12.9+i*78.2)*43758.5,an=(s-Math.floor(s))*6.283,r0=R*.95,r1=R*(1.3+.25*(((s*7)%1+1)%1)),m=(r0+r1)/2,j=((s*3)%1)*14-7;g.globalAlpha=a*.8;g.beginPath();g.moveTo(Math.cos(an)*r0,Math.sin(an)*r0);g.lineTo(Math.cos(an)*m-Math.sin(an)*j,Math.sin(an)*m+Math.cos(an)*j);g.lineTo(Math.cos(an)*r1,Math.sin(an)*r1);g.stroke()}}   // Zacken
  else if(L==='fireshock'){const d=Math.sign(p.vx)||1,FP=p.def.pal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'],A=1.1,R=p.h*.62*Math.min(1,.55+t/9*.45)*(1+.05*Math.sin(t*.9));   // Feuer-Druckwelle: kleine, nach vorn laufende Feuer-Sichel (Stoßfront) mit Nachbildern + Funken
   g.scale(d,1);
   for(let k=3;k>=0;k--){g.save();g.translate(-k*R*.5,0);g.scale(1-k*.1,1-k*.1);g.globalAlpha=k?[0,.4,.22,.1][k]:1;
    const gr=g.createRadialGradient(0,0,R*.3,0,0,R);gr.addColorStop(0,FP[3]);gr.addColorStop(.5,FP[2]);gr.addColorStop(.82,FP[1]);gr.addColorStop(1,FP[0]);
    g.fillStyle=gr;g.beginPath();g.arc(0,0,R,-A,A);g.quadraticCurveTo(R*.3,0,R*Math.cos(A),-R*Math.sin(A));g.closePath();g.fill();
    if(!k){g.strokeStyle=FP[0];g.lineWidth=2.2;g.shadowColor=FP[1];g.shadowBlur=12;g.beginPath();g.arc(0,0,R,-A,A);g.stroke()}
    g.restore()}
   for(let i=0;i<7;i++){const s=Math.sin((i+1)*12.9898+Math.floor(t/2)*4.1)*43758.5453,h=s-Math.floor(s),ang=(h*2-1)*A,rr=R*(.95+((s*7)%1+1)%1*.4);   // Funken an der Front, alle 2 Frames neu verteilt
    g.globalAlpha=.85;g.fillStyle=i%2?FP[0]:FP[1];g.beginPath();g.arc(Math.cos(ang)*rr-h*R*.5,Math.sin(ang)*rr,1.4+h*1.8,0,7);g.fill()}}
  g.restore()}
 projectile(g,p,o){if(p.def.look&&p.def.look!=='ring'){this.look(g,p,o.char.glow||'#fff');return}const col=o.char.glow||'#fff',d=Math.sign(p.vx);g.save();g.globalCompositeOperation='lighter';
  const tr=g.createLinearGradient(p.x,0,p.x-d*120,0);tr.addColorStop(0,col+'aa');tr.addColorStop(1,'#0000');g.fillStyle=tr;g.beginPath();g.ellipse(p.x-d*50,p.y,70,16,0,0,7);g.fill();
  const gr=g.createRadialGradient(p.x,p.y,2,p.x,p.y,42);gr.addColorStop(0,'#fff');gr.addColorStop(.35,col);gr.addColorStop(1,'#0000');g.fillStyle=gr;g.beginPath();g.arc(p.x,p.y,42,0,7);g.fill();g.restore()}
 debugBoxes(g,game){g.save();g.lineWidth=1.5/game.camera.zoom;for(const f of game.fighters){const h=f.hurtbox();g.strokeStyle='#3fff7a';g.strokeRect(h.x,h.y,h.w,h.h);const a=f.activeHitbox();if(a){g.strokeStyle='#ff3a3a';g.strokeRect(a.rect.x,a.rect.y,a.rect.w,a.rect.h)}}
  for(const p of game.projectiles){const r=p.rect();g.strokeStyle='#ff3a3a';g.strokeRect(r.x,r.y,r.w,r.h)}g.restore()}
 debugText(g,game){g.save();g.fillStyle='#fff';g.font='11px monospace';g.textAlign='left';
  game.fighters.forEach((f,i)=>g.fillText(`${f.state} sf:${f.sf} mf:${f.mf} ${f.moveName} y:${Math.round(f.y)} airJ:${f.airJumps} airD:${f.airDashes}`,10,520-i*14));
  const c=game.camera;g.fillText(`cam x:${c.x.toFixed(0)} y:${c.y.toFixed(0)} zoom:${c.zoom.toFixed(2)}`,10,492);g.restore()}
}
// Zeichen-Priorität (höher = weiter vorn): liegend/K.O. hinten < getroffen/blockend < neutral < angreifend. Bei Gleichstand entscheidet die Höhe (y), danach die Reihenfolge P1/P2.
export const drawPri=f=>f.state==='ko'||f.state==='knockdown'?0:(f.state==='hit'||f.state==='airhit'||f.state==='tumble'||f.state==='block')?1:f.state==='attack'?3:2;
