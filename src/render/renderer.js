import{EFFECT,GFX,GROUND,H,STAMINA,W,WORLD}from'../core/config.js';
import{sparkDraw,sparkIdx}from'../core/particles.js';
import{LOOT}from'../core/loot.js';
import{LV}from'../core/story.js';
import{JUMP_RISE}from'../core/camera.js';


import{Backdrop,STD_BG,demoBounds,bgGlitch}from'./backdrop.js';
import{PostFX}from'./fx.js';
import{GLPost}from'./gl.js';
import{NeonFog}from'./fog.js';
import{drawAuraBolts}from'./titlefx.js';
import{Hud}from'./hud.js';
import{drawLoot,shopSelRect,startSelRect,boosterRect,coinsRect,boosterArt}from'./lootui.js';
import{HoverFx,drawEndBtns}from'./hover.js';
import{drawMeleeHud,meleeHalo,meleeStage}from'./meleehud.js';
import{drawFighter,drawTrail}from'./rig.js';
import{hudVisible}from'../core/hudvis.js';
import{SelectScreen}from'./select.js';
import{Stage,THEMES}from'./stage.js';
import{Rain}from'./rain.js';
import{Mist}from'./mist.js';
import{NightSky}from'./sky.js';
import{weatherAmt,weatherMode,weatherPick}from'../core/weather.js';
import{drawBossCine}from'./bosscine.js';
import{drawStoryHud,storyMobBars,storyWorld}from'./storyhud.js';
// Story-Hintergrund: ein Bild über die ganze Levellänge (Kamera-Bereich von LV.x0 bis LV.x1 + Finale-Gebäude), bewegt sich mit px der Kamera (< 1 = Fernparallaxe, damit das Bild nicht übermäßig vergrößert werden muss)
const STORY_ZOOM=.88,STORY_FINALE_VIEW=460,STORY_BG_PX=.3;
const storyBgAnchor=()=>{const hw=W/2/STORY_ZOOM;return{wy:GROUND,dy:40,px:STORY_BG_PX,zb:STORY_ZOOM,cy0:H-H/2/STORY_ZOOM,rise:JUMP_RISE+20,range:{min:Math.max(LV.x0,WORLD.x0)+hw,max:Math.min(LV.x1+STORY_FINALE_VIEW,WORLD.x1)-hw}}};
// Lesbarkeit: JEDE Canvas-Schrift (Menüs, HUD, Kampf) bekommt einen ganz dezenten dunklen Schatten (2 px nach unten, ~90 % Schwarz, leicht weich) – kein 3D-Effekt.
// Gilt auch bei Grafik „Niedrig“ (dort ist shadowBlur abgeschaltet; der harte 2-px-Schatten bleibt). Text mit eigenem Leuchten (shadowBlur/shadowColor gesetzt) bleibt unverändert.
if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.__txtShadow){
 const P=CanvasRenderingContext2D.prototype,ft=P.fillText;P.__txtShadow=true;
 P.fillText=function(s,x,y,mw){
  if(this.shadowBlur>0||this.shadowOffsetX||this.shadowOffsetY||(this.shadowColor&&this.shadowColor!=='rgba(0, 0, 0, 0)'&&this.shadowColor!=='transparent'))return mw===undefined?ft.call(this,s,x,y):ft.call(this,s,x,y,mw);
  this.shadowColor='rgba(0,0,0,.9)';this.shadowOffsetY=2;this.shadowBlur=3;
  mw===undefined?ft.call(this,s,x,y):ft.call(this,s,x,y,mw);
  this.shadowColor='rgba(0, 0, 0, 0)';this.shadowOffsetY=0;this.shadowBlur=0}}
const DEMO_PAD=60;   // Titel-Demo: Abstand der Kämpfer zum Bildrand (px), damit sie am Rand nicht halb aus dem Bild ragen
// Render-Pipeline:  [Screen-Shake] → [Kamera-Transform: Stage, Fighter, Projektile, Partikel, Debug-Boxen] → restore → [HUD unskaliert]
export class Renderer{
 constructor(canvas){this.cv=canvas;this.g=canvas.getContext('2d');this.applyGfx();this.stages=THEMES.map(t=>new Stage(W,H,GROUND,WORLD,t));this.stage=this.stages[0];this.hud=new Hud(W,H);this.sel=new SelectScreen(this.hud);this.bd=new Backdrop();this.hov=new HoverFx();this.endBtns=null;this.endHot=-1;this.post=new PostFX();this.selT=0;this.lootUi={open:false,mode:'main',rewards:null,t:0};this.rain=new Rain();this.mist=new Mist();this.sky=new NightSky();this.wxMode='all';this.wx=weatherPick('all');this.wxLatch=false;this.wxAmt={leaves:1,rain:1,fog:2};this.scale=canvas.width/W}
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
  const st=this.stages[0],T=this.selT/60;if(this.bd.draw(g,W,H,'select',{dimAdd:0,key:'title',cam:game.camera}))bgGlitch(g,W,H);   // Titel-Hintergrund für Auswahlbildschirm
  this.post.beams(g,W,H,T,'#7a5cff');this.post.dust(g,W,H,T,'#c9b8ff',60,.8);st.overlay(g,.3);
  {const WA=this.wxAmt;if(this.wx.rain&&WA.rain>0)this.rain.draw(g,{frame:Math.floor(this.selT),camera:null,fighters:[]},0,WA.rain)}   // Regen auch im Auswahlmenü (gleiche Einstellung wie im Kampf, Optionen-Menü), hinter den Panels -> im Glas weichgezeichnet
  this.hud.captureBackdrop(g);this.sel.draw(g,A,this.selT,W,H);
  if(this.useGL)this.glFinish({bloom:.5*GFX.bloom,ab:0,vc:[0,0,.03],va:0,grain:GFX.grain?.06:0,t:this.selT});else{this.post.bloom(g,this.cv,.5);this.post.grain(g,this.cv,.06)}
  const u=this.g;u.setTransform(s,0,0,s,0,0);if(!this.sel.launching){const h=this.hud,t=this.selT,pk=LOOT.packs>0,bb=boosterRect(),cb=coinsRect();   // Booster + Coins oben rechts (Anzahl der gesammelten)
   // Obere Leiste rechts = exaktes Spiegelbild der Modus-Leiste links (modePill in select.js): Schräge gespiegelt (flip), Farbwechsel cyan/violett spiegelbildlich, gleiche Schriftgröße
   //   links:  ARCADE(cyan) · STORY(violett) · 2 SPIELER(cyan) · MELEE(violett)   rechts: STARTSEITE(violett) · SHOP/KI-KAMPF(cyan) · BOOSTER(violett) · COINS(cyan)
   h.kBtn(u,bb.x,bb.y,bb.w,bb.h,'',{col:'#b98bff',on:pk,dim:!pk,t,size:12,flip:true,blur:true,pod:true});
   boosterArt(u,h,bb.x+22,bb.y+13,14,18,'#b98bff',1,0,null,pk?1:.55);
   h.txt(u,'× '+LOOT.packs,bb.x+49,bb.y+18,12,pk?'#f8fdff':'#c9d4e0','center','#b98bff');
   h.kBtn(u,cb.x,cb.y,cb.w,cb.h,'COINS '+LOOT.coins,{col:'#7fe8ff',t,size:12,flip:true,blur:true,pod:true});
   {const r=startSelRect();h.kBtn(u,r.x,r.y,r.w,r.h,'START',{col:'#b98bff',t,size:12,flip:true,blur:true,pod:true})}   // 4. Knopf rechts: zurück zur Startseite (Demokampf)
   if(!A.pvp){const sb=shopSelRect();h.kBtn(u,sb.x,sb.y,sb.w,sb.h,'SHOP',{col:'#7fe8ff',t,size:12,flip:true,blur:true,pod:true});   // Shop-Knopf neben dem Booster-Zähler
    }
   else if(A.mode==='versus'||A.mode==='aivsai'){const sb=shopSelRect(),ai=A.mode==='aivsai';h.kBtn(u,sb.x,sb.y,sb.w,sb.h,ai?'2 SPIELER':'KI-KAMPF',{col:'#7fe8ff',on:ai,t,size:12,flip:true,blur:true,pod:true});
    }}
  drawLoot(u,this.hud,this.lootUi);this.hov.draw(u,this.hud)}
 draw(game){if(this.useGL&&!this.glp.ok)this.applyGfx();if(game.arcade&&game.arcade.state==='select')return this.drawSelect(game);
  const g=this.gs,ui=this.g,s=this.scale,t=game.frame/60,cam=game.camera;this.stage=this.stages[(game.stageIndex||0)%this.stages.length];this.stage.camX=cam.x;for(const st of this.stages)if(st!==this.stage&&st!==this.stages[0]){st.cache=null;st.cacheT=null;st.cacheS=null;st.cacheNF=null;st.cacheNT=null;st.cacheNS=null} // Speicher sparen: nur aktuelles Level + Menü-Hintergrund halten
  if(this.useGL)this.uiClear();g.setTransform(s,0,0,s,0,0);g.clearRect(0,0,W,H);
  g.save();                                              // --- Screen-Space: Shake ---
  g.translate((game.kickX||0)+(game.shake>0?(Math.random()-.5)*game.shake*1.6:0),(game.kickY||0)+(game.shake>0?(Math.random()-.5)*game.shake*1.6:0));
  const bk=(game.story&&game.story.cfg&&game.story.cfg.bg)||STD_BG[(game.stageIndex||0)%STD_BG.length],cbg=this.bd.has('fight',bk);
  if(cbg){if(bk==='start'&&!this.bd.isCustom('fight'))this.sky.draw(g,W,H,game);if(game.melee){cam.follow=false;cam.limitX=0;this.bd.draw(g,W,H,'fight',{cam,key:bk,lock:cam.bgLock?cam.bgLock():null})}
   else{const ext=this.bd.panExtent('fight',bk,W,H);cam.follow=ext>8;cam.limitX=ext;this.bd.draw(g,W,H,'fight',{cam,key:bk,anchor:game.story?storyBgAnchor():{wy:GROUND,dy:40,px:1,noSkyStrip:bk==='start'&&!this.bd.isCustom('fight')}})}}   // Kampf = exakt die Demo-Kamera: maßstabsfester Boden-Anker, Schwenk im Bildbereich
  else{cam.follow=false;cam.limitX=0}
  g.save();cam.apply(g);                                 // --- Welt: alles unter derselben Kamera-Matrix ---
  if(game.melee&&!cbg)this.stage.draw(g,t,false,false);game.particles.drawFw(g);   // Melee unverändert; alle anderen Modi zeigen nur das Hintergrundbild
  const ML=!!game.melee,ST=!!game.story;if(ST){storyWorld(g,game,t)}else if(ML){meleeStage(g,this.stage.theme,t,cbg);for(const f of game.fighters)meleeHalo(g,f,t)}   // keine Häuser/Kulissen außerhalb vom Melee
  if(game.finA>.01){g.save();g.setTransform(s,0,0,s,0,0);g.globalAlpha=Math.min(1,game.finA);g.fillStyle='#000';g.fillRect(0,0,W,H);g.restore()}   // Combo-Finisher: Hintergrund komplett schwarz (Figuren, Projektile, Effekte und HUD bleiben)
  for(const f of game.fighters)if(!ML||(f.onStage&&!f.under&&!(f.dead>0))){this.post.floorGlow(g,f,f.floor,t);this.post.hyperAura(g,f,f.floor,t)}
  this.celeb(g,game);
  for(const f of game.fighters)if(!(f.dead>0))drawTrail(g,f,t);
  for(const f of[...game.fighters].filter(f=>!(f.dead>0)).sort((a,b)=>drawPri(a)-drawPri(b)||a.y-b.y))drawFighter(g,f,t,ML&&f.inv>0&&game.frame%6<3?.5:1,ML&&!(f.onStage&&!f.under)?99999:f.floor);   // Melee: nach dem Respawn blinkt die Figur; Schatten nur auf der Plattform;   // Zeichenreihenfolge: Angreifer immer VOR dem Getroffenen (siehe drawPri)
  if(ST&&hudVisible())storyMobBars(g,game);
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
  this.stage.overlay(ui);const HV=hudVisible();if(HV){if(ST)drawStoryHud(ui,this.hud,game,t,this.cv);else this.hud.draw(ui,game);if(ML)drawMeleeHud(ui,this.hud,game,t)}else if(!ST)this.hud.bare(ui,game);   // HUD aus: nur ROUND/3-2-1/FIGHT!/K.O.
  this.hud.flash(ui,game);if(HV)this.areaBanner(ui,game,t);if(ST)drawBossCine(ui,this.hud,game,t);   // HUD/UI: unskaliert und scharf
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
  const useSky=!this.bd.isCustom('title');if(useSky)this.sky.draw(g,W,H,game);
  if(!this.bd.draw(g,W,H,'title',{dimAdd:0,key:'start',cam:game.camera,anchor:{wy:GROUND,dy:40,px:1,noSkyStrip:useSky}})){if(!useSky){g.fillStyle='#020312';g.fillRect(0,0,W,H)}}if(game.finA>.01){g.save();g.globalAlpha=Math.min(.82,game.finA*.82);g.fillStyle='#020312';g.fillRect(0,0,W,H);g.restore()}const cam=game.camera,DY=40;g.save();g.translate(0,DY);cam.apply(g);game.particles.drawFw(g);this.celeb(g,game);for(const f of[...game.fighters].filter(f=>!(f.dead>0)).sort((a,b)=>drawPri(a)-drawPri(b)||a.y-b.y))drawFighter(g,f,game.frame/60,1,GROUND);for(const f of game.fighters)if(!(f.dead>0))this.demoStam(g,f,game.frame);this.celeb(g,game,true);for(const p of game.projectiles)this.projectile(g,p,p.owner);game.particles.draw(g,true);g.restore();this.weather(g,game,40);if(game.finA>.05&&game.flash>0){const a=game.flash/EFFECT.screenFlash;g.save();g.fillStyle=game.flashColor;g.globalAlpha=.35*a;g.fillRect(0,0,W,H);g.restore()}if(this.useGL){this.glFinish({bloom:(.3+game.finA*.2)*GFX.bloom,ab:0,vc:[0,0,.02],va:.1,grain:GFX.grain?.03:0,t:game.frame})}else this.post.dust(g,this.cv,game.frame/60,'#55eaff',12,.18)}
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
  const cm=game.camera,cz=cm?(cm.z||1):1,dy=cm?(GROUND-cm.y)*cz+H/2-GROUND:0,camDx=cm?(W/2-cm.x)*cz:0;   // exakt 1:1 an der Welt-Bodenlinie verankert (kein Ref-Nachkriechen beim Hoch-/Runterfahren der Kamera)
  const ddy=P.pdy==null?0:dy-P.pdy,ddx=P.pdx==null?0:camDx-P.pdx;P.pdy=dy;P.pdx=camDx;
  const wrapX=x=>((x%W)+W)%W;
  const mk=()=>{const dx=(R()-.5)*56,lx=C[Math.floor(R()*6)]+dx;return{m:'fall',x:lx,y:-20,lx,ly:H-5-R()*6-(1-Math.abs(dx)/28)*7,v:95+R()*60,t:0,ph:R()*6.28,rot:R()*6.28,sy:.55,r:2.6+R()*1.8,c:R()<.67?'#ff9bd0':'#ffd0e8',a:.85}};
  if(!P.init){P.init=1;for(let k=0;k<220;k++){const q=mk();q.m='rest';q.x=q.lx;q.y=q.ly;q.sy=.45;q.rot=q.ph;P.a.push(q)}}   // beim ersten Start liegt schon ein guter Haufen da (erste Spezialattacke wirbelt direkt Blätter auf)
  let boom=0;game.fighters.forEach((f,i)=>{const m=f.move&&f.moves&&f.moves[f.moveName],sp=m&&m.special?m:null;if(sp&&P.pm[i]!==sp)boom=f.facing<0?-1:1;P.pm[i]=sp});
  if(boom)for(const q of P.a)if(q.m==='rest'){q.m='fly';q.x=wrapX(q.x+camDx);q.y+=dy;q.vx=boom*(160+R()*560)+(R()-.5)*140;q.vy=-(90+R()*430);q.vr=(R()-.5)*14;q.age=0;q.die=1.3+R()*1.7}
  P.acc+=dt*7*amt;while(P.acc>=1){P.acc--;if(P.a.length>=Math.round(260*amt))break;P.a.push(mk())}
  if(!P.a.length)return;const out=[];
  for(const q of P.a){if(q.m==='fall'){q.t+=dt;q.y+=q.v*dt;q.x=q.lx+Math.sin(q.t*.9+q.ph)*28*Math.max(0,1-(q.y+20)/(q.ly+20));q.rot+=dt*1.3;q.sy=.55+.45*Math.abs(Math.sin(q.t*1.3+q.ph));if(q.y>=q.ly){q.m='rest';q.x=q.lx;q.y=q.ly;q.sy=.45;q.rot=q.ph}}
   else if(q.m==='fly'){q.age+=dt;q.x+=q.vx*dt+ddx;q.y+=q.vy*dt+ddy;q.vx*=1-2.2*dt;q.vy=(q.vy+140*dt)*(1-1.6*dt);q.rot+=q.vr*dt;q.sy=.4+.6*Math.abs(Math.sin(q.age*6+q.ph));q.a=q.age>q.die?Math.max(0,.85*(1-(q.age-q.die)/.6)):.85;if(q.a<=0||q.x<-80||q.x>W+80||q.y>H+180)continue}
   out.push(q)}
  P.a=out;g.save();for(const q of out){const qx=q.m==='fly'?q.x:wrapX(q.x+camDx),qy=q.m==='fly'?q.y:q.y+dy;if(qy>H+30||qy<-30)continue;g.save();g.translate(qx,qy);g.rotate(q.rot);g.scale(1,q.sy);g.globalAlpha=q.a;g.fillStyle=q.c;g.beginPath();g.ellipse(0,0,q.r*1.25,q.r*.8,0,0,7);g.fill();g.restore()}g.restore()}
 // Eigener Hintergrund im Kampf: weicher dunkler Verlauf ab der Fußlinie (Weltraum), damit die Figuren nicht im Bild schweben
 floorShade(g){const w=WORLD,gr=g.createLinearGradient(0,GROUND-60,0,GROUND+90);gr.addColorStop(0,'rgba(4,2,10,0)');gr.addColorStop(.45,'rgba(4,2,10,.34)');gr.addColorStop(1,'rgba(4,2,10,.62)');g.fillStyle=gr;g.fillRect(w.x0,GROUND-60,w.x1-w.x0,w.y1-GROUND+60)}
 // Sieger-Finale: Kampfaura hinter/vor dem Gewinner, Welt-Raum. ALLE Figuren: Neon-Nebel (render/fog.js) in der Figurenfarbe + Boden-Glühen/Druckringe + Funkelsterne.
 // H!T (tiger) bekommt zusätzlich seine Blitzaura (Blitze, Kern-Blinken). Die alten Flammen-/Spritesheet-Auren gibt es nicht mehr.
 // Zwei Durchgänge: front=false hinter der Figur (dichter Nebel, Glühen), front=true davor (dünner Nebel, Blitze, vordere Ringhälfte) -> die Figur steht IN der Aura.
 celeb(g,game,front){const c=game.celeb;if(!c)return;const SK=.72;   // Streubreite der Funkelsterne bei Nicht-Blitz-Figuren (1 = so breit wie bei H!T)
  const f=c.f,id=f.char.id,kind=id==='tiger'?'bolt':'fog',k=Math.min(1,c.t/30),T=c.t/60,sz=f.char.size||1,cx=f.x,gy=f.y,bh=210*sz,bw=62*sz,fx=Math.max(.35,GFX.rays);
  const gl=f.char.glow||'#ffffff',P=kind==='bolt'?{o:'#5a14ff',m:'#3b7cff',i:'#c7a6ff',c:'#ffffff',s:['#8f4dff','#45a6ff','#ffffff']}
   :{o:gl,m:gl,i:'#ffe9a8',c:'#ffffff',s:[gl,'#ffd23f','#ffffff']};
  const H=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};
  // Flackern: Aura pulsiert unregelmäßig und fällt ab und zu fast aus (nicht dauernd voll sichtbar)
  const fl=Math.max(.12,.6+.4*Math.sin(T*21)*Math.sin(T*6.1+1))*(H(Math.floor(T*14)*1.7)<.16?.25:1);
  // Nebel-Aura (render/fog.js): Neonnebel in der Figurenfarbe um den Gewinner
  if(false){const fm=this.auraFog||(this.auraFog={}),fg=fm[id]||(fm[id]=new NeonFog()),fw=bh*3.3,fh=bh*2.05,r={x:cx-fw/2,y:gy-bh*1.5,w:fw,h:fh,hole:cx};
   g.save();g.globalAlpha=k*.95;if(!front){fg.draw(g,c.t,r,gl,1);g.globalCompositeOperation='lighter';g.globalAlpha=k*.85;fg.blit(g,r,1)}else{g.globalCompositeOperation='lighter';fg.blit(g,r,.3)}g.restore()}
  g.save();g.globalCompositeOperation='lighter';
  // Boden: pulsierendes Glühen + auslaufende Druckringe (flache Ellipsen)
  g.save();g.translate(cx,gy+4);g.scale(1,.26);{const R0=(170+Math.sin(T*6)*14)*sz*(kind==='bolt'?1.28:1),rg=g.createRadialGradient(0,0,6,0,0,R0);rg.addColorStop(0,P.c+'dd');rg.addColorStop(.32,P.m+'88');rg.addColorStop(.68,P.o+'55');rg.addColorStop(1,P.o+'00');if(!front){g.globalAlpha=k*.95;g.fillStyle=rg;g.beginPath();g.arc(0,0,R0,0,6.283);g.fill()}
   for(let q=0;q<(kind==='bolt'?4:3);q++){const ph=(T*(kind==='bolt'?1.15:.9)+q/(kind==='bolt'?4:3))%1;g.globalAlpha=k*(1-ph)*.78;g.strokeStyle=q%2?P.i:P.m;g.lineWidth=7*(1-ph)+1;g.beginPath();if(front)g.arc(0,0,(40+ph*250)*sz,0,Math.PI);else g.arc(0,0,(40+ph*250)*sz,Math.PI,6.283);g.stroke()}}g.restore();
  // H!T (tiger): Crazy ultraviolett-blaue Flammen- & Hochspannungs-Blitzaura (hinter & vor der Figur)
  if(kind==='bolt')this.hitAura(g,cx,gy,bw,bh,sz,k,T,!!front);
  // Körper-Glühen hinter der Figur (Standard für alle anderen Figuren)
  if(!front&&kind!=='bolt'){const R0=bh*1.15*.85,rg=g.createRadialGradient(cx,gy-bh*.5,10,cx,gy-bh*.5,R0);rg.addColorStop(0,P.c+'88');rg.addColorStop(.3,P.m+'55');rg.addColorStop(1,P.o+'00');g.globalAlpha=k*(.5+.5*fl)*(.8+.2*Math.sin(T*8));g.fillStyle=rg;g.fillRect(cx-R0,gy-bh*.5-R0,R0*2,R0*2)}
  // Aufsteigende Funkelsterne (blinken wie die Feuerwerks-Sterne; nur wenige dünne Energie-Streifen bleiben als Hintergrund)
  for(let q=0,N=Math.round(9*fx)+2;q<N;q++){if((q%2===1)!==!!front)continue;const ph=(T*(.8+H(q)*.9)+H(q*3.1))%1,x=cx+(H(q*5.1)-.5)*bw*2.9*(kind==='bolt'?1.15:SK),y=gy-ph*bh*(kind==='bolt'?2.05:1.8),len=(30+H(q*2)*50)*sz;g.globalAlpha=k*Math.sin(ph*Math.PI)*(kind==='bolt'?.55:.4);g.strokeStyle=P.s[q%3];g.lineWidth=(1+H(q*7)*1.4)*sz;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(T*3+q)*4,y+len);g.stroke()}
  for(let q=0,N=Math.round(11*fx)+(kind==='bolt'?8:3);q<N;q++){if((q%2===1)!==!!front)continue;const sp=.55+H(q+40)*.9,ph=(T*sp+H(q*3.7))%1,x=cx+(H(q*5.9)-.5)*bw*2.7*(kind==='bolt'?1.2:SK)+Math.sin(T*2.4*sp+q)*7*sz,y=gy-ph*bh*(kind==='bolt'?1.95:1.7),
    s=.5+.5*Math.sin(T*(9+H(q*2.3)*14)+q*1.9),tw=s*s*s,fade=Math.sin(ph*Math.PI);g.globalAlpha=k*fade*(.25+.75*tw);sparkDraw(g,x,y,(3.2+H(q*7.7)*4.2)*sz*(.65+.6*tw),q%4===0?36:sparkIdx(P.s[q%3]),tw,1)}
  // Glanzpunkte an der Körperkontur: poppen kurz auf (Kreuzglanz) und springen dann an eine neue Stelle
  for(let q=0,N=Math.round(3*fx)+(kind==='bolt'?3:1);q<N;q++){if((q%2===1)!==!!front)continue;const per=.7+H(q*3+90)*.9,u=T/per+H(q*5+90),cyc=Math.floor(u),ph=u-cyc,a=Math.sin(ph*Math.PI),th=H(q*7+cyc*3.3+90)*6.283,
    x=cx+Math.cos(th)*bw*1.15,y=gy-bh*(.08+.92*H(q*3+cyc*1.7+90));g.globalAlpha=k*Math.min(1,a*1.6);sparkDraw(g,x,y,(3.4+H(q*11+cyc)*3.6)*sz*(.4+.8*a*a),q%2?36:sparkIdx(P.s[q%3]),a*a,2)}
  // H!T: Crazy Hochspannungs-Blitze, Bodeneinschläge & Funken um den Körper
  if(kind==='bolt'&&front){g.save();g.globalCompositeOperation='source-over';drawAuraBolts(g,cx,gy-bh*.5,bw*2.45,bh*.88,68*sz,k);g.restore()}
  g.restore()}
 // H!T Siegespose: Reine, spektakuläre Hochspannungs-Blitzaura (ohne Flammen):
 // Hinten: ionisierter Sturm-Lichthof, Himmelsblitze, Boden-Blitznetz & wilde Kronen-Entladungen; Vorn: 3D-Tesla-Wirbelblitze, Körperbögen & Überladungs-Pulse.
 hitAura(g,cx,gy,bw,bh,sz,k,T,front){
  const H=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
  const surge=1+.38*Math.pow(.5+.5*Math.sin(T*5.8),6)+.14*Math.sin(T*23.1);
  const blob=(x,y,rx,ry,c0,c1,c2,al)=>{if(al<=.005)return;g.save();g.translate(x,y);g.scale(rx,ry);g.globalAlpha=al;
   const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,c0);gr.addColorStop(.45,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore()};
  // Rekursiver, verästelter Hochspannungs-Blitz (mehrschichtiger Plasma-Glow + weißer Kern)
  const bolt=(x0,y0,x1,y1,segs,amp,seed,cO,cM,wd,al,branch=0)=>{
   const pts=[[x0,y0]],dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
   for(let i=1;i<segs;i++){const u=i/segs,env=Math.sin(u*Math.PI),o=(H(seed+i*7.3)-.5)*2*amp*(.35+.65*env);pts.push([x0+dx*u+nx*o,y0+dy*u+ny*o])}
   pts.push([x1,y1]);
   g.lineCap='round';g.lineJoin='round';
   for(const[lw,col,a]of[[wd*5.6,cO,.2],[wd*2.6,cM,.55],[wd*.82,'#ffffff',1]]){
    g.globalAlpha=Math.min(1,al*a*k);g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke()}
   if(branch>0&&segs>=4){const bi=Math.max(1,Math.min(segs-1,Math.floor(segs*(.3+H(seed+91)*.42)))),p=pts[bi];
    const ba=Math.atan2(dy,dx)+(H(seed+47)<.5?-1:1)*(.45+H(seed+53)*.65),bl=l*(.32+H(seed+61)*.28);
    bolt(p[0],p[1],p[0]+Math.cos(ba)*bl,p[1]+Math.sin(ba)*bl,Math.max(4,(segs*0.6)|0),amp*.55,seed+137,cO,cM,wd*.62,al*.85,branch-1)}};
  const sd=Math.floor(T*28);
  if(!front){
   // 1) Ionisierter Hochspannungs-Lichthof dicht hinter H!T
   blob(cx,gy-bh*.54,bw*2.65*surge,bh*1.12*surge,'rgba(110,45,255,.32)','rgba(38,118,255,.16)','rgba(30,0,130,0)',k);
   blob(cx,gy-bh*.52,bw*1.65*surge,bh*.84*surge,'rgba(78,184,255,.42)','rgba(112,56,255,.2)','rgba(50,0,170,0)',k);
   blob(cx,gy-bh*.5,bw*.92,bh*.58,'rgba(225,250,255,.52)','rgba(72,196,255,.26)','rgba(80,30,255,0)',k*(.78+.22*Math.sin(T*15)));
   // 2) Seltener, dramatischer Himmelsblitz (Highlight statt Dauerfeuer)
   const skySlot=Math.floor(T*.62),skyPh=(T*.62)%1;
   if(skyPh<.15){const sa=Math.sin(skyPh/.15*Math.PI),tx=cx+(H(skySlot*9.1)-.5)*bw*.9,ty=gy-bh*(.8+H(skySlot*4.3)*.2),sx=tx+(H(skySlot*7.7)-.5)*110*sz;
    bolt(sx,gy-bh*3.8,tx,ty,15,28*sz,skySlot*41+sd*.5,'#6f22ff','#6cd4ff',2.4*sz,sa*1.05,1);
    blob(tx,ty,58*sz*sa,58*sz*sa,'rgba(255,255,255,.95)','rgba(120,210,255,.55)','rgba(110,40,255,0)',k*sa)}
   // 3) Kompakte Boden-Blitzentladungen nahe seiner Füße (nur vereinzelt weiter raus)
   for(let i=0;i<3;i++){const ang=H(sd*1.7+i*11.3)*Math.PI*2,r0=14*sz,r1=(55+H(sd*2.3+i*5.1)*65)*sz*surge;
    const x0=cx+Math.cos(ang)*r0,y0=gy+4+Math.sin(ang)*r0*.26,x1=cx+Math.cos(ang)*r1,y1=gy+4+Math.sin(ang)*r1*.26;
    bolt(x0,y0,x1,y1,6,10*sz,sd*19+i*31,i%2?'#7022ff':'#2482ff',i%2?'#be82ff':'#7de6ff',1.3*sz,.85,0)}
   // 4) Viele körpernahe Silhouette-Blitze direkt entlang seines Körpers
   for(let i=0;i<5;i++){const side=i%2?1:-1,x0=cx+side*bw*(.22+H(sd+i*6.1)*.52),y0=gy-bh*(.1+H(sd+i*8.3)*.75);
    const x1=cx+side*bw*(.35+H(sd+i*4.7)*.62),y1=y0+(H(sd+i*3.1)-.55)*bh*.38;
    bolt(x0,y0,x1,y1,6,11*sz,sd*23+i*19,i%2?'#7824ff':'#227eff',i%2?'#c78cff':'#78e4ff',1.35*sz,.9,0)}
   // 5) Nur wenige Blitze nach außen (und nur 1 seltener richtig langer bei Energie-Peaks)
   for(let i=0;i<2;i++){const side=i?1:-1,x0=cx+side*bw*(.35+H(sd+i*5.3)*.4),y0=gy-bh*(.28+H(sd+i*7.1)*.55);
    const ang=(side>0?-.2:Math.PI+.2)+(H(sd+i*3.9)-.5)*1.1,len=(52+H(sd+i*4.3)*56)*sz;
    bolt(x0,y0,x0+Math.cos(ang)*len,y0+Math.sin(ang)*len,7,14*sz,sd*29+i*17,i?'#7824ff':'#227eff',i?'#c78cff':'#78e4ff',1.45*sz,.85,1)}
   if(surge>1.24){const side=H(sd*3.1)<.5?-1:1,x0=cx+side*bw*.45,y0=gy-bh*(.4+H(sd*2.7)*.45);
    const ang=(side>0?-.28:Math.PI+.28)+(H(sd*5.1)-.5)*.7,len=(130+H(sd*7.3)*70)*sz;
    bolt(x0,y0,x0+Math.cos(ang)*len,y0+Math.sin(ang)*len,9,22*sz,sd*43,'#7824ff','#78e4ff',1.8*sz,.95,1)}}
  else{
   // 1) Drei enge, spiralförmige 3D-Tesla-Blitzwirbel dicht um H!Ts Körper
   for(let c=0;c<3;c++){const segs=14,pts=[];
    for(let s=0;s<=segs;s++){const u=s/segs,ang=T*(8.8+c*1.4)*(c%2?1:-1)+u*(6.8+c*1.1)+c*2.094;
     const rad=bw*(.58+.36*Math.sin(u*Math.PI))*(.92+.12*Math.sin(T*17+s+c));
     const px=cx+Math.cos(ang)*rad+(H(sd*3+c*41+s*7.1)-.5)*13*sz,py=gy-bh*(.04+u*1.06)+(H(sd*5+c*23+s*5.3)-.5)*9*sz;
     pts.push([px,py,Math.sin(ang)])}
    g.lineCap='round';g.lineJoin='round';
    const cO=c===1?'#7c24ff':c===2?'#2268ff':'#3094ff',cM=c===1?'#cc8eff':c===2?'#84d8ff':'#a0f2ff';
    for(const[lw,col,al]of[[5.4*sz,cO,.22],[2.3*sz,cM,.62],[.9*sz,'#ffffff',.98]]){
     g.strokeStyle=col;g.lineWidth=lw;
     for(let s=0;s<segs;s++){if(pts[s][2]<-.18&&pts[s+1][2]<-.18)continue;
      const fadeEnd=Math.sin((s+.5)/segs*Math.PI);
      g.globalAlpha=Math.min(1,k*al*fadeEnd*(.78+.22*surge));
      g.beginPath();g.moveTo(pts[s][0],pts[s][1]);g.lineTo(pts[s+1][0],pts[s+1][1]);g.stroke()}}}
   // 2) Dichte, schnell zuckende Körper-Entladungen direkt um seine Silhouette
   for(let i=0;i<5;i++){const x0=cx+(H(sd*7+i*13)-.5)*bw*1.15,y0=gy-bh*(.1+H(sd*5+i*19)*.84);
    const x1=x0+(H(sd*11+i*23)-.5)*bw*1.1,y1=y0+(H(sd*13+i*29)-.5)*bh*.34;
    bolt(x0,y0,x1,y1,6,11*sz,sd*37+i*43,i%2?'#7c24ff':'#2488ff',i%2?'#cf94ff':'#86ebff',1.15*sz,.88,0)}
   // 3) Elektrischer Überladungs-Blitz auf den Energie-Peaks
   if(surge>1.28)blob(cx,gy-bh*.52,bw*1.55,bh*.86,'rgba(220,245,255,.24)','rgba(118,68,255,.14)','rgba(70,0,220,0)',k*(surge-1.28)*2.4)}}
 // Banner nach dem Durchbruch (Bildschirmraum)
 areaBanner(g,game,t){const m=game.arena.msg;if(!m)return;const a=Math.min(1,m.t/30)*Math.min(1,(170-m.t)/8+.2);
  g.save();g.globalAlpha=Math.max(0,a);this.hud.fancy(g,'DURCH DIE WAND!',W/2,200,22,['#ffffff','#bfe9ff'],'center','#8f7bff',t,false,false,700,4);
  const ex=m.dir>0?W-56:56,p=.6+.4*Math.sin(t*10);g.globalAlpha=Math.max(0,a)*p;this.hud.fancy(g,m.dir>0?'»»':'««',ex,276,28,['#ffffff','#9fe8ff'],'center','#8f7bff',t,false,false,700,0);g.restore()}
 look(g,p,col){const L=p.def.look,t=p.age,d=Math.sign(p.vx)||1;
  const rgba=(c,a)=>{let h=String(c||'').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');if(h.length===8)h=h.slice(0,6);if(!/^[0-9a-f]{6}$/i.test(h))return`rgba(255,255,255,${a})`;return`rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${a})`};
  const hn=k=>{const s=Math.sin(k*12.9898+78.233)*43758.5453;return s-Math.floor(s)};
  const softBlob=(x,y,rx,ry,c0,c1,c2,al,rot=0)=>{g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(rx,ry);g.globalAlpha=al;const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,c0);gr.addColorStop(.42,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore()};
  g.save();g.translate(p.x,p.y);g.globalCompositeOperation='lighter';
  if(L==='claw'){const R=Math.max(24,p.h*.7),a=Math.min(1,t/3);   // Klauenwelle: organische, leuchtende Lichtklauen mit weichem Schweif & Funken
   softBlob(-d*R*.35,0,R*1.9,R*1.15,rgba(col,.38),rgba(col,.14),rgba(col,0),a);
   for(let i=0;i<3;i++){const o=(i-1)*13,wob=Math.sin(t*.42+i*1.9)*3.5,x0=-d*(38+i*4),x1=d*(30+(1-Math.abs(i-1))*7),ym=o-7+wob;
    for(const[w,al,hot]of[[10,.22,false],[5.5,.55,false],[2.2,.95,true]]){
     const lg=g.createLinearGradient(x0,o*1.2,x1,o*.7+4);lg.addColorStop(0,rgba(col,0));lg.addColorStop(.35,rgba(col,hot?.5:.75));lg.addColorStop(.82,hot?'rgba(255,255,255,.95)':rgba(col,.95));lg.addColorStop(1,'rgba(255,255,255,0)');
     g.globalAlpha=a*al;g.fillStyle=lg;g.beginPath();g.moveTo(x0,o*1.25);g.quadraticCurveTo(0,ym-w,x1,o*.75+4);g.quadraticCurveTo(0,ym+w*.75,x0,o*1.25);g.closePath();g.fill()}}
   for(let i=0;i<6;i++){const ph=(t*.09+hn(i*3.1))%1,sx=-d*(ph*58-16),sy=(hn(i*7.3)-.5)*34+Math.sin(t*.3+i)*5,sr=(1.5+hn(i*2.1)*2.4)*(1-ph);
    softBlob(sx,sy,sr*2.4,sr*1.4,'rgba(255,255,255,.95)',rgba(col,.55),rgba(col,0),a*(1-ph)*.85)}}
  else if(L==='sickle'){const R=Math.max(26,p.h*.64),sp=t*.36*d,a=Math.min(1,t/4);   // Schattensichel: ätherische, geisterhafte Lichtsichel mit Nebelschweif
   softBlob(-d*R*.5,0,R*2.2,R*1.4,rgba(col,.32),rgba(col,.12),rgba(col,0),a);
   for(let i=5;i>=1;i--){const u=i/5,tx=-d*u*R*2.5,ty=Math.sin(t*.32+i*1.4)*R*.18*u;
    softBlob(tx,ty,R*(1.1-u*.45),R*(.42-u*.14),rgba(col,.26*(1-u*.6)),rgba(col,.08),rgba(col,0),a)}
   const blade=(rot,al,core)=>{g.save();g.rotate(rot);if(d<0)g.scale(-1,1);g.globalAlpha=al*a;
    const drawC=(sc,fill)=>{g.save();g.scale(sc,sc);g.beginPath();g.arc(0,0,R,-2.25,2.25);g.quadraticCurveTo(R*2.35,0,R*Math.cos(2.25),-R*Math.sin(2.25));g.closePath();g.fillStyle=fill;g.fill();g.restore()};
    const og=g.createRadialGradient(R*.15,0,R*.15,0,0,R*1.25);og.addColorStop(0,rgba(col,0));og.addColorStop(.55,rgba(col,.45));og.addColorStop(.85,rgba(col,.22));og.addColorStop(1,rgba(col,0));
    drawC(1.18,og);
    const gr=g.createLinearGradient(-R,0,R,0);gr.addColorStop(0,rgba(col,0));gr.addColorStop(.35,rgba(col,.72));gr.addColorStop(.78,core?'rgba(232,208,255,.95)':rgba(col,.88));gr.addColorStop(1,'rgba(255,250,255,.95)');
    drawC(1,gr);
    if(core){const ig=g.createLinearGradient(-R*.3,0,R,0);ig.addColorStop(0,'rgba(255,255,255,0)');ig.addColorStop(.7,'rgba(255,255,255,.65)');ig.addColorStop(1,'rgba(255,255,255,.95)');drawC(.88,ig)}
    g.restore()};
   blade(sp-d*.75,.14);blade(sp-d*.48,.24);blade(sp-d*.22,.42);blade(sp,.95,true);
   for(let i=0;i<7;i++){const ph=(t*.08+hn(i*4.7))%1,ang=sp+i*.9,rr=R*(.7+ph*.75),px=Math.cos(ang)*rr-d*ph*R*1.4,py=Math.sin(ang)*rr*.85;
    softBlob(px,py,3.8*(1-ph)+1,2.2*(1-ph)+.8,'rgba(255,255,255,.9)',rgba(col,.5),rgba(col,0),a*(1-ph)*.85)}}
  else if(L==='fire'){const R=p.h*.52,FP=p.def.pal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'],a=Math.min(1,t/4),fl=1+.08*Math.sin(t*.55);   // Organische Feuer-/Geisterfeuer-Welle
   softBlob(-d*R*.55,0,R*2.5*fl,R*1.45*fl,rgba(FP[1],.28),rgba(FP[2],.12),rgba(FP[2],0),a);
   for(let i=9;i>=0;i--){const u=i/9,cx=-d*u*R*2.35,cy=Math.sin(t*.38+i*1.35)*R*.22*u-u*R*.12,rx=R*(1.12-u*.58)*fl,ry=R*(.84-u*.42)*(1+.12*Math.sin(t*.6+i*2.1));
    softBlob(cx,cy,rx,ry,i<2?FP[0]:FP[1],i<3?FP[1]:FP[2],FP[3],a*Math.pow(1-u,.65)*.82,Math.sin(t*.25+i)*.18)}
   for(let i=0;i<5;i++){const u=i/5,ph=(t*.1+u)%1,tx=-d*(R*.2+ph*R*2.1),ty=(hn(i*5.3)-.5)*R*.85-ph*R*.35,len=R*(.65+.5*(1-ph)),w=R*(.24+.14*(1-ph));
    const lg=g.createLinearGradient(tx+d*len*.4,ty,tx-d*len,ty-len*.28);lg.addColorStop(0,rgba(FP[0],.75));lg.addColorStop(.45,rgba(FP[1],.5));lg.addColorStop(1,rgba(FP[2],0));
    g.globalAlpha=a*Math.sin(ph*Math.PI)*.7;g.fillStyle=lg;g.beginPath();g.moveTo(tx+d*w*.6,ty);g.quadraticCurveTo(tx-d*len*.35,ty-w*1.15,tx-d*len,ty-len*.25+Math.sin(t*.5+i*2)*6);g.quadraticCurveTo(tx-d*len*.35,ty+w*.85,tx+d*w*.6,ty);g.closePath();g.fill()}
   softBlob(d*R*.15,0,R*.62*fl,R*.48*fl,'rgba(255,255,255,.95)',FP[0],rgba(FP[1],0),a*.92);
   for(let i=0;i<8;i++){const ph=(t*.07+hn(i*6.1))%1,ex=-d*(ph*R*2.8-R*.3),ey=(hn(i*2.9)-.5)*R*1.2-ph*R*.55+Math.sin(t*.4+i*2)*5,er=(1.6+hn(i*8.3)*2.6)*(1-ph*.7);
    softBlob(ex,ey,er*2.4,er*1.5,'rgba(255,255,255,.95)',FP[1],rgba(FP[2],0),a*(1-ph)*.85)}}
  else if(L==='orb'){const R=p.h/2*.88,FP=p.def.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],pu=1+.06*Math.sin(t*.28),a=Math.min(1,t/8);   // Energiekugel: lebendige Plasma-/Geisterkugel mit weichen Lichtschleiern
   softBlob(0,0,R*2.15*pu,R*2.15*pu,rgba(FP[1],.3),rgba(FP[2],.14),rgba(FP[2],0),a);
   for(let i=6;i>=1;i--){const u=i/6,tx=-d*u*R*2.3,ty=Math.sin(t*.22+i*1.3)*R*.14*u;
    softBlob(tx,ty,R*(1.05-u*.52),R*(.72-u*.38),rgba(FP[1],.22*(1-u*.5)),rgba(FP[2],.1),rgba(FP[2],0),a)}
   for(let i=0;i<4;i++){const an=t*.09*(i%2?1:-1)+i*1.57,ox=Math.cos(an)*R*.22,oy=Math.sin(an)*R*.22;
    softBlob(ox,oy,R*.82*pu,R*.68*pu,FP[0],FP[1],FP[3],a*.52,an)}
   softBlob(0,0,R*1.02*pu,R*1.02*pu,'rgba(255,255,255,.98)',FP[1],FP[3],a*.95);
   for(let j=0;j<3;j++){g.save();g.rotate(t*.08*(j%2?-1:1)+j*2.09);const rx=R*(.88+.16*j)*pu,ry=R*(.34+.08*j)*pu;
    const rg=g.createLinearGradient(-rx,0,rx,0);rg.addColorStop(0,rgba(FP[1],0));rg.addColorStop(.5,rgba(FP[0],.75));rg.addColorStop(1,rgba(FP[1],0));
    g.globalAlpha=a*.62;g.fillStyle=rg;g.beginPath();g.ellipse(0,0,rx,ry,0,0,6.283);g.fill();g.restore()}
   for(let i=0;i<10;i++){const an=t*.075+i*.628,rr=R*(1.02+.28*Math.sin(t*.16+i*1.7)),sr=2.2+hn(i*3.7)*2.6;
    softBlob(Math.cos(an)*rr,Math.sin(an)*rr,sr*2.4,sr*1.8,'rgba(255,255,255,.95)',FP[1],rgba(FP[2],0),a*(.5+.5*Math.sin(t*.25+i))*.9)}}
  else if(L==='fireshock'){const FP=p.def.pal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'],A=1.15,R=p.h*.64*Math.min(1,.58+t/8*.42)*(1+.05*Math.sin(t*.7)),a=Math.min(1,t/4);   // Solar-Pranke: weiche, strahlende Sonnenfeuer-Druckwelle
   g.scale(d,1);
   softBlob(-R*.2,0,R*1.75,R*1.35,rgba(FP[1],.32),rgba(FP[2],.12),rgba(FP[2],0),a);
   for(let k=3;k>=0;k--){g.save();g.translate(-k*R*.42,0);g.scale(1-k*.1,1-k*.09);g.globalAlpha=a*(k?[0,.42,.24,.12][k]:.95);
    const gr=g.createRadialGradient(0,0,R*.22,0,0,R*1.08);gr.addColorStop(0,FP[3]);gr.addColorStop(.45,FP[2]);gr.addColorStop(.78,FP[1]);gr.addColorStop(.95,FP[0]);gr.addColorStop(1,rgba(FP[0],0));
    g.fillStyle=gr;g.beginPath();g.arc(0,0,R*1.08,-A,A);g.quadraticCurveTo(R*.28,0,R*1.08*Math.cos(A),-R*1.08*Math.sin(A));g.closePath();g.fill();
    if(!k){const cr=g.createRadialGradient(0,0,R*.65,0,0,R*1.05);cr.addColorStop(0,'rgba(255,255,255,0)');cr.addColorStop(.75,'rgba(255,255,255,.85)');cr.addColorStop(1,'rgba(255,255,255,0)');
     g.fillStyle=cr;g.beginPath();g.arc(0,0,R*1.05,-A*.92,A*.92);g.quadraticCurveTo(R*.55,0,R*1.05*Math.cos(A*.92),-R*1.05*Math.sin(A*.92));g.closePath();g.fill()}
    g.restore()}
   for(let i=0;i<9;i++){const ph=(t*.09+hn(i*4.3))%1,ang=(hn(i*7.1)*2-1)*A,rr=R*(.82+ph*.45),px=Math.cos(ang)*rr-ph*R*.9,py=Math.sin(ang)*rr,sr=(1.5+hn(i*2.7)*2.2)*(1-ph*.7);
    softBlob(px,py,sr*2.6,sr*1.4,'rgba(255,255,255,.95)',FP[1],rgba(FP[2],0),a*(1-ph)*.9)}}
  g.restore()}
 projectile(g,p,o){if(p.def.look&&p.def.look!=='ring'){this.look(g,p,o.char.glow||'#fff');return}const col=o.char.glow||'#fff',d=Math.sign(p.vx)||1,t=p.age;g.save();g.globalCompositeOperation='lighter';
  const tr=g.createLinearGradient(p.x+d*10,p.y,p.x-d*135,p.y);tr.addColorStop(0,'#ffffffaa');tr.addColorStop(.25,col+'99');tr.addColorStop(1,'#0000');g.fillStyle=tr;g.beginPath();g.ellipse(p.x-d*54,p.y,78,18+Math.sin(t*.5)*3,0,0,6.283);g.fill();
  const ha=g.createRadialGradient(p.x,p.y,4,p.x,p.y,62);ha.addColorStop(0,col+'66');ha.addColorStop(.5,col+'22');ha.addColorStop(1,'#0000');g.fillStyle=ha;g.beginPath();g.arc(p.x,p.y,62,0,6.283);g.fill();
  const gr=g.createRadialGradient(p.x,p.y,1,p.x,p.y,36);gr.addColorStop(0,'#ffffff');gr.addColorStop(.32,col);gr.addColorStop(1,'#0000');g.fillStyle=gr;g.beginPath();g.arc(p.x,p.y,36,0,6.283);g.fill();g.restore()}
 debugBoxes(g,game){g.save();g.lineWidth=1.5/game.camera.zoom;for(const f of game.fighters){const h=f.hurtbox();g.strokeStyle='#3fff7a';g.strokeRect(h.x,h.y,h.w,h.h);const a=f.activeHitbox();if(a){g.strokeStyle='#ff3a3a';g.strokeRect(a.rect.x,a.rect.y,a.rect.w,a.rect.h)}}
  for(const p of game.projectiles){const r=p.rect();g.strokeStyle='#ff3a3a';g.strokeRect(r.x,r.y,r.w,r.h)}g.restore()}
 debugText(g,game){g.save();g.fillStyle='#fff';g.font='11px monospace';g.textAlign='left';
  game.fighters.forEach((f,i)=>g.fillText(`${f.state} sf:${f.sf} mf:${f.mf} ${f.moveName} y:${Math.round(f.y)} airJ:${f.airJumps} airD:${f.airDashes}`,10,520-i*14));
  const c=game.camera;g.fillText(`cam x:${c.x.toFixed(0)} y:${c.y.toFixed(0)} zoom:${c.zoom.toFixed(2)}`,10,492);g.restore()}
}
// Zeichen-Priorität (höher = weiter vorn): liegend/K.O. hinten < getroffen/blockend < neutral < angreifend. Bei Gleichstand entscheidet die Höhe (y), danach die Reihenfolge P1/P2.
export const drawPri=f=>f.state==='ko'||f.state==='knockdown'?0:(f.state==='hit'||f.state==='airhit'||f.state==='tumble'||f.state==='block')?1:f.state==='attack'?3:2;
