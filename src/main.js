import{Game}from'./core/game.js';
import{TESLA}from'./render/tesla.js';
import{PCB,setPcbMode,pcbPanel}from'./render/pcb.js';
import{teslaPanel}from'./render/tesla.js';
import{uiSetConsoleFx}from'./render/uikit.js';
import{mountPanelFx}from'./render/panelfx.js';
import{Fighter}from'./core/fighter.js';
import{InputBuffer,KeyboardInput,VS1_BUTTONS,VS1_DIRS,VS2_BUTTONS,VS2_DIRS}from'./core/input.js';
import{AIController,AI_LEVELS}from'./core/ai.js';
import{PadNav,menuKey,padLabel}from'./core/gamepad.js';
import{Arcade}from'./core/arcade.js';
import{CHARACTERS,ROSTER}from'./core/characters.js';
import{ovrApplyAll,ovrSuspend}from'./core/overrides.js';
import{MOVE_LIST,charMoves}from'./core/moves.js';
import{SPEED,GFX,GFX_PRESETS,setGfx}from'./core/config.js';
import{weatherAmt,weatherMode}from'./core/weather.js';
import{hudVisible,setHudVisible}from'./core/hudvis.js';
import{openPack,availablePacks,buyPack,LOOT,SHOP,CHAR_SHOP,CHAR_REQ,charReqMet,CARDS,shopCount,buyChar,ownsChar,ownsSkin,ownedStages,sellAdjust,sellCards,sellSelectDupes,sellPreview}from'./core/loot.js';
import{NetClient,netServerUrl,connectPatient}from'./core/netclient.js';
import{NetMatch}from'./core/netmatch.js';
import{NetInput,NET,encInput}from'./core/netplay.js';
import{STAMINA,tuneClamp}from'./core/config.js';
import{NetUi,netMessage}from'./render/netui.js';
import{CloudUi}from'./render/cloudui.js';import{LegalUi}from'./render/legalui.js';
import{cloudOn,cloudUser,cloudLast,cloudSignIn,cloudSignUp,cloudSignOut,cloudSync,cloudBoot,cloudMessage,cloudCheck,cloudGoogleOk,cloudGoogleStart,cloudSubmitScore,cloudStartRun,cloudPushName,cloudFlushScore,cloudBoard,cloudSetName,cloudName}from'./core/cloud.js';
import{loadScores}from'./core/score.js';
import{skinCount,skinName}from'./render/skins.js';
import{THEMES}from'./render/stage.js';
import{hitDealerOpt}from'./render/storyhud.js';
import{ITEMS}from'./core/items.js';
import{hitShopCard,hitShopBack,hitShopBtn,hitShopSel,hitStartSel,startSelRect,shopCardRect,shopCardScreenRect,shopBackRect,shopBtnRect,shopSelRect,boosterRect,coinsRect,lootOpenRect,lootCloseRect,hitPackPick,packPickBox,inR,hitCardGrid,cardFaceAt,hitSellBtn,sellBtnRect,gridGeom,cardGridRect,SHOP_ONLINE_URL,shopOnlineIndex,shopTotal,shopMaxScroll,shopScroll,shopEnsureVisible,shopArrowRects,hitShopArrow,hitStatStrip}from'./render/lootui.js';
import{hitSlotOpen,hitSlotSpin,hitSlotBack,hitSlotBonus,slotOpenRect,slotSpinRect,slotBackRect,slotBonusRect,slotBegin,slotPickBonus}from'./render/slotui.js';
import{endBtnRect}from'./render/hover.js';
import{Renderer}from'./render/renderer.js';
import{CanvasMenu}from'./render/canvasmenu.js';
import{sectionsFromDom,drawPreview,thumbStrip,radioRow}from'./render/domadapter.js';
import{TitleFx}from'./render/titlefx.js';
import{Sound}from'./render/audio.js';
import{loadFonts}from'./render/fonts.js';
import{BANDEROLE_LINKS,hitLink,linkRect,hitCar,hitChapter,hitEdit,hitMode,hitStage,hitVsCar,hitMeleeOpt,carPodRect,editRect,stageRect,vcarPodRect,MELEE_OPTS,MODE_PILL,modeBtnRect,CHAPTER_RECT}from'./render/select.js';
import{studioOpen,studioIsOpen,studioLoadSaved,studioCanvasMenu}from'./render/customstudio.js';
import{BgPanel}from'./render/bgpanel.js';
import{Intro}from'./render/intro.js';
import{ShopClip}from'./render/shopclip.js';
import{MusicStore,MusicPanel}from'./render/musicpanel.js';
import{DevConsole}from'./render/devconsole.js';
import{registerDevCommands}from'./core/devcmds.js';
import{isLocalDev}from'./core/devhost.js';
import{PackOpen}from'./render/packopen.js';
import{TouchPad,toggleFullscreen}from'./render/touchpad.js';
// Einstiegspunkt: Vollbild-Canvas, Eingabe, KI, Game-Loop (fester Schritt) und Pause-Menü (M).
loadFonts();   // eingebettete Schriften registrieren (Canvas + Menü)
const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};   // Auswahl merken (falls Browser-Speicher verfügbar)
let saved=Math.max(0,Math.min(AI_LEVELS.length-1,+load('tf_difficulty',0)||0));
const kb=new KeyboardInput(window),ai=new AIController(saved),aiCpu1=new AIController(saved);
const kbV1=new KeyboardInput(window,VS1_BUTTONS,VS1_DIRS),kbV2=new KeyboardInput(window,VS2_BUTTONS,VS2_DIRS);   // 2-Spieler-Modus: getrennte Tastaturhälften
const clearInputs=()=>{for(const k of[kb,kbV1,kbV2]){k.keys.clear();k.pend.length=0;k.clear();k.syncPad()}};   // syncPad: gehaltene Controller-Tasten (z. B. ✕ zum Bestätigen) lösen nach dem Menü keinen Schlag aus
const p1=new Fighter({char:CHARACTERS[ROSTER[0]],x:340,facing:1,input:kb}),p2=new Fighter({char:CHARACTERS.tiger,x:620,facing:-1,input:ai});
const game=new Game(p1,p2),canvas=$('screen'),renderer=new Renderer(canvas),titleFx=new TitleFx($('titlefx')),arcade=new Arcade(game,p1,p2,ai,aiCpu1);arcade.difficulty=saved;
const menuUi=new CanvasMenu(renderer.hud);   // M-Menü: echter Canvas-Overlay im Design der Charakterwahl
menuUi.onClose=()=>{if(menuIsEditor)cvClick('st-close');else setMenu(false)};
menuUi.onEditor=()=>{setMenu(false);openStudio()};
// Das isolierte UI-Kit kennt das Spiel nicht – Leiterbahn/Tesla werden hier eingehängt.
uiSetConsoleFx((g,box,clip,flip)=>{if(PCB.mode==='tesla')teslaPanel(g,box,clip,[box.x+(box.x+box.w/2>480?0:box.w),box.y+box.h/2]);else pcbPanel(g,box,clip,flip)})
const replayTitle=()=>{titleFx.cv.classList.add('on');titleFx.start()};   // Titelanimation (neu) abspielen – bei Cursorbewegung, sobald sie verschwunden war
let menuOpen=false,speed=SPEED;
// ---- Eigener Hintergrund (Bild/Video): Drag & Drop ins Fenster, Upload-Panel (Knopf links unten, Taste H, Pausenmenü → Optionen). Zeichnen: render/backdrop.js, Einhängepunkte im Renderer. ----
const bgUi=new BgPanel(renderer.bd,{blocked:()=>studioIsOpen()||musicUi.isOpen,onOpen:()=>clearInputs(),onClose:()=>{clearInputs();canvas.focus()}});bgUi.mount();renderer.bd.init();
// ---- Intro-Video (Spielstart): erst Startknopf (Klick/Enter gibt den Ton frei), dann Video + Menümusik; Enter/Esc/Klick überspringt, danach Titelmenü. Währenddessen steht das Spiel still. ----
const intro=new Intro(()=>{clearInputs();canvas.focus();if(start){start.classList.add('go');startAutoOpen()}if(netPendingRoom)setTimeout(()=>{const c=netPendingRoom;netPendingRoom=null;netOpen('start');netAct('join',c)},350)},()=>{sound.unlock();sound.music('menu')},()=>!!(sound.ctx&&sound.ctx.state==='running'));   // Intro vorbei/übersprungen -> H!TisOP-Schriftzug beginnt sich zu schreiben
// ---- Eigene Musik: Playlist für Menü- und Kampfmusik (Panel: Knopf links unten / Taste N / Pausenmenü → Optionen). Dateien liegen in IndexedDB; Wiedergabe: Sound.setPlaylist ----
const musicStore=new MusicStore();
const applyPl=k=>sound.setPlaylist(k,musicStore.items(k),musicStore.on[k],musicStore.shuf[k]);
const musicUi=new MusicPanel(musicStore,{onOpen:()=>clearInputs(),onClose:()=>{clearInputs();canvas.focus()},onChange:applyPl,now:k=>sound.plNow(k)});musicUi.mount();
const legalUi=new LegalUi({onOpen:()=>clearInputs(),onClose:()=>{clearInputs();canvas.focus()}});legalUi.mount();   // AGB- und Datenschutz-Fenster (Knöpfe unten links/rechts im Titelmenü)
musicStore.init().then(()=>{for(const k of['menu','fight'])applyPl(k);musicUi.refresh()});
// ---- Entwicklerkonsole (Strg+Alt+D): Eingabezeile + Ausgabebereich, Befehle per devUi.add(). Nicht im Intro, Online-Kampf, Pausenmenü oder bei offenem Panel. Offen = Kampf pausiert. ----
const _localHost=isLocalDev();   // Dev-Werkzeuge nur lokal (Entwicklung/Test), nicht auf dem öffentlichen Host
const devUi=new DevConsole({deny:()=>!!netMatch,blocked:()=>intro.active||shopClip.active||menuOpen||!!netMatch||studioIsOpen()||bgUi.isOpen||musicUi.isOpen||netUi.isOpen||legalUi.isOpen,onOpen:()=>clearInputs(),onClose:()=>{clearInputs();canvas.focus()}});if(_localHost){registerDevCommands(devUi,{game,arcade});devUi.mount()}
// ---- Sound: Lautstärke/Stumm gemerkt; Audio startet erst nach der ersten Tasten-/Klick-Geste (Browser-Regel) ----
game.stamPref=load('tf_stam',STAMINA.on?'1':'0')==='1';   // Ausdauer-System: Menü-Schalter (Optionen), gemerkt in localStorage tf_stam
const sound=new Sound();game.audio=sound;sound.setVolume(+load('tf_volume',.7));sound.setMuted(load('tf_mute','0')==='1');
for(const ev of['keydown','pointerdown'])addEventListener(ev,()=>sound.unlock());
document.addEventListener('visibilitychange',()=>{if(document.hidden)sound.suspend();else sound.resume()});   // Tab im Hintergrund: Ton aus
const musicFor=()=>arcade.state==='select'?'menu':'fight';   // Auswahlmenüs (Charakter/Stage/Editor) = Menü-Track, alles andere (Kampf, Zwischenscreens) = Kampf-Track
// ---- Grafik: 'auto' | 0 Niedrig | 1 Mittel | 2 Hoch (gemerkt in localStorage tf_gfx). Auto startet auf Hoch und schaltet bei dauerhaft niedriger Bildrate herunter. ----
let gfxMode=load('tf_gfx','auto');if(gfxMode!=='auto'&&!(+gfxMode>=0&&+gfxMode<=2))gfxMode='auto';
const keepBloom=()=>{if(gfxMode==='auto')GFX.bloom=GFX_PRESETS[2].bloom};   // Auto-Qualität darf das Bild nicht „abdunkeln“: Bloom (Leuchten) bleibt auf Hoch, nur Auflösung/Effekte sinken
const applyGfx=()=>{setGfx(gfxMode==='auto'?GFX.level:+gfxMode);keepBloom();renderer.applyGfx();resize()};
// ---- Canvas immer scharf: interne Auflösung folgt der Fenstergröße (max. 3200 px breit) ----
// Sichtbare Fläche als CSS-Variablen: auf dem Handy ist 100vh die Höhe OHNE Browserleiste -> Bild wäre bei sichtbarer Leiste zu groß und oben/unten abgeschnitten.
// innerWidth/innerHeight ist immer genau das, was man sieht (mit oder ohne Leiste, im Vollbild, nach dem Drehen).
const syncView=()=>{try{const s=document.documentElement.style;s.setProperty('--app-w',window.innerWidth+'px');s.setProperty('--app-h',window.innerHeight+'px')}catch(e){}};
function resize(){syncView();const dpr=Math.min(GFX.dpr,window.devicePixelRatio||1);const w=Math.max(960,Math.min(GFX.maxW,Math.round((canvas.clientWidth||1920)*dpr)));
 renderer.resize(w,Math.round(w*9/16))}
window.addEventListener('resize',resize);if(gfxMode!=='auto')setGfx(+gfxMode);renderer.applyGfx();resize();
// Drehen / Vollbild an- und ausschalten: Browser melden die neue Größe oft erst etwas später -> zweimal nachziehen (sofort + nach der Animation)
for(const ev of['orientationchange','fullscreenchange','webkitfullscreenchange'])window.addEventListener(ev,()=>{resize();setTimeout(resize,150);setTimeout(resize,500)});   // fullscreenchange feuert am document und bubbelt bis window
if(window.visualViewport)window.visualViewport.addEventListener('resize',resize);
// ---- Menü ----
 const menu=$('menu'),tabs=[...document.querySelectorAll('.tabs button')],names=tabs.map(b=>b.dataset.tab);let tab=0;
 // Saphirglas-Menü: Leiterbahn-Overlay (SVG) im Panel – gemeinsam mit dem Editor (render/panelfx.js).
 const menuPanel=menu&&menu.querySelector('.panel'),menuPcbBase=$('menuPcbBase'),menuPcbGlow=$('menuPcbGlow');
 const menuFx=mountPanelFx(menu,menuPanel,menuPcbBase,menuPcbGlow,{hidden:()=>menu.classList.contains('hidden')});
 const menuPcbBuild=()=>menuFx.draw(),menuPcbPlace=(x,y)=>menuFx.place(x,y);
const ml=$('movelist');const _hx=t=>String(t==null?'':t).replace(/[&<>"'`]/g,c=>'&#'+c.charCodeAt(0)+';');   // HTML-Escape: Namen/Moves aus Custom-/Community-Daten sind nicht vertrauenswürdig
const row=r=>`<tr><td class="mv">${_hx(r[0])}</td><td class="key">${_hx(r[1])}</td><td class="note">${_hx(r[2])}</td></tr>`;
const fillMoves=()=>{if(!ml)return;const c=p1.char;ml.innerHTML=`<tr><td colspan="3" class="mv">${_hx(c.name)} – Stärken: ${_hx(c.pros||'')} · Schwächen: ${_hx(c.cons||'')}</td></tr>`+charMoves(c).map(row).join('')+MOVE_LIST.map(row).join('')};fillMoves();
const cvGet=id=>{const e=$(id);return e?(e.type==='checkbox'?e.checked:e.value):''};
const cvSet=(id,v,ev)=>{const e=$(id);if(!e)return;if(e.type==='checkbox')e.checked=!!v;else e.value=String(v);e.dispatchEvent(new Event(ev||'change',{bubbles:true}))};
const cvOn=id=>{const e=$(id);return !!(e&&e.classList.contains('on'))};
const cvClick=id=>{const e=$(id);if(e)e.click()};
const cvToggle=(id,onText,offText)=>({type:'toggle',get:()=>cvOn(id),set:()=>cvClick(id),onText,offText});
const cvRange=(id,min,max,step,fmtText)=>({type:'range',min,max,step,get:()=>+cvGet(id),set:v=>cvSet(id,v,'input'),text:fmtText||(v=>String(v))});
const cvSelect=(id,opts)=>({type:'select',options:opts,get:()=>cvGet(id),set:v=>cvSet(id,v)});
const cvAction=(label,fn,col)=>({type:'action',label,button:label,fn,col});
let menuIsEditor=false,editorUi=null;
function buildMenuSections(){
 const sel=(v,n)=>({v,n}),diff=[sel('0','Leicht'),sel('1','Normal'),sel('2','Hart'),sel('3','Alptraum')];
 const gfx=[sel('auto','Auto'),sel('2','Hoch'),sel('1','Mittel'),sel('0','Niedrig')];
 const wx=[sel('leaves','Blätter'),sel('rain','Regen'),sel('fog','Nebel'),sel('both','Blätter + Regen'),sel('rainfog','Regen + Nebel'),sel('all','Alles'),sel('random','Zufällig')];
 const moves=charMoves(p1.char).concat(MOVE_LIST).slice(0,22).map(m=>({type:'info',label:m[0],text:(m[1]||'')+(m[2]?'  ·  '+m[2]:'')}));
 menuUi.setSections([
  {name:'Steuerung & Moves',rows:[
   {title:'Steuerung'},
   {type:'info',label:'Bewegen',text:'A / D  oder  ← →'},{type:'info',label:'Springen (2× = Doppelsprung)',text:'W / Space / ↑'},
   {type:'info',label:'Ducken / Block',text:'S  ·  zurück halten'},{type:'info',label:'Light / Medium / Heavy',text:'J  K  L'},
   {type:'info',label:'Special / Hyper / Dash',text:'U  I  O  (oder Doppeltipp ←/→)'},
   {type:'info',label:'Verschnaufen',text:'P / Shift'},{type:'info',label:'Menü / Vollbild',text:'M  F'},
   {type:'info',label:'2 Spieler – P1',text:'WASD + G H J / T Y B'},{type:'info',label:'2 Spieler – P2',text:'Pfeile + K L ; / I O P'},
   {type:'info',label:'Controller',text:'Stick · ✕ ▢ △ ○ · R1 Hyper · L1/R2 Dash'},
   {type:'info',label:'Alternative Tasten',text:'Z X C V B N = J K L U I O'},
   {title:'Move-Liste'},...moves]},
  {name:'Gameplay',rows:[
   {title:'Spiel'},{label:'Schwierigkeit (Gegner-KI)',...cvSelect('difficulty',diff)},
   {label:'Spieltempo',...cvRange('speed',1,2.2,.1,v=>+(+v).toFixed(1)+'×')},
   {label:'HUD im Kampf',...cvToggle('btn-hud','AN','AUS')},
   {title:'Ausdauer'},{label:'Ausdauer-System',...cvToggle('btn-stam','AN','AUS')},
   {label:'Regeneration',...cvRange('stam-regen',.25,3,.05,v=>+(+v).toFixed(2)+'×')},
   {label:'Pause vor Regeneration',...cvRange('stam-delay',0,3,.05,v=>+(+v).toFixed(2)+'×')},
   {label:'Pause nach Erschöpfung',...cvRange('stam-empty',0,3,.05,v=>+(+v).toFixed(2)+'×')},
   {label:'Verschnaufen – HP',...cvRange('rest-regen',.25,3,.05,v=>+(+v).toFixed(2)+'×')},
   {label:'Regler zurücksetzen',...cvAction('Standard',()=>cvClick('btn-stam-reset'),'#b98bff')}]},
  {name:'Grafik, Sound & Inhalte',rows:[
   {title:'Darstellung'},{label:'Grafik',...cvSelect('gfx',gfx)},
   {label:'Hintergrund-Effekt',type:'toggle',get:()=>PCB.mode==='pcb',set:()=>cvClick(PCB.mode==='pcb'?'fx-tesla':'fx-pcb'),onText:'LEITERBAHN',offText:'TESLA'},
   {label:'Leiterbahn-Leuchtradius',...cvRange('pcb-radius',90,300,5,v=>Math.round(v)+'px')},
   {label:'Leiterbahn-Leuchtstärke',...cvRange('pcb-strength',0,200,5,v=>Math.round(v)+'%')},
   {label:'Hintergrundhelligkeit',...cvRange('bgbright',50,150,5,v=>Math.round(v)+'%')},
   {label:'Mond-Leuchtfarbe',type:'action',button:'FARBE',fn:()=>cvClick('mooncol'),col:'#ffd45a'},
   {label:'Mond-Leuchtkraft',...cvRange('moonglow',0,250,5,v=>Math.round(v)+'%')},
   {title:'Wetter'},{label:'Wetter',...cvSelect('weather',wx)},
   {label:'Blättermenge',...cvRange('wxleaves',0,200,10,v=>Math.round(v)+'%')},
   {label:'Regenmenge',...cvRange('wxrain',0,200,10,v=>Math.round(v)+'%')},
   {label:'Nebeldichte',...cvRange('wxfog',0,200,10,v=>Math.round(v)+'%')},
   {title:'Sound'},{label:'Sound',...cvToggle('btn-mute','AN','STUMM')},
   {label:'Lautstärke',...cvRange('volume',0,1,.05,v=>Math.round(v*100)+'%')},
   {label:'Musik',...cvToggle('btn-music','AN','AUS')},
   {label:'Musik-Lautstärke',...cvRange('musicvol',0,2,.05,v=>Math.round(v*100)+'%')},
   {title:'Sitzung'},{label:'Stage neu starten',...cvAction('Neustart',()=>cvClick('btn-restart'),'#b98bff')},
   {label:'Zur Charakterwahl',...cvAction('Charakterwahl',()=>cvClick('btn-select'),'#b98bff')},
   {title:'Inhalte'},{label:'Eigener Hintergrund',...cvAction('Verwalten',()=>cvClick('btn-bg'),'#b98bff')},
   {label:'Eigene Musik',...cvAction('Verwalten',()=>cvClick('btn-playlist'),'#b98bff')},
   {label:'Konto & Cloud',...cvAction('Öffnen',()=>cvClick('btn-cloud'),'#ffd45a')}]}
 ],'H!TISOP  /  OPTIONEN');
}
function menuNav(e){
 const k=e.code;
 if(menuIsEditor&&(k==='Escape'||k==='KeyM')){cvClick('st-close');e.preventDefault();return true}
 if(k==='Escape'||k==='KeyM'){setMenu(false);return true}
<<<<<<< HEAD
 if(k==='Tab'){if(menuIsEditor)menuUi.tab(e.shiftKey?-1:1);else showTab(tab+1);return true}
 if(k==='KeyE'&&!menuIsEditor&&menuUi.onEditor){menuUi.onEditor();return true}
=======
 if(k==='Tab'){if(menuIsEditor)menuUi.tab(e.shiftKey?-1:1);else showTab(tab+1);return true}   // Editor hat eigene Reiter (5), das M-Menü seine eigenen
>>>>>>> origin/main
 if(k==='ArrowUp'||k==='KeyW'){menuUi.move(-1);return true}
 if(k==='ArrowDown'||k==='KeyS'){menuUi.move(1);return true}
 if(k==='ArrowLeft'||k==='KeyA'){menuUi.horiz(-1);return true}
 if(k==='ArrowRight'||k==='KeyD'){menuUi.horiz(1);return true}
 if(k==='Enter'||k==='Space'||k==='KeyJ'){menuUi.activate();return true}
 return false;
}
function showTab(i){tab=(i+names.length)%names.length;menuUi.section=tab}
tabs.forEach((b,i)=>b.onclick=()=>showTab(i));showTab(0);
let padFocus=null;   // vom Controller markiertes Element im Pausenmenü
function setMenu(open){hudShow();if(open){buildMenuSections();stamShow();tuneUi()}menuUi.show(open);menuOpen=open;
 menu.style.zIndex=open&&startOpen?'45':'';const rr=$('btn-restart'),rw=rr&&rr.parentNode;if(rw)rw.style.display=open&&startOpen?'none':'';   // Startseite: Menü liegt über dem Startmenü (z-index 40), „Stage neu starten“ ergibt dort keinen Sinn
 clearInputs();if(!open)canvas.focus()}
const fs=toggleFullscreen;   // F-Taste / Doppelklick: robust (webkit-Präfix, Querformat sperren) – Implementierung in render/touchpad.js
canvas.addEventListener('dblclick',fs);
const on=(id,fn)=>{const e=$(id);if(e)e.onclick=()=>fn(e)};
on('btn-resume',()=>setMenu(false));
on('btn-debug',e=>{game.debug=!game.debug;e.textContent=game.debug?'An':'Aus';e.classList.toggle('on',game.debug)});
// Hintergrund-Effekt in der Combatant Bay / Subject-Data-Konsole: beim Laden immer Leiterbahn, im Menü auf Tesla umschaltbar.
// Die beiden Regler (Leuchtradius/Leuchtstärke) wirken nur auf die Leiterbahn und werden wie die anderen Optionen gemerkt.
const fxPcb=$('fx-pcb'),fxTesla=$('fx-tesla');
const pcbRadius=$('pcb-radius'),pcbRadiusVal=$('pcb-radius-val'),pcbStrength=$('pcb-strength'),pcbStrengthVal=$('pcb-strength-val');
const pcbRadiusRow=$('pcb-radius-row'),pcbStrengthRow=$('pcb-strength-row');
{const r=+load('tf_pcb_radius','175'),s=+load('tf_pcb_strength','100');   // gemerkte Werte, mit Clamp gegen ungültige/local manipulierte Werte
 if(isFinite(r))PCB.glowRadius=Math.max(90,Math.min(300,r));
 if(isFinite(s))PCB.glowStrength=Math.max(0,Math.min(200,s))/100}
const menuPcbVars=()=>{if(!menuPanel)return;const s=Math.max(0,Math.min(2,PCB.glowStrength));
 menuPanel.style.setProperty('--menu-glow-r',Math.round(PCB.glowRadius)+'px');
 menuPanel.style.setProperty('--menu-glow-s',String(s));
 menuPanel.style.setProperty('--menu-glow-o',String(Math.min(1,s)))};
const pcbUi=()=>{
 if(pcbRadius)pcbRadius.value=String(PCB.glowRadius);
 if(pcbRadiusVal)pcbRadiusVal.textContent=Math.round(PCB.glowRadius)+'px';
 if(pcbStrength)pcbStrength.value=String(Math.round(PCB.glowStrength*100));
 if(pcbStrengthVal)pcbStrengthVal.textContent=Math.round(PCB.glowStrength*100)+'%';
 const on=PCB.mode==='pcb';
 for(const e of[pcbRadius,pcbStrength])if(e)e.disabled=!on;
 for(const e of[pcbRadiusRow,pcbStrengthRow])if(e)e.classList.toggle('off',!on);
 menuPcbVars()};
const fxShow=()=>{const pcb=PCB.mode==='pcb';if(fxPcb){fxPcb.classList.toggle('on',pcb);fxPcb.setAttribute('aria-pressed',String(pcb))}if(fxTesla){fxTesla.classList.toggle('on',!pcb);fxTesla.setAttribute('aria-pressed',String(!pcb))}pcbUi()};
const fxSet=m=>{setPcbMode(m);fxShow()};
if(fxPcb)fxPcb.onclick=()=>fxSet('pcb');
if(fxTesla)fxTesla.onclick=()=>fxSet('tesla');
if(pcbRadius)pcbRadius.oninput=()=>{PCB.glowRadius=+pcbRadius.value;save('tf_pcb_radius',pcbRadius.value);if(pcbRadiusVal)pcbRadiusVal.textContent=pcbRadius.value+'px';menuPcbVars()};
if(pcbStrength)pcbStrength.oninput=()=>{PCB.glowStrength=+pcbStrength.value/100;save('tf_pcb_strength',pcbStrength.value);if(pcbStrengthVal)pcbStrengthVal.textContent=pcbStrength.value+'%';menuPcbVars()};
fxShow();
on('btn-meter',()=>{p1.meter=300});
// Ausdauer-Schalter (Optionen). Online (netMatch) bestimmt der Gastgeber für beide -> Schalter gesperrt und zeigt nur den aktuellen Wert.
function stamShow(){const b=$('btn-stam');if(!b)return;const net=!!netMatch,v=net?game.stamOn:game.stamPref;b.textContent=(v?'An':'Aus')+(net?' (Gastgeber)':'');b.classList.toggle('on',!!v);b.disabled=net}
function hudShow(){const b=$('btn-hud');if(!b)return;b.textContent=hudVisible()?'An':'Aus';b.classList.toggle('on',hudVisible())}
setHudVisible(hudVisible());   // body-Klasse hud-off passend setzen
on('btn-hud',()=>{setHudVisible(!hudVisible());hudShow()});
on('btn-stam',()=>{if(netMatch)return;game.stamPref=!game.stamPref;save('tf_stam',game.stamPref?'1':'0');stamShow()});
// Regler (Optionen): Faktoren auf Ausdauer-Regeneration, Pausen (Delay) und Verschnaufen-Tempo. Gespeichert in localStorage tf_stamtune; online gelten die Werte des Gastgebers (Regler gesperrt).
const TUNE_ROWS=[['regen','stam-regen'],['delay','stam-delay'],['empty','stam-empty'],['rest','rest-regen']];
try{const t=JSON.parse(load('tf_stamtune','{}')||'{}');for(const[k]of TUNE_ROWS)game.tunePref[k]=tuneClamp(k,t[k]===undefined?1:t[k])}catch(e){}
function tuneUi(){const net=!!netMatch,src=net?game.stamTune:game.tunePref;for(const[k,id]of TUNE_ROWS){const e=$(id);if(!e)continue;e.value=src[k];e.disabled=net;const l=$(id+'-val');if(l)l.textContent=src[k].toFixed(2)+'×'}const r=$('btn-stam-reset');if(r)r.disabled=net}
for(const[k,id]of TUNE_ROWS){const e=$(id);if(e)e.oninput=()=>{if(netMatch)return;game.tunePref[k]=tuneClamp(k,e.value);save('tf_stamtune',JSON.stringify(game.tunePref));tuneUi()}}
on('btn-stam-reset',()=>{if(netMatch)return;for(const[k]of TUNE_ROWS)game.tunePref[k]=1;save('tf_stamtune',JSON.stringify(game.tunePref));tuneUi()});
on('btn-restart',()=>{if(arcade.pvp&&arcade.state!=='select')arcade.rematchVs();else game.rematch();setMenu(false)});
on('btn-select',()=>{arcade.toSelect();setMenu(false)});
on('btn-studio',()=>{arcade.toSelect();setMenu(false);arcade.cursor=CI();openStudio()});
on('btn-bg',()=>bgUi.open());
on('btn-playlist',()=>musicUi.open());
on('btn-cloud',()=>cloudOpen());
// ---- Startseite: Spielmodus vor dem ersten Kampf wählen (Arcade / Story / 2 Spieler / Melee) ----
const startEl=$('start');const start=startEl&&startEl.nodeType===1?startEl:null;let startOpen=!!start,startI=0;
const START_MODES=['arcade','story','versus','melee','online','board'];
const startPick=d=>{startI=(startI+d+START_MODES.length)%START_MODES.length;start.querySelectorAll('[data-mode]').forEach((b,i)=>b.classList.toggle('on',i===startI))};
const startGo=()=>{startMode(START_MODES[startI])};
const startMode=(m)=>{if(m==='online'){netOpen('start');return}if(m==='board'){cloudOpen('board');return}arcade.setMode(m);startOpen=false;start.classList.add('hidden');canvas.focus();save('tf_startmode',m)};
// Titelmenü einklappen (freie Sicht auf den Demokampf): beim Betreten minimiert, nach ~2 s fährt es als Hologramm aus; V / Knopf schaltet um
// Cursor gekoppelt: 2 s ohne Mausbewegung -> Menü klappt ein, Bewegung -> klappt wieder aus. Manuell eingeklappt (V/Knopf) bleibt es zu, bis man es selbst wieder öffnet.
let startMinT=0,startIdleT=0,startPinned=false;
const startIdleArm=()=>{clearTimeout(startIdleT);if(start&&startOpen&&!startPinned)startIdleT=setTimeout(()=>{if(startOpen&&!startPinned)startMin(true)},2000)};
const startMin=on=>{if(!start)return;clearTimeout(startMinT);clearTimeout(startIdleT);if(!on)startPinned=false;start.classList.toggle('min',on);if(!on)startIdleArm()};
const startManual=()=>{const m=!startIsMin();startMin(m);startPinned=m};
let startQuiet=0;
const toStart=()=>{if(!start)return false;clearInputs();startOpen=true;start.classList.remove('hidden');startAutoOpen();canvas.focus();return true};   // zurück zur Startseite (Demokampf), z. B. vom „STARTSEITE“-Knopf der Charakterwahl
const startAutoOpen=()=>{curShow();startMin(true);startQuiet=performance.now()+700};   // Titelmenü bleibt eingeklappt (freie Sicht auf den Demokampf), bis die Maus bewegt wird (oder eine Taste / V gedrückt wird)
const startIsMin=()=>!!start&&start.classList.contains('min');

// Mauszeiger selbst: 2 s ohne Bewegung unsichtbar, bei Bewegung wieder sichtbar (nur im Titelmenü)
// Gilt jetzt in ALLEN Menüs (Titel, Charakter-/Stage-Wahl, Shop/Booster, Game Over / Sieg, Pause, Panels): Zeiger sichtbar bei Bewegung, nach 2 s Ruhe weg. Im Kampf bleibt er aus.
let startCurT=0,curWas=false,mouseL=null,endHot=-1;
const panelsOpen=()=>studioIsOpen()||bgUi.isOpen||musicUi.isOpen||netUi.isOpen||cloudUi.isOpen||legalUi.isOpen||devUi.isOpen;
const menuish=()=>!intro.active&&(startOpen||menuOpen||panelsOpen()||renderer.lootUi.open||(arcade.state!=='fight'&&!renderer.sel.launching));
const curShow=()=>{const b=document.body,m=menuish();b.classList.remove('nocur');if(m)b.classList.add('curon');clearTimeout(startCurT);if(m)startCurT=setTimeout(()=>{if(menuish())b.classList.add('nocur')},2000)};
window.addEventListener('mousemove',e=>{if(Math.abs(e.movementX||0)+Math.abs(e.movementY||0)<3)return;curShow();if(start&&startOpen&&!intro.active){if(startIsMin()){if(!startPinned&&performance.now()>startQuiet)startMin(false)}else startIdleArm()}});   // Mausbewegung während des Intros / direkt danach (Klick zum Überspringen) klappt das Menü nicht auf
window.addEventListener('mousedown',()=>{if(menuish())curShow()});
if(start){start.querySelectorAll('[data-mode]').forEach((b,i)=>{b.onclick=()=>{startI=i;startGo()}});const sm=load('tf_startmode','arcade');startI=START_MODES.indexOf(sm);if(startI<0)startI=0;startPick(0)}
// ---- Demokampf im Hintergrund der Startseite (KI vs KI, Albtraum-Stufe, variierende Matchups) ----
// Runde 1 des allerersten Demokampfs: H!T zeigt eine echte One-Combo-Show (10er-Combo -> Hyper-Spezial -> Blitz-Hochwurf -> H!T springt hinterher -> Luft-K.O.).
class DemoShowInput extends InputBuffer{
 constructor(){super();this.cd=0;this.finUsed=false}
 tick(me,opp,dg){
  const fz=dg.hitstop>0||dg.superFlash>0;
  if(dg.phase!=='fight'||opp.state==='ko'||opp.hp<=0){this.feed(0,0,[],fz);return}
  if(fz){this.feed(0,0,[],true);return}
  if(this.cd>0)this.cd--;
  const fwd=opp.x>=me.x?1:-1,dist=Math.abs(opp.x-me.x);let dx=0,dy=0;const pr=[];
  // Phase 2: 10er-Combo voll -> Hyper-Spezial-Finisher auslösen
  if(!this.finUsed&&me.finisherReady(dg)&&(me.grounded||(me.state==='attack'&&me.contact))){
   pr.push('SUP');this.finUsed=true;this.cd=6;this.feed(0,0,pr,false);return}
  if(me.state==='attack'&&me.moveName==='finisher'){this.feed(0,0,[],false);return}
  // Phase 3: Gegner fliegt vom Blitz hoch in die Luft -> H!T springt hinterher und macht ihn in der Luft fertig!
  if(this.finUsed){
   if(me.state==='attack'&&me.contact&&this.cd<=0){const mn=me.moveName;this.cd=2;
    if(mn==='jL')pr.push('M');
    else if(mn==='jM'){if(opp.relaunch<1&&me.airJumps>0){dy=-1;pr.push('H')}else pr.push('H')}
    else if(mn==='j8H'){dx=fwd;dy=-1;pr.push('UP')}
    else if(mn==='5L')pr.push('M');else if(mn==='5M'||mn==='2M'){dy=1;pr.push('H')}else if(mn==='2H'){dx=fwd;dy=-1;pr.push('UP')}}
   else if(!me.grounded&&!me.move&&this.cd<=0){dx=dist>55?fwd:0;
    if(dist<125&&Math.abs(opp.y-me.y)<105&&fwd===me.facing){pr.push('L');this.cd=3}
    else if(opp.y<me.y-70&&me.airJumps>0&&me.vy>-4){dx=dist>55?fwd:0;dy=-1;pr.push('UP');this.cd=4}
    else if(dist>220&&me.airDashes>0&&opp.vx*fwd>=0){dx=fwd;pr.push('DASH');this.cd=5}}
   else if(me.grounded&&!me.move){
    if(!opp.grounded&&opp.state==='airhit'){
     if(dist<250){dx=dist>80?fwd:0;dy=-1;pr.push('UP');this.cd=5}
     else{dx=fwd;if(dist>245&&me.state!=='dash')pr.push('DASH')}}
    else{if(dist>85){dx=fwd;if(dist>140&&me.state!=='dash')pr.push('DASH')}else{pr.push('L');this.cd=3}}}
   this.feed(dx,dy,pr,false);return}
  // Phase 1: Echte 10er-Combo (5L -> 2L -> 5M -> 2H -> Super-Jump -> jL -> jM -> j8H -> Doppelsprung -> jL -> jM -> jH)
  if(me.state==='attack'&&me.contact&&this.cd<=0){const mn=me.moveName;this.cd=2;
   if(mn==='5L'){dy=1;pr.push('L')}else if(mn==='2L')pr.push('M');else if(mn==='5M'){dy=1;pr.push('H')}
   else if(mn==='2H'){dx=fwd;dy=-1;pr.push('UP')}else if(mn==='jL')pr.push('M');
   else if(mn==='jM'){if(opp.relaunch<1){dy=-1;pr.push('H')}else pr.push('H')}
   else if(mn==='j8H'){dx=fwd;dy=-1;pr.push('UP')}}
  else if(!me.grounded&&!me.move&&this.cd<=0){dx=fwd;if(dist<135&&Math.abs(opp.y-me.y)<120){pr.push('L');this.cd=3}}
  else if(me.grounded&&!me.move){if(dist>78){dx=fwd;if(dist>130&&me.state!=='dash')pr.push('DASH')}else{pr.push('L');this.cd=3}}
  this.feed(dx,dy,pr,false)}}
class DemoShowFoe extends InputBuffer{
 tick(me,opp,dg){
  const fz=dg.hitstop>0||dg.superFlash>0;
  if(dg.phase!=='fight'||fz){this.feed(0,0,[],fz);return}
  const fwd=opp.x>=me.x?1:-1,dist=Math.abs(opp.x-me.x);
  this.feed(dist>115?fwd:0,0,[],false)}}
class DemoFight{
 constructor(){this.matchNum=0;this.game=this.newGame();this.t=0;}
 newGame(){
  const first=this.matchNum++===0;
  const ids=ROSTER.slice();
  const a=first&&CHARACTERS.tiger?'tiger':ids[Math.floor(Math.random()*ids.length)];
  const others=ids.filter(id=>id!==a);
  const b=others.length?others[Math.floor(Math.random()*others.length)]:a;
  const show=first&&a==='tiger';
  const ai1=show?new DemoShowInput():new AIController(AI_LEVELS.length-1);
  const ai2=show?new DemoShowFoe():new AIController(AI_LEVELS.length-1);
  const p1=new Fighter({char:CHARACTERS[a],x:show?45:340,facing:1,input:ai1});
  const p2=new Fighter({char:CHARACTERS[b],x:show?195:620,facing:-1,input:ai2});
  const dg=new Game(p1,p2);dg.stageIndex=0;dg.audio=sound;   // Kampf-Sounds auch in der Startseiten-Demo hörbar
  dg.stamPref=game.stamPref;   // Ausdauer-Regeln gelten auch im Demokampf (folgt dem Menü-Schalter Optionen -> Ausdauer; die KI spielt damit vor)
  this.showcase=show;this.fightT=0;
  return dg;
 }
 step(){
  const dg=this.game;
  dg.step();this.t++;
  if(this.showcase){
   if(dg.phase==='fight')this.fightT++;
   // Nach Runde 1 (oder Sicherheitslimit) nahtlos auf normale Albtraum-KI + Standard-Startpositionen für Runde 2 umschalten
   if(dg.round>1||dg.phase==='ko'||dg.phase==='result'||this.fightT>750){
    dg.p1.startX=340;dg.p2.startX=620;
    dg.p1.input=new AIController(AI_LEVELS.length-1);dg.p2.input=new AIController(AI_LEVELS.length-1);
    this.showcase=false;}}
  if(dg.phase==='match'&&dg.pf>330){this.game=this.newGame();this.t=0;}
 }
}
const demo=start?new DemoFight():null;
const diff=$('difficulty');const setDiff=d=>{arcade.setDifficulty(d);save('tf_difficulty',String(arcade.difficulty));if(diff)diff.value=String(arcade.difficulty)};
if(diff){diff.value=String(arcade.difficulty);diff.onchange=()=>setDiff(+diff.value)}
const vol=$('volume'),mute=$('btn-mute');
if(vol){vol.value=String(sound.vol);vol.oninput=()=>{sound.setVolume(+vol.value);save('tf_volume',String(sound.vol))}}
const showMute=()=>{if(mute){mute.textContent=sound.muted?'Stumm':'An';mute.classList.toggle('on',!sound.muted)}};showMute();
if(mute)mute.onclick=()=>{sound.setMuted(!sound.muted);save('tf_mute',sound.muted?'1':'0');showMute()};
// Musik getrennt von den Effekten: Schalter (tf_music_mute) + Regler (tf_music_vol), gemerkt in localStorage
sound.setMusicVolume(+load('tf_music_vol',1));sound.setMusicMuted(load('tf_music_mute','0')==='1');
const mvol=$('musicvol'),mmute=$('btn-music');
if(mvol){mvol.value=String(sound.mvol);mvol.oninput=()=>{sound.setMusicVolume(+mvol.value);save('tf_music_vol',String(sound.mvol))}}
const showMusic=()=>{if(mmute){mmute.textContent=sound.mmuted?'Aus':'An';mmute.classList.toggle('on',!sound.mmuted)}};showMusic();
if(mmute)mmute.onclick=()=>{sound.setMusicMuted(!sound.mmuted);save('tf_music_mute',sound.mmuted?'1':'0');showMusic()};
const gsel=$('gfx');if(gsel){gsel.value=String(gfxMode);gsel.onchange=()=>{gfxMode=gsel.value;save('tf_gfx',gfxMode);if(gfxMode==='auto')setGfx(2);autoT=0;applyGfx()}}
const wsel=$('weather');{const wm=weatherMode(load('tf_weather','all'));renderer.setWeather(wm);if(wsel){wsel.value=wm;wsel.onchange=()=>{save('tf_weather',weatherMode(wsel.value));renderer.setWeather(wsel.value)}}}   // Wetter: Blätter / Regen / Beides / Zufällig, gemerkt in localStorage tf_weather
for(const k of['leaves','rain','fog']){const el=$('wx'+k),lb=$(k+'val');if(!el)continue;const v=Math.round(weatherAmt(load('tf_wx_'+k,k==='fog'?'2':'1'))*100);el.value=String(v);if(lb)lb.textContent=v+'%';renderer.setWeatherAmt(k,v/100);el.oninput=()=>{const p=+el.value;if(lb)lb.textContent=p+'%';renderer.setWeatherAmt(k,p/100);save('tf_wx_'+k,String(p/100))}}   // Regler Blättermenge / Regenmenge / Nebeldichte (0–200 %, gemerkt in tf_wx_*)
{const bb=$('bgbright'),bl=$('bgbrval');if(bb){const v=Math.round((renderer.bd.opts.bright==null?1:renderer.bd.opts.bright)*100);bb.value=String(v);if(bl)bl.textContent=v+'%';bb.oninput=()=>{renderer.bd.setOpt('bright',bb.value/100);if(bl)bl.textContent=bb.value+'%'}}}   // Hintergrundhelligkeit
{const mc=$('mooncol'),mg=$('moonglow'),ml=$('moonglowval');
 const sc=load('tf_moon_col','#c8e6ff'),sg=Math.max(0,Math.min(2.5,+load('tf_moon_glow','1')));
 renderer.sky.setMoon(sc,sg);
 if(mc){mc.value=renderer.sky.moonCol;mc.oninput=()=>{renderer.sky.setMoon(mc.value,null);save('tf_moon_col',mc.value)}}
 if(mg){const v=Math.round(renderer.sky.moonGlow*100);mg.value=String(v);if(ml)ml.textContent=v+'%';
  mg.oninput=()=>{renderer.sky.setMoon(null,mg.value/100);if(ml)ml.textContent=mg.value+'%';save('tf_moon_glow',String(mg.value/100))}}}   // Mond-Leuchtfarbe & Leuchtkraft (Startseiten-Nachthimmel)
const sp=$('speed');if(sp)sp.oninput=()=>{speed=+sp.value;$('speedval').textContent=speed.toFixed(1)+'×'};
if(sp){sp.value=speed;$('speedval').textContent=speed.toFixed(1)+'×'}
// ---- Startmenü (Charakterwahl): Tastatur + Maus ----
// 5. Slot = eigene Figur (Upload-Editor, gespeichert im Browser); leer => Klick/Enter öffnet den Editor
const SLOTS=()=>[...ROSTER,'custom'],CI=()=>ROSTER.length;
function buildEditorUi(){
 const root=$('studio');if(!root)return;
<<<<<<< HEAD
 const keep=root.getAttribute('style')||'';root.classList.remove('hidden');
 root.style.cssText='position:fixed;left:-99999px;top:0;width:960px;visibility:hidden;pointer-events:none';
 const sections=sectionsFromDom(root,[
  {name:'Figur',selector:'#st-fig, #st-new, #st-tab-sheets, #st-tab-moves'},
  {name:'Sheets & Upload',selector:'#st-pick, #st-files, #st-master'},
  {name:'Charakterwerte',selector:'.st-form input, .st-form select, #st-anim, #st-desc'},
  {name:'Einzelne Moves',selector:'#st-pane-moves button, #st-pane-moves select, #st-pane-moves input'},
  {name:'Speichern & Export',selector:'.st-foot button, .st-foot input'}
 ]);
 // Sheet-Zeilen: Prompt / Wählen / Entfernen als drei kleine Knöpfe NEBENEINANDER in einer Zeile
 const sheetRows=[];
 root.querySelectorAll('#st-slots .st-row').forEach(line=>{
  const nm=line.querySelector('.st-n b');
  const btns=[...line.querySelectorAll('.st-b button')];
  if(!nm||btns.length<2)return;
  const short=['P','W','✕'];
  sheetRows.push({label:nm.textContent,type:'group',get:()=>{const st=line.querySelector('.st-s');return st?st.textContent:''},
   items:btns.map((b,i)=>({label:short[i]||b.textContent.trim().slice(0,2),col:i===2?'#ff7b91':'#7fe8ff',fn:()=>b.click()}))});
 });
 sections[1].rows.push(...sheetRows);
 root.style.cssText=keep;root.classList.add('hidden');
 for(const sec of sections)for(const r of sec.rows)if(r.type==='text')r.fn=()=>editCanvasText(r);
 const actions={list:[
  {label:'JSON Datei',col:'#b98bff',fn:()=>cvClick('st-exp-file')},
  {label:'Speichern',col:'#7dff9a',fn:()=>cvClick('st-save')},
  {label:'Speichern & kämpfen',col:'#7fe8ff',fn:()=>cvClick('st-fight')},
  {label:'Zurück',col:'#ff7b91',fn:()=>cvClick('st-close')}]};
 editorUi=new CanvasEditor(renderer.hud,sections,actions);
 editorUi.onClose=()=>cvClick('st-close');
 editorUi.preview=$('st-prev');menuIsEditor=true;menuOpen=true;
=======
 // kurz sichtbar machen (samt beider Reiter und ihrer Optionen), damit der Adapter die echten Steuerelemente lesen kann
 const keep=root.getAttribute('style')||'';root.classList.remove('hidden');
 root.style.cssText='position:fixed;left:-99999px;top:0;width:960px;visibility:hidden;pointer-events:none';
 const hid=[...root.querySelectorAll('#st-pane-sheets.hidden,#st-pane-moves.hidden,#st-pane-moves .hidden')];hid.forEach(e=>e.classList.remove('hidden'));
 const tx=e=>e?String(e.textContent||'').replace(/\s+/g,' ').trim():'';
 const one=(name,sel,title)=>sectionsFromDom(root,[{name,title,selector:sel}])[0].rows;
 const base=sectionsFromDom(root,[
  {name:'Figur',selector:'#st-fig, #st-new'},
  {name:'Sheets',title:'Upload & Sheets',selector:'#st-pane-sheets button, #st-pane-sheets input'},
  {name:'Werte',title:'Charakterwerte',selector:'.st-form input, .st-form select, #st-anim, #st-desc'},
  {name:'Datei',title:'Speichern & Export',selector:'.st-foot button, .st-foot input'}
 ]);
 // ---- Reiter „Moves“: Frame-Leiste, Galerie der Original-Frames, Frame-Werkzeuge (Logik bleibt im Editor, hier nur die Oberfläche) ----
 const chips=()=>[...root.querySelectorAll('#st-pane-moves .mv-chip')],groups=()=>[...root.querySelectorAll('#st-pane-moves .mv-g')].map(g=>({title:tx(g.querySelector('.st-h')),chips:[...g.querySelectorAll('.mv-chip')]}));
 const curGroup=()=>{const a=chips().find(c=>c.classList.contains('on')),G=groups();return G.find(x=>a&&x.chips.includes(a))||G[0]};
 const groupRow={label:'Gruppe',type:'select',get options(){return groups().map(x=>({v:x.title,n:x.title}))},get:()=>{const x=curGroup();return x?x.title:''},
  set:v=>{const x=groups().find(y=>y.title===v);if(x&&x.chips[0])x.chips[0].click()}};
 const moveRow={label:'Move',type:'select',get options(){const x=curGroup();return x?x.chips.map(c=>({v:c.dataset.k,n:tx(c)})):[]},get:()=>{const a=chips().find(c=>c.classList.contains('on'));return a?a.dataset.k:''},
  set:v=>{const c=chips().find(x=>x.dataset.k===v);if(c)c.click()}};
 const frameStrip=thumbStrip({label:'Frames dieses Moves',slots:3,side:154,
  list:()=>[...root.querySelectorAll('#mv-strip .mv-th')].map(d=>({cv:d.querySelector('canvas'),sel:d.classList.contains('sel'),play:d.classList.contains('play'),el:d})),
  pick:it=>it.el.click(),empty:'Noch keine Frames – unten „Datei(en) wählen“ (Sheet oder Einzelbilder)'});frameStrip.preview=true;
 let gi=0;
 const ensureGal=()=>{const d=root.querySelector('#mv-gal');if(d&&!d.classList.contains('hidden')&&!d.open)d.open=true};   // Galerie füllt sich beim Öffnen
 const galGroups=()=>{ensureGal();return[...root.querySelectorAll('#mv-galbody .mv-gg')].map(d=>({title:tx(d.querySelector('.st-h')),btns:[...d.querySelectorAll('.mv-gth')]}))};
 const galStrip=thumbStrip({label:'Frame-Pool: deine Sheets und Original-Frames',slots:3,follow:false,
  list:()=>{const G=galGroups(),x=G[Math.min(gi,Math.max(0,G.length-1))];return x?x.btns.map((b,i)=>({cv:b.querySelector('canvas'),tag:i+1,el:b})):[]},
  pick:it=>it.el.click(),empty:'Noch keine Sheets hochgeladen (Reiter „Sheets“) – dann liegen hier alle ihre Frames zum Übernehmen'});
 const galSel={label:'Pool: Sheet',type:'select',get options(){const G=galGroups();return G.length?G.map((x,i)=>({v:String(i),n:x.title.slice(0,26)})):[{v:'0',n:'–'}]},
  get:()=>String(Math.min(gi,Math.max(0,galGroups().length-1))),set:v=>{gi=+v||0;galStrip.off=0}};
 const rr=(n,l)=>radioRow(root,n,l,{ins:'Einfügen',repl:'Ersetzen',del:'Cloud-Frame löschen'});
 const mv=(sel)=>one('Moves','#st-pane-moves '+sel+':not(#mv-file)');
 const moves={name:'Moves',rows:[
  {title:'Move wählen'},groupRow,moveRow,
  {title:'Frames  ·  Klick oder ← → wählt ein Frame'},frameStrip,
  {title:'Frame bearbeiten (gewähltes Frame)'},...mv('.mv-tools :is(button,select)'),
  {title:'Frame-Pool (alle Sheets)  ·  ← → Cursor, Enter oder Klick übernimmt'},...mv('.mv-cloudbar button'),galSel,rr('mv-galmode','Übernehmen als'),galStrip,
  {title:'Feinabstimmung des Frames'},...mv('.mv-adj :is(input,button)'),
  {title:'Tempo & Schleife'},...mv('.mv-anim :is(input,button,select)'),
  {title:'Import (Sheet oder Einzelbilder)'},rr('mv-mode','Importart'),...mv('.mv-imp :is(input,button)')
 ].filter(Boolean)};
 const secs=[base[0],base[1],base[2],moves,base[3]];
 const LBL={'mv-loop':'Schleife (Move wiederholen)','mv-play':'Animation / Frame anhalten','mv-auto':'Raster automatisch erkennen','mv-calib':'Kalibrieren (Zelle 1 = neutral)','mv-append':'Einzelbilder hinten anhängen','mv-air':'Luft-Pose','mv-cols':'Raster: Spalten','mv-rows':'Raster: Zeilen','mv-fps':'Tempo (Bilder pro Sekunde)','mv-cloud-up':'Pool in der Cloud sichern (optional)','mv-cloud-down':'Pool aus der Cloud laden','mv-to':'Zielmove für Kopieren / Verschieben','mv-copy':'Frame in Zielmove kopieren','mv-move':'Frame in Zielmove verschieben'};
 for(const sec of secs)for(const r of sec.rows)if(r._el&&LBL[r._el.id])r.label=LBL[r._el.id];
 menuUi.setSections(secs,'EIGENE FIGUR  /  EDITOR');
 for(const sec of menuUi.sections)for(const r of sec.rows)if(r.type==='text')r.fn=()=>editCanvasText(r);
 hid.forEach(e=>e.classList.add('hidden'));
 root.style.cssText=keep;root.classList.add('hidden');
 // Reiterwechsel im Canvas-Menü = Reiterwechsel im Editor („Einzelne Moves“ bereitet die Bilder vor)
 menuUi.onSection=name=>{if(!menuIsEditor)return;const t=$(name==='Moves'?'st-tab-moves':'st-tab-sheets');if(t&&!t.classList.contains('on'))t.click()};
 menuUi.extraDraw=(g,t,box)=>{
  const sec=menuUi.sections[menuUi.section];
  if(sec&&sec.name==='Moves'){const s=sec.rows.find(r=>r.preview&&r.lastBox);   // kleine Vorschau neben der Frame-Leiste
   if(s){const lb=s.lastBox;g.save();g.beginPath();g.rect(box.x,box.y+56,box.w,box.h-104);g.clip();drawPreview(g,renderer.hud,box,$('st-prev'),t,{x:lb.x+lb.w-152,y:lb.y+4,w:146,h:lb.h-8});g.restore()}}
  else drawPreview(g,renderer.hud,box,$('st-prev'),t);
  const st=$('st-status'),m=tx(st);if(m)renderer.hud.lab(g,m.length>78?m.slice(0,77)+'…':m,box.x+box.w-66,box.y+18,8,st.classList.contains('bad')?'#ff7b91':'#7dffd0','right',1,null,'700');   // Statuszeile des Editors (Kopfzeile)
 };
 studioCanvasMenu(true);
 menuUi.show(true);menuIsEditor=true;menuOpen=true;
>>>>>>> origin/main
}
function editCanvasText(row){
 const el=row&&row._el;if(!el)return;let inp=$('canvas-text');
 if(!inp){inp=document.createElement('input');inp.id='canvas-text';inp.type='text';document.body.appendChild(inp)}
 inp.value=el.value;inp.style.display='block';inp.focus();inp.select();
 inp.oninput=()=>{el.value=inp.value;el.dispatchEvent(new Event('input',{bubbles:true}))};
 inp.onchange=()=>{el.value=inp.value;el.dispatchEvent(new Event('change',{bubbles:true}))};
 inp.onblur=()=>{inp.style.display='none'};
}
const openStudio=()=>{clearInputs();
 studioOpen(r=>{canvas.focus();clearInputs();menuIsEditor=false;editorUi=null;menuOpen=false;buildMenuSections();
  if(r&&r.saved){arcade.cursor=CI();if(r.fight)startFight(CI())}else if(r&&r.deleted)arcade.cursor=Math.min(arcade.cursor,CI())});
 buildEditorUi()};
const useInputs=(versus,cpu)=>{const aiFight=arcade.mode==='aivsai',two=versus&&!cpu&&!aiFight;p1.input=aiFight?aiCpu1:two?kbV1:kb;p2.input=aiFight?ai:two?kbV2:ai;clearInputs()};   // Melee gegen CPU: Spieler 1 spielt mit der normalen Belegung wie im Arcade
const startVersus=()=>{if(renderer.sel.launching)return;const v=arcade.vs,ids=Arcade.slotIds(),cpu=arcade.mode==='melee'&&arcade.cpu;
 useInputs(true,cpu);arcade.vsStart()};   // direkt in den Kampf (Übergangsvideo + Feuerwerk entfernt)
const startFight=i=>{const id=SLOTS()[i];if(id==='custom'&&!CHARACTERS.custom){openStudio();return}if(renderer.sel.launching)return;useInputs(false);
 arcade.start(id)};   // direkt in den Kampf (Übergangsvideo + Feuerwerk entfernt)
ovrApplyAll();   // Anpassungen an den Spielfiguren (Editor) über die Originalwerte legen
studioLoadSaved();   // gespeicherte eigene Figur aus dem Browser laden
// Farbwahl (C im Menü; 2 Spieler: C / L) merkt sich der Browser
const SKIN_KEY='hitisop.skins';
const saveSkins=()=>{try{localStorage.setItem(SKIN_KEY,JSON.stringify({skins:arcade.skins,s1:arcade.vs.s1|0,s2:arcade.vs.s2|0}))}catch(e){}};
try{const sv=JSON.parse(localStorage.getItem(SKIN_KEY)||'null');if(sv&&typeof sv==='object'){Object.assign(arcade.skins,sv.skins||{});arcade.vs.s1=sv.s1|0;arcade.vs.s2=sv.s2|0}}catch(e){}
// ---- Booster-Overlay / Shop: Öffnen, Kaufen ----
const lootCan=()=>{const st=arcade.state;return !menuOpen&&!renderer.sel.launching&&((st==='select'&&!arcade.pvp)||st==='gameover'||st==='victory')};
const shopClip=new ShopClip(on=>{if(on){shopClip._mv=sound.mvol;sound.setMusicVolume(sound.mvol*.2)}else if(shopClip._mv!=null){sound.setMusicVolume(shopClip._mv);shopClip._mv=null}},()=>{clearInputs();canvas.focus()});   // Transfer-Clip beim Betreten des Shops (Musik währenddessen leiser)
const lootOpen=mode=>{const u=renderer.lootUi;u.open=true;u.zoom=null;u.mode=mode;u.rewards=null;u.t=0;u.sel=0;u.msg=null;u.shopScroll=0;if(mode==='shop'){sound.unlock();shopClip.start()}};
// Booster aufreißen: Animation (render/packopen.js) mit den schon gezogenen Belohnungen; ENTER/Klick treibt sie voran, ESC überspringt (Belohnungen sind bereits gespeichert)
const lootReveal=(rw,from)=>{const u=renderer.lootUi;u.rewards=rw;u.po=new PackOpen(rw,(n,o)=>game.sfx(n,o),undefined,from);u.mode='reveal';u.t=0};
// Booster-Auswahl: erst die Edition wählen (Modus 'packs'), dann ENTER/Klick = dieses Pack öffnen. Nur eine Edition vorhanden -> schon vorgewählt.
const lootPick=()=>{const u=renderer.lootUi;if(!(LOOT.packs>0)||!availablePacks().length)return;u.mode='packs';u.t=0;u.pi=Math.max(0,Math.min(availablePacks().length-1,u.pi|0))};
const lootPickMove=dx=>{const u=renderer.lootUi,n=availablePacks().length;if(n>1){u.pi=(((u.pi|0)+dx)%n+n)%n;sound.unlock()}};
const lootPickOpen=()=>{const u=renderer.lootUi,L=availablePacks(),ed=L[Math.max(0,Math.min(L.length-1,u.pi|0))];if(!ed)return;const b=packPickBox(0),rw=openPack(Math.random,ed.id,Math.random);if(!rw)return;lootReveal(rw,{x:b.cx,y:b.y+b.h/2+Math.sin((u.t||0)*.05)*4,h:b.h})};
const lootNext=()=>{const u=renderer.lootUi;if(!u.po||u.po.advance()){u.mode='main';u.t=0;u.po=null}};
// Karten tauschen (Modus 'sell'): Auswahl liegt in u.sell = {kartenId:anzahl}; Logik/Preise in core/loot.js (sellAdjust, sellCards, SELL_MIN/SELL_BONUS)
const lootSell=()=>{const u=renderer.lootUi;u.mode='sell';u.sell={};u.sel=Math.max(0,CARDS.findIndex(c=>(LOOT.cards[c.id]|0)>0));u.msg=null;u.t=0;sound.unlock()};
const sellMsg=(t,ok)=>{const u=renderer.lootUi;u.msg=t;u.msgOk=ok;u.msgAt=u.t};
const sellStep=(i,d)=>{const u=renderer.lootUi,c=CARDS[i];if(!c)return;u.sel=i;const s=u.sell||(u.sell={}),was=s[c.id]|0,n=sellAdjust(s,c.id,d);
 if(n===was){if(d>0){sellMsg((LOOT.cards[c.id]|0)<1?'Diese Karte hast du noch nicht!':'Nichts mehr übrig – eine Karte pro Sorte bleibt in der Sammlung.',false);game.sfx('block_guard',{vol:.4})}}else game.sfx('ui_round_start',{vol:.35,rate:d>0?1.5:1.1})};
const sellAll=()=>{const u=renderer.lootUi;sellSelectDupes(u.sell||(u.sell={}));const p=sellPreview(u.sell);if(p.n)game.sfx('ui_round_start',{vol:.45,rate:1.6});else{sellMsg('Keine doppelten Karten vorhanden.',false);game.sfx('block_guard',{vol:.4})}};
const sellDo=()=>{const u=renderer.lootUi,r=sellCards(u.sell||{});
 if(!r){sellMsg('Erst Karten auswählen!',false);game.sfx('block_guard',{vol:.5});return}
 u.sell={};sellMsg(`${r.n} ${r.n===1?'KARTE':'KARTEN'} GETAUSCHT:  +${r.total} COINS  (${r.base} fest + ${r.bonus} Bonus)`,true);game.sfx(r.maxBonus>0&&r.bonus>=r.maxBonus*.7?'fw_finale':'fw_rocket',{vol:.6,rate:1.5})};
const sellMove=(dx,dy)=>{const u=renderer.lootUi,G=gridGeom(),n=CARDS.length;let i=u.sel|0;const step=dy?dy*G.cols:dx;for(let k=0;k<n;k++){i=((i+step)%n+n)%n;if((LOOT.cards[CARDS[i].id]|0)>0){u.sel=i;return}}};   // springt zur nächsten besessenen Karte
const openOnlineShop=()=>{try{window.open(SHOP_ONLINE_URL,'_blank','noopener,noreferrer')}catch(e){const u=renderer.lootUi;u.msg='Link konnte nicht geöffnet werden: '+SHOP_ONLINE_URL;u.msgOk=false;u.msgAt=u.t}};
const shopBuy=i=>{const u=renderer.lootUi;
 if(i===shopOnlineIndex()){openOnlineShop();return}
 if(i>=SHOP.length){const c=CHAR_SHOP[i-SHOP.length];if(!c)return;u.sel=i;   // Kämpfer-Karte: einmaliger, dauerhafter Kauf
  if(ownsChar(c.id)){u.msg='Schon freigeschaltet!';u.msgOk=false;game.sfx('block_guard',{vol:.5})}
  else if(!charReqMet(c.id)){u.msg=CHAR_REQ[c.id].txt+'!';u.msgOk=false;game.sfx('block_guard',{vol:.5})}   // z. B. A1LIEN: erst Kapitel 5 abschließen
  else if(buyChar(c.id)){u.msg=CHARACTERS[c.id].name+' FREIGESCHALTET!';u.msgOk=true;game.sfx('fw_finale',{vol:.6})}
  else{u.msg='Zu wenig Coins!';u.msgOk=false;game.sfx('block_guard',{vol:.5})}u.msgAt=u.t;return}
 const o=SHOP[i];if(!o)return;u.sel=i;
 if(buyPack(i)){u.msg=`+${o.n} BOOSTER gekauft!`;u.msgOk=true;game.sfx('fw_rocket',{vol:.7,rate:1.5})}else{u.msg='Zu wenig Coins!';u.msgOk=false;game.sfx('block_guard',{vol:.5})}u.msgAt=u.t};
const logical=e=>{const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)/r.width*960,(e.clientY-r.top)/r.height*540]};
canvas.addEventListener('mousemove',e=>{mouseL=logical(e);TESLA.mouse=mouseL;if(editorUi&&editorUi.open)editorUi.hover=editorUi.hit(mouseL[0],mouseL[1]);else if(menuOpen)menuUi.hover=menuUi.hit(mouseL[0],mouseL[1])});canvas.addEventListener('mouseleave',()=>{mouseL=null;TESLA.mouse=null});
canvas.addEventListener('wheel',e=>{if(editorUi&&editorUi.open){e.preventDefault();editorUi.wheel(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY);return}if(menuOpen){e.preventDefault();menuUi.wheel(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY);return}const u=renderer.lootUi;if(!u.open||u.mode!=='shop')return;e.preventDefault();u.shopScroll=Math.max(0,Math.min(shopMaxScroll(),shopScroll(u)+(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)))},{passive:false});
const canvasMenu=()=>!menuOpen&&!panelsOpen()&&!intro.active&&!startOpen&&!renderer.sel.launching;
// Knöpfe auf den End-Bildschirmen (Game Over / Stage Clear / Sieg / Revanche): gleiche Aktionen wie ENTER / ESC / B
const endBtns=()=>{const A=arcade,st=A.state;if(st==='fight'||st==='select'||A.t<30||!canvasMenu())return[];const b=[],sel=()=>A.toSelect();
 if(netMatch&&netMatch.phase!=='pick'){if(st==='vsover'){b.push({label:'REVANCHE',col:'#7dff9a',fn:()=>netMatch&&netMatch.requestRematch()},{label:'VERLASSEN',col:'#ff9fb4',fn:()=>netMatch&&netMatch.leave()})}return b}
 if(st==='clear')b.push({label:'WEITER',col:'#7fe8ff',fn:()=>A.confirm()});
 else if(st==='gameover')b.push({label:A.mode==='story'?'WEITER':'NOCHMAL',col:'#7fe8ff',fn:()=>A.confirm()},{label:'CHARAKTERWAHL',col:'#b98bff',fn:sel});
 else if(st==='victory'){if(A.hasNextChapter)b.push({label:'NÄCHSTES KAPITEL',col:'#7fe8ff',fn:()=>A.confirm()});b.push({label:'CHARAKTERWAHL',col:'#b98bff',fn:sel})}
 else if(st==='vsover')b.push({label:'REVANCHE',col:'#7fe8ff',fn:()=>A.confirm()},{label:'KÄMPFERWAHL',col:'#b98bff',fn:sel});
 if((st==='gameover'||st==='victory')&&LOOT.packs>0&&lootCan())b.push({label:'BOOSTER ('+LOOT.packs+')',col:'#7affe4',fn:()=>lootOpen('main')});
 return b};
// Was liegt unter dem Mauszeiger? -> Rechteck für den weichen Hover-Rahmen (gleiche Reihenfolge wie im Klick-Handler)
function hoverTarget(){endHot=-1;const L=mouseL;if(!L||menuOpen||panelsOpen()||startOpen||intro.active||renderer.sel.launching||document.body.classList.contains('nocur'))return null;
 const u=renderer.lootUi,a=arcade,st=a.state;
 if(u.open){if(u.mode!=='reveal'){const sr=hitStatStrip(...L,u);if(sr)return sr}if(u.mode==='shop'){const j=hitShopCard(...L,u);if(j>=0)return shopCardScreenRect(j,u);const a=hitShopArrow(...L);if(a)return shopArrowRects()[a<0?0:1];return hitShopBack(...L)?shopBackRect():null}
  if(u.mode==='slots'){if(u.slot&&u.slot.phase==='bonus'){const b=hitSlotBonus(...L);if(b>=0)return slotBonusRect(b)}if(hitSlotSpin(...L))return slotSpinRect();return hitSlotBack(...L)?slotBackRect():null}
  if(u.mode==='sell'){const ci=hitCardGrid(...L);if(ci>=0)return cardGridRect(ci);if(hitShopBtn(...L))return shopBtnRect();if(inR(lootOpenRect(),...L))return lootOpenRect();return inR(lootCloseRect(),...L)?lootCloseRect():null}
  if(u.mode==='packs'){const pi=hitPackPick(...L,u);if(pi>=0)return packPickBox(pi-(u.pi|0));if(inR(lootOpenRect(),...L))return lootOpenRect();return inR(lootCloseRect(),...L)?lootCloseRect():null}
  if(u.mode==='main'){if(hitSellBtn(...L))return sellBtnRect();if(hitSlotOpen(...L))return slotOpenRect();if(hitShopBtn(...L))return shopBtnRect();if(LOOT.packs>0&&inR(lootOpenRect(),...L))return lootOpenRect();if(inR(lootCloseRect(),...L))return lootCloseRect()}return null}
 if(st!=='select'){const bs=endBtns();for(let i=0;i<bs.length;i++){const r=endBtnRect(i,bs.length);if(inR(r,...L)){endHot=i;return r}}return null}
 if(start&&hitStartSel(...L))return startSelRect();
 if(!a.pvp&&lootCan()){if(hitShopSel(...L))return shopSelRect()}if(inR(boosterRect(),...L))return boosterRect()   // MENÜ-Knopf (umfunktionierter Booster-Knopf): Hover wie die anderen Knöpfe oben
 if(inR(coinsRect(),...L))return coinsRect();   // Coins-Anzeige leuchtet beim Hover wie die anderen Knöpfe oben
 if(a.state==='select'&&(a.mode==='versus'||a.mode==='aivsai')&&hitShopSel(...L))return shopSelRect();
 {const li=hitLink(...L);if(li>=0)return linkRect(li)}   // Banderole unten: Links
 const md=hitMode(...L);if(md>=0)return modeBtnRect(md);
 if(a.mode==='melee'&&a.vs.step===0&&!a.vs.locked[0]&&!a.vs.locked[1]){const mo=hitMeleeOpt(...L,a.cpu);if(mo>=0)return MELEE_OPTS[mo]}
 if(a.pvp){const v=a.vs;if(v.step===1){const SN=THEMES.length+1,j=hitStage(...L,SN);if(j>=0&&a.stageOpen(j)){const b=stageRect(j,SN),sc=v.stage===j?1.06:.96,w=b.w*sc,h=b.h*sc,cx=b.x+b.w/2;return{x:cx-w/2,y:b.y+b.h/2-h/2,w,h}}return null}const h=hitVsCar(...L);return h?vcarPodRect(h.pl,h.off):null}
 if(a.mode==='story'&&hitChapter(...L))return CHAPTER_RECT;
 if(CHARACTERS.custom&&a.cursor===CI()&&hitEdit(...L))return editRect();
 const off=hitCar(...L);return off===null?null:carPodRect(off)}
canvas.addEventListener('mousemove',e=>{const dl=game.story&&game.story.dealer;if(dl&&dl.active){const i=hitDealerOpt(...logical(e),dl.opts.length);if(i>=0)dl.sel=i;return}
 const u=renderer.lootUi;if(u.open){if(u.mode==='shop'){const j=hitShopCard(...logical(e),u);if(j>=0){u.sel=j;shopEnsureVisible(u)}}else if(u.mode==='sell'){const j=hitCardGrid(...logical(e));if(j>=0)u.sel=j}return}
 if(arcade.state!=='select'||menuOpen||studioIsOpen()||renderer.sel.launching)return;
 if(arcade.pvp){if(arcade.vs.step===1){const j=hitStage(...logical(e),THEMES.length+1);if(j>=0&&arcade.stageOpen(j))arcade.vs.stage=j}return}
 });   // Rondell: Hover ändert nichts mehr, es wird mit ◀ ▶ bzw. Klick auf die Seitenfiguren weitergeschaltet
canvas.addEventListener('click',e=>{if(editorUi&&editorUi.open){editorUi.clickAt(...logical(e));return}if(menuOpen){menuUi.clickAt(...logical(e));return}{const cn=game.story&&game.story.cine;if(cn&&cn.active&&arcade.state==='fight'&&!menuOpen){cn.advance();return}}{const dl=game.story&&game.story.dealer;if(dl&&dl.active&&arcade.state==='fight'&&!menuOpen){const i=hitDealerOpt(...logical(e),dl.opts.length);if(i>=0)dl.click(i);return}}
 {const u=renderer.lootUi;if(u.open){const L=logical(e);   // Overlay offen: nur dort klicken
  if(u.zoom){u.zoom=null;return}   // große Kartenansicht offen: Klick schließt sie
  if(u.mode!=='reveal'){const sk=hitStatStrip(...L,u);if(sk){if(sk.kind==='pack')lootPick();else if(sk.kind==='card'){u.mode='main';u.slot=null;u.sell=null;u.t=0}else if(sk.kind==='golden'){u.mode='shop';u.sel=0;u.msg=null;sound.unlock();shopClip.start()}else{u.mode='slots';u.slot=null;u.t=0;sound.unlock()}return}}   // Kopf-Platten = Navigation (Booster öffnen / Slots / Vault); Zurück führt von hier direkt zur Charakterauswahl
  if(u.mode==='slots'){if(u.slot&&u.slot.phase==='bonus'){const b=hitSlotBonus(...L);if(b>=0){slotPickBonus(u,b);return}}if(hitSlotSpin(...L)){slotBegin(u);return}if(hitSlotBack(...L)){u.open=false;u.slot=null;u.t=0}return}
  if(u.mode==='shop'){const a=hitShopArrow(...L);if(a){u.shopScroll=shopScroll(u)+a*160;shopEnsureVisible(u);return}const j=hitShopCard(...L,u);if(j>=0)shopBuy(j);else if(hitShopBack(...L)){u.open=false;u.t=0}}
  else if(u.mode==='sell'){const ci=hitCardGrid(...L);if(ci>=0)sellStep(ci,1);else if(hitShopBtn(...L))sellAll();else if(inR(lootOpenRect(),...L))sellDo();else if(inR(lootCloseRect(),...L)){u.open=false;u.sell=null}}
  else if(u.mode==='packs'){const pi=hitPackPick(...L,u);if(pi>=0){if(pi===(u.pi|0))lootPickOpen();else{u.pi=pi;sound.unlock()}}else if(inR(lootOpenRect(),...L))lootPickOpen();else if(inR(lootCloseRect(),...L)){u.open=false;u.t=0}}
  else if(u.mode==='main'){const ci=hitCardGrid(...L);if(ci>=0){u.zoom=cardFaceAt(ci);u.zt=0}else if(hitSellBtn(...L))lootSell();else if(hitSlotOpen(...L)){u.mode='slots';u.slot=null;u.t=0;sound.unlock()}else if(hitShopBtn(...L)){u.mode='shop';u.sel=0;u.msg=null;sound.unlock();shopClip.start()}else if(LOOT.packs>0&&inR(lootOpenRect(),...L))lootPick();else if(inR(lootCloseRect(),...L))u.open=false}
  else if(u.mode==='reveal'){const f=u.po&&u.po.hitSum(...L);if(f){u.zoom=f;u.zt=0}else lootNext()}
  return}}
 if(arcade.state==='select'&&canvasMenu()&&start&&hitStartSel(...logical(e))){toStart();return}
 if(arcade.state==='select'&&!arcade.pvp&&lootCan()){const L=logical(e);if(hitShopSel(...L)){lootOpen('shop');return}}
 if(arcade.state==='select'&&!menuOpen&&!renderer.sel.launching&&inR(boosterRect(),...logical(e))){setMenu(true);return}   // Booster-Knopf oben rechts: umfunktioniert -> öffnet das M-Menü
 if(arcade.state!=='select'&&canvasMenu()){const L=logical(e),bs=endBtns();for(let i=0;i<bs.length;i++)if(inR(endBtnRect(i,bs.length),...L)){bs[i].fn();return}return}
 if(arcade.state!=='select'||menuOpen||studioIsOpen()||renderer.sel.launching)return;const L=logical(e);
 {const li=hitLink(...L);if(li>=0){window.open(BANDEROLE_LINKS[li].url,'_blank','noopener,noreferrer');return}}   // Banderole unten: Link direkt öffnen
 const md=hitMode(...L);if(md>=0){arcade.setMode(['arcade','story','versus','melee'][md]);return}
 if((arcade.mode==='versus'||arcade.mode==='aivsai')&&hitShopSel(...L)){arcade.setMode(arcade.mode==='versus'?'aivsai':'versus');return}
 if(arcade.mode==='melee'&&arcade.vs.step===0&&!arcade.vs.locked[0]&&!arcade.vs.locked[1]){const mo=hitMeleeOpt(...L,arcade.cpu);if(mo>=0){if(mo===0)arcade.toggleCpu();else if(mo===1)setDiff((arcade.difficulty+1)%AI_LEVELS.length);else if(mo===2)arcade.cycleStocks();return}}
 if(arcade.pvp){const v=arcade.vs;if(v.step===1){const j=hitStage(...L,THEMES.length+1);if(j>=0&&arcade.stageOpen(j)){v.stage=j;startVersus()}}
  else{const h=hitVsCar(...L);if(h){if(h.off===0)arcade.vsConfirm(h.pl);else arcade.vsMove(h.pl,h.off)}}return}   // Seitenfigur = dieses Rondell eine weiter, Mitte = bestätigen
 if(arcade.mode==='story'&&hitChapter(...L)){if(arcade.cycleChapter())game.sfx('ui_round_start',{vol:.5,rate:1.4});return}   // Klick auf die Kapitel-Zeile
 if(CHARACTERS.custom&&arcade.cursor===CI()&&hitEdit(...L)){openStudio();return}
 const off=hitCar(...L),n=SLOTS().length;if(off===0)startFight(arcade.cursor);else if(off!==null)arcade.cursor=(arcade.cursor+off+n)%n;});   // linke/rechte Figur = eine weiterschalten, mittlere = kämpfen
canvas.addEventListener('contextmenu',e=>{const u=renderer.lootUi;
 if(u.open){if(u.zoom){u.zoom=null;e.preventDefault();return}if(u.mode==='sell'){const ci=hitCardGrid(...logical(e));if(ci>=0&&((u.sell||{})[CARDS[ci].id]|0)>0)sellStep(ci,-1);else{u.mode='main';u.t=0;u.sell=null}e.preventDefault();return}if(u.mode==='shop'||u.mode==='reveal'){u.mode='main';u.t=0;u.po=null}else u.open=false;e.preventDefault();return}
 if(!canvasMenu()||(netMatch&&netMatch.phase!=='pick'))return;const st=arcade.state;
 if(st==='select'&&arcade.pvp){arcade.vsBack();e.preventDefault()}
 else if(st==='gameover'||st==='victory'||st==='vsover'){arcade.toSelect();e.preventDefault()}});   // Rechtsklick = Zurück: Booster/Shop eine Ebene hoch, 2-Spieler-Auswahl zurück, End-Bildschirm -> Charakterwahl
// Booster-Auswahl: Mausrad / Trackpad blättert durch die Editionen (unten/rechts = nächste). Ein Schritt pro Rastung bzw. ab ~40 Pixel Trackpad-Weg, mit kurzer Sperre gegen Dauerfeuer.
let _pkAcc=0,_pkAt=0,_pkEv=0;
canvas.addEventListener('wheel',e=>{const u=renderer.lootUi;if(!u.open||u.mode!=='packs')return;e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,now=performance.now();if(now-_pkEv>350)_pkAcc=0;_pkEv=now;_pkAcc+=d;if(Math.abs(_pkAcc)>=40&&now-_pkAt>140){lootPickMove(_pkAcc>0?1:-1);_pkAcc=0;_pkAt=now}},{passive:false});
canvas.addEventListener('wheel',e=>{if(arcade.state!=='select'||arcade.pvp||menuOpen||studioIsOpen()||renderer.sel.launching||renderer.lootUi.open)return;const n=SLOTS().length;arcade.cursor=(arcade.cursor+(e.deltaY>0||e.deltaX>0?1:-1)+n)%n;e.preventDefault()},{passive:false});
// ---- Online-Kampf (Lockstep: core/netplay.js + netmatch.js, Verbindung: core/netclient.js, Server: server/server.js, Oberfläche: render/netui.js) ----
let netClient=null,netMatch=null,netBusy=false,netFrom='start',netLeaveAsk=false,netPendingRoom=null;
try{const m=/[?&]room=([A-Za-z]{4})\b/.exec(location.search);if(m){netPendingRoom=m[1].toUpperCase();if(history.replaceState)history.replaceState(null,'',location.pathname)}}catch(e){}   // Einladungslink ?room=CODE
const netInputs=[new NetInput(),new NetInput()];
const NET_OK=id=>{const c=CHARACTERS[id];return !!c&&!c.noSpecialBlock&&id!=='wolf'&&id!=='custom'};   // spielbare Figuren (die eigene hochgeladene Figur gibt es beim Gegner nicht)
const netCat={chars:()=>ROSTER.map(id=>({id,name:CHARACTERS[id].name,desc:CHARACTERS[id].desc})),
 skins:id=>{const sp=CHARACTERS[id]&&CHARACTERS[id].sprites,a=[];for(let i=0;i<skinCount(sp);i++)if(ownsSkin(id,i))a.push({i,name:skinName(sp,i)});return a},
 stages:()=>THEMES.map((T,i)=>({i,name:T.name,open:arcade.stageOpen(i)}))};
// ---- Konto & Cloud-Spielstand (Supabase): core/cloud.js, Fenster render/cloudui.js. Beim Start/Anmelden wird der Stand abgeglichen; wurde der lokale Stand ersetzt, lädt die Seite einmal neu. ----
const cloudWho=id=>(CHARACTERS[id]&&CHARACTERS[id].name)||id;   // vor cloudUi definiert: mount() ruft ctx() sofort auf
const cloudUi=new CloudUi({open:()=>cloudOpen(),ctx:()=>({on:cloudOn(),user:cloudUser(),last:cloudLast,google:cloudGoogleOk(),name:cloudName(),local:loadScores().slice(0,5).map(e=>({...e,who:cloudWho(e.fighter)}))}),act:(a,v)=>cloudAct(a,v)});cloudUi.mount();
// Arcade-Durchlauf beendet (core/arcade.js onRun): Bestwert in die Cloud, falls angemeldet (lokal ist er schon gespeichert)
arcade.onStart=()=>cloudStartRun();   // Lauf-Marke für den Spielzeit-Abgleich der Bestenliste
arcade.onRun=e=>{cloudSubmitScore(e).then(r=>{if(r&&r.state==='untracked')padToast('☁ Highscore bleibt lokal (Lauf ohne Cloud-Start)',false);else if(r&&r.state==='ok')padToast('☁ Highscore gesichert'+(r.rank?' · Platz '+r.rank:''),true);else if(r&&r.state==='rejected')padToast('☁ Highscore nicht gewertet (Werte nicht plausibel)',false);else if(r&&(r.state==='offline'||r.state==='error'))padToast('☁ Highscore wird später gesichert',false)}).catch(()=>{})};
function cloudOpen(view){if(netMatch||intro.active)return;clearInputs();cloudUi.open(view)}
async function cloudAct(a,v){
 if(a==='close'){cloudUi.close();canvas.focus();return}
 if(a==='board'){try{const rows=await cloudBoard(10);return{rows:rows.map(r=>({...r,who:cloudWho(r.fighter)}))}}catch(e){return{rows:null,msg:cloudMessage(e.code),bad:true}}}
 if(a==='name'){try{cloudSetName(v.name)}catch(e){return{msg:cloudMessage(e.code),bad:true}}await cloudPushName();return{msg:'Gespeichert: '+cloudName()}}
 if(a==='google'){try{await cloudGoogleStart()}catch(e){return{msg:cloudMessage(e.code),bad:true}}return{msg:'Weiterleitung zu Google …'}}
 if(a==='signout'){await cloudSignOut();return{msg:'Abgemeldet. Dein Spielstand bleibt auf diesem Gerät.'}}
 if(a==='sync'){const r=await cloudSync();if(r.reload){location.reload();return}return{msg:r.state==='ok'?'':cloudMessage(r.state==='offline'?'network':r.code||'error'),bad:r.state!=='ok'}}
 if(a==='signin'||a==='signup'){const bad=cloudCheck(v.email,v.pw);if(bad)return{msg:cloudMessage(bad),bad:true};
  try{if(a==='signup'){const r=await cloudSignUp(v.email,v.pw);if(r.confirm)return{msg:'Fast geschafft: Wir haben dir eine E-Mail geschickt. Link anklicken, dann hier anmelden.'}}else await cloudSignIn(v.email,v.pw)}
  catch(e){return{msg:cloudMessage(e.code),bad:true}}
  const r=await cloudBoot();if(r.reload){location.reload();return}cloudFlushScore(loadScores()).catch(()=>{});return{msg:''}}}
cloudBoot().then(r=>{if(r.reload)location.reload();else{cloudFlushScore(loadScores()).catch(()=>{});cloudUi.refreshChip();if(r.oauthError){cloudOpen();cloudUi.say(cloudMessage(r.oauthError),true)}}}).catch(()=>{});
const netUi=new NetUi({ctx:()=>({client:netClient,match:netMatch,busy:netBusy}),act:(a,v)=>netAct(a,v),cat:netCat});netUi.mount();
function netOpen(from){netFrom=from;if(from==='start'&&start){startOpen=false;start.classList.add('hidden')}
 if(arcade.state==='select')arcade.setMode('versus');clearInputs();netUi.open(netClient?'':'')}
function netClose(){netUi.close();if(netClient){netClient.close();netClient=null}netBusy=false;
 if(netFrom==='start'&&start){startOpen=true;start.classList.remove('hidden');startAutoOpen()}canvas.focus()}
async function netConnect(){if(netClient&&netClient.state!=='closed')return netClient;
 const url=netServerUrl();if(!url){netUi.say(netMessage('nourl'),true);return null}
 netBusy=true;netUi.say('');netUi.render();
 const c=new NetClient({url}).on('state',s=>{if(s==='paired')netPaired(c);netUi.render()}).on('error',m=>{netUi.say(netMessage(m.code)||m.msg||'Fehler',true);netUi.render()})
  .on('rtt',()=>netBarUpdate()).on('close',()=>{if(netClient===c){netClient=null;if(!netMatch)netUi.say(netMessage('disconnected'),true);netUi.render()}});
 netClient=c;
 // Erst jetzt (beim ersten Online-Klick) wird der Server kontaktiert; schläft er noch, kommt nach kurzer Zeit eine Wartemeldung und es wird automatisch weiter versucht
 const wt=setTimeout(()=>{if(netClient===c&&netBusy&&c.state!=='open'&&netUi.isOpen){netUi.say(netMessage('waking'));netUi.render()}},2500);
 try{await connectPatient(c,{cancelled:()=>netClient!==c||!netUi.isOpen})}catch(e){clearTimeout(wt);if(netClient===c)netClient=null;netBusy=false;if(netUi.isOpen){netUi.say(netMessage(e.message==='nourl'?'nourl':e.message==='timeout'?'timeout':'closed'),true);netUi.render()}return null}
 clearTimeout(wt);netBusy=false;netUi.say('');netUi.render();return c}
async function netAct(a,v){switch(a){
 case'quick':case'host':case'join':{
  if(a==='join'){v=String(v||'').toUpperCase().replace(/[^A-Z]/g,'');if(v.length!==4){netUi.say('Bitte den 4-stelligen Code eingeben.',true);return}}
  const c=await netConnect();if(!c||netClient!==c||c.state==='closed')return;
  if(a==='quick')c.quick();else if(a==='host')c.host();else c.join(v);break}
 case'cancel':if(netMatch)netMatch.leave();else if(netClient&&(netClient.state==='hosting'||netClient.state==='queued')){netClient.cancel()}else if(netBusy){if(netClient){netClient.close();netClient=null}netBusy=false;netUi.render()}break;
 case'close':netClose();break;
 case'leave':if(netMatch)netMatch.leave();break;
 case'pickChar':if(netMatch&&NET_OK(v)&&ROSTER.includes(v))netMatch.pick(v,arcade.skinOf(v));break;
 case'skin':{const m=netMatch;if(!m||!m.me.id)break;const l=netCat.skins(m.me.id);if(l.length<2)break;const i=l.findIndex(s=>s.i===m.me.skin);m.pick(m.me.id,l[(i+1)%l.length].i);break}
 case'ready':if(netMatch)netMatch.setReady(!netMatch.me.ready);break;
 case'start':if(netMatch&&netMatch.canStart()){let st=v|0;if(st<0){const own=ownedStages(arcade.stageCount);st=own[Math.floor(Math.random()*own.length)]}else if(!arcade.stageOpen(st))st=0;netMatch.hostStart(st)}break}}
function netPaired(c){if(netMatch)return;
 netMatch=new NetMatch({client:c,game,inputs:netInputs,valid:NET_OK,stam:()=>game.stamPref,tune:()=>TUNE_ROWS.map(([k])=>Math.round(game.tunePref[k]*100)),sample:()=>{const s=kb.sample();return encInput(s.dx,s.dy,s.pressed)},
  altSkin:(id,s)=>{const n=skinCount(CHARACTERS[id]&&CHARACTERS[id].sprites);return n>1?(s+1)%n:0},
  hooks:{onChange:()=>{netUi.render();netBarUpdate()},onLaunch:netLaunch,onStart:()=>{clearInputs();netBarUpdate()},onEnd:netEnded}});
 const first=ROSTER[Math.min(arcade.cursor,ROSTER.length-1)]||ROSTER[0];netMatch.pick(first,arcade.skinOf(first));netUi.say('');netUi.render()}
function netLaunch(cfg,o){netUi.close();netLeaveAsk=false;
 const go=()=>{if(!netMatch||netMatch.phase!=='launch')return;p1.input=netInputs[0];p2.input=netInputs[1];clearInputs();ovrSuspend(true);arcade.startOnline(cfg);netMatch.launched()};
 if(o.rematch){go();return}
 const ids=Arcade.slotIds(),i1=ids.indexOf(cfg.ids[0]),i2=ids.indexOf(cfg.ids[1]);   // Start-Animation (Videos + Feuerwerk) wie im 2-Spieler-Modus; fehlt eine Figur im eigenen Rondell (z. B. noch nicht freigeschaltet), direkt starten
 if(i1>=0&&i2>=0&&arcade.state==='select'&&!renderer.sel.launching){arcade.mode='versus';Object.assign(arcade.vs,{c1:i1,c2:i2,s1:cfg.skins[0],s2:cfg.skins[1],locked:[true,true],step:1,stage:cfg.stage});
  go()}else go()}
function netEnded(reason){netMatch=null;netLeaveAsk=false;ovrSuspend(false);p1.input=kb;p2.input=ai;clearInputs();
 if(arcade.state!=='select')arcade.toSelect();else{arcade.online=false;arcade.vsReset()}
 arcade.mode='versus';netUi.setBar('','');
 if(netClient&&netClient.state==='closed')netClient=null;
 netUi.open(netMessage(reason),reason!=='left')}
function netBarUpdate(){const m=netMatch;if(!m||m.phase==='pick'||m.phase==='closed'||netUi.isOpen){netUi.setBar('','');return}
 let mid='',cls='';const st=m.stalledMs;
 if(m.phase==='wait')mid='WARTE AUF GEGNER …';
 else if(m.phase==='play'){if(netLeaveAsk)mid='KAMPF VERLASSEN?<small>ENTER = JA · ESC = NEIN</small>';else if(m.rematchWait)mid='WARTE AUF REVANCHE …';else if(st>NET.stallWarnMs){mid='VERBINDUNG LANGSAM …';cls='warn'}}
 netUi.setBar(`ONLINE · PING ${m.rtt?Math.round(m.rtt)+' ms':'…'} · DU = SPIELER ${m.slot+1}`,mid,cls)}
addEventListener('keydown',e=>{
 if(intro.key(e)){e.preventDefault();return}
 if(shopClip.key(e)){e.preventDefault();return}   // Shop-Clip läuft: Enter/Esc/Leertaste überspringt, andere Tasten werden verschluckt   // Intro läuft: Enter/Esc überspringt, andere Tasten werden verschluckt
 if(editorUi&&editorUi.open){   // Canvas-Editor: eigene, kleine Bedienung
  if(document.activeElement&&document.activeElement.id==='canvas-text')return;
  const k=e.code;
  if(k==='Escape'||k==='KeyM'){editorUi.close();e.preventDefault();return}
  if(k==='ArrowUp')editorUi.move(-1);
  else if(k==='ArrowDown')editorUi.move(1);
  else if(k==='ArrowLeft')editorUi.horiz(-1);
  else if(k==='ArrowRight')editorUi.horiz(1);
  else if(k==='Tab')editorUi.tab(1);
  else if(k==='Enter'||k==='Space'||k==='KeyJ')editorUi.activate();
  e.preventDefault();return}
 if(studioIsOpen()||bgUi.isOpen||musicUi.isOpen||netUi.isOpen||cloudUi.isOpen||legalUi.isOpen||devUi.isOpen)return;   // echte Panels haben Vorrang (Tippen in Feldern)
 if(e.code==='KeyH'&&!menuOpen&&(startOpen||(arcade.state==='select'&&!renderer.sel.launching&&!renderer.lootUi.open))){bgUi.open();e.preventDefault();return}   // H = eigenen Hintergrund einfügen (Titelmenü + Auswahl)
 if(e.code==='KeyH'&&!menuOpen&&!startOpen&&arcade.state!=='select'&&!e.repeat){setHudVisible(!hudVisible());hudShow();e.preventDefault();return}   // H = HUD an/aus (im Kampf, alle Modi)
 if(e.code==='KeyN'&&!menuOpen&&(startOpen||(arcade.state==='select'&&!renderer.sel.launching&&!renderer.lootUi.open))){musicUi.open();e.preventDefault();return}   // N = eigene Musik (Titelmenü + Auswahl)
 if(e.code==='KeyL'&&!menuOpen&&!netMatch&&startOpen&&cloudOn()){cloudOpen();e.preventDefault();return}   // L = Konto & Cloud-Spielstand (Titelmenü)
 if(e.code==='KeyO'&&!menuOpen&&!netMatch&&(startOpen||(arcade.state==='select'&&!renderer.sel.launching&&!renderer.lootUi.open))){netOpen(startOpen?'start':'select');e.preventDefault();return}   // O = Online-Lobby (Titelmenü + Auswahl)
 if(netMatch&&netMatch.phase!=='pick'){   // Online-Kampf: kein Pausemenü (der Gegner kann nicht warten); Esc fragt nach / verlässt, Enter = Revanche; alles andere sind Kampftasten
  if(e.code==='Escape'){if(arcade.state==='vsover')netMatch.leave();else netLeaveAsk=!netLeaveAsk;e.preventDefault();return}
  if(e.code==='Enter'||e.code==='KeyR'){if(netLeaveAsk)netMatch.leave();else if(arcade.state==='vsover')netMatch.requestRematch();e.preventDefault();return}
  if(e.code==='KeyF'){fs();return}
  return}
 if(startOpen){               // Auf der Startseite nur Modus wählen / starten (und M öffnet das Optionen-Menü)
  if(e.code==='KeyM'){setMenu(!menuOpen);e.preventDefault();return}
  if(menuOpen){if(menuNav(e))e.preventDefault();return}   // Canvas-Menü: alle Tasten gehören dem Menü
  if(e.code==='KeyV')startManual();
  else if(startIsMin()&&(e.code==='ArrowRight'||e.code==='KeyD'||e.code==='Tab'||e.code==='ArrowLeft'||e.code==='KeyA'||e.code==='Enter'||e.code==='Space'||e.code==='KeyJ'))startMin(false);   // eingeklappt: erste Taste klappt nur auf
  else if(e.code==='ArrowRight'||e.code==='KeyD'||e.code==='Tab')startPick(1);
  else if(e.code==='ArrowLeft'||e.code==='KeyA')startPick(-1);
  else if(e.code==='Enter'||e.code==='Space'||e.code==='KeyJ')startGo();
  e.preventDefault();return
 }
 {const cn=game.story&&game.story.cine;   // Boss-Sequenz (Video + Dialog): ENTER / J weiter, LEERTASTE / Rücktaste / ESC überspringen – alle anderen Tasten gehen nicht ins Spiel
  if(cn&&cn.active&&arcade.state==='fight'&&!menuOpen){e.preventDefault();if(e.repeat)return;if(e.code==='Enter'||e.code==='NumpadEnter'||e.code==='KeyJ'||e.code==='KeyK')cn.advance();else if(e.code==='Space'||e.code==='Backspace'||e.code==='Escape')cn.skip();return}}
 {const dl=game.story&&game.story.dealer;   // Schwarzmarkthändler (Story): E spricht an, im Gespräch gehen die Tasten an den Dialog
  if(dl&&arcade.state==='fight'&&!menuOpen){if(dl.active){if(dl.key(e.code)){e.preventDefault();return}if(e.code==='KeyM'){}else{e.preventDefault();return}}
   else if(e.code==='KeyE'&&dl.open()){e.preventDefault();return}}}
 {const sty=game.story;   // Sonderitems aus den Boostern (Story): 1/2/3 benutzen, Q = nächstes wählen, 0 (Controller R3) = gewähltes benutzen
  if(sty&&arcade.state==='fight'&&!menuOpen&&game.phase==='fight'){const di={Digit1:0,Digit2:1,Digit3:2}[e.code];
   if(di!==undefined||e.code==='Digit0'||e.code==='KeyQ'){e.preventDefault();if(e.repeat)return;if(e.code==='KeyQ')sty.cycleItem();else sty.useItem(ITEMS[di===undefined?sty.isel:di].id);return}}}
 {const u=renderer.lootUi,can=lootCan();   // Booster-Overlay (B) mit Shop (P)
  if(u.open||(can&&(e.code==='KeyB'||e.code==='KeyP'||e.code==='KeyS'))){e.preventDefault();
   if(!u.open){lootOpen(e.code==='KeyP'?'shop':e.code==='KeyS'?'slots':'main');return}
   if(u.zoom){if(e.code==='Escape'||e.code==='Enter'||e.code==='Space'||e.code==='KeyJ'||e.code==='KeyB')u.zoom=null;return}   // große Kartenansicht: Taste schließt sie
   if(u.mode==='sell'){   // Tausch-Modus: Cursor mit Pfeilen, ENTER/Leertaste +1, Backspace/X −1, A alle Doppelten, V verkaufen
    const k=e.code;if(k==='Escape'||k==='KeyB'||k==='KeyT'){u.open=false;u.t=0;u.sell=null}
    else if(k==='ArrowLeft')sellMove(-1,0);else if(k==='ArrowRight')sellMove(1,0);else if(k==='ArrowUp')sellMove(0,-1);else if(k==='ArrowDown')sellMove(0,1);
    else if(k==='Enter'||k==='Space'||k==='KeyJ')sellStep(u.sel|0,1);else if(k==='Backspace'||k==='Delete'||k==='KeyX')sellStep(u.sel|0,-1);
    else if(k==='KeyA')sellAll();else if(k==='KeyV')sellDo();
    return}
   if(u.mode==='slots'){
    const k=e.code,ph=u.slot&&u.slot.phase;
    if(k==='Escape'||k==='KeyB'||k==='KeyS'){u.open=false;u.slot=null;u.t=0;return}
    if(ph==='bonus'){if(k==='ArrowLeft'||k==='KeyA')u.slot.bonusSel=(u.slot.bonusSel+2)%3;else if(k==='ArrowRight'||k==='KeyD')u.slot.bonusSel=(u.slot.bonusSel+1)%3;else if(k==='Enter'||k==='Space'||k==='KeyJ')slotPickBonus(u,u.slot.bonusSel);return}
    if(k==='Enter'||k==='Space'||k==='KeyJ')slotBegin(u);
    return}
   if(u.mode==='shop'){
    if(e.code==='Escape'||e.code==='KeyB'||e.code==='KeyP'){u.open=false;u.t=0}
    else if(e.code==='ArrowLeft'||e.code==='KeyA'){u.sel=(u.sel+shopTotal()-1)%shopTotal();shopEnsureVisible(u)}
    else if(e.code==='ArrowRight'||e.code==='KeyD'){u.sel=(u.sel+1)%shopTotal();shopEnsureVisible(u)}
    else if(e.code==='Enter'||e.code==='Space'||e.code==='KeyJ')shopBuy(u.sel);
    return}
   if(u.mode==='packs'){const k=e.code;   // Booster-Auswahl
    if(k==='Escape'||k==='KeyB'){u.open=false;u.t=0}
    else if(k==='ArrowLeft'||k==='KeyA')lootPickMove(-1);else if(k==='ArrowRight'||k==='KeyD')lootPickMove(1);
    else if(k==='Enter'||k==='Space'||k==='KeyJ')lootPickOpen();
    return}
   if(e.code==='Escape'||e.code==='KeyB'){if(u.mode==='reveal'){u.mode='main';u.t=0;u.po=null}else u.open=false}
   else if(e.code==='KeyT'&&u.mode==='main')lootSell();
   else if(e.code==='KeyS'&&u.mode==='main'){u.mode='slots';u.slot=null;u.t=0;sound.unlock()}
   else if(e.code==='KeyP'&&u.mode==='main'){u.mode='shop';u.sel=0;u.msg=null;sound.unlock();shopClip.start()}
   else if(e.code==='Enter'||e.code==='Space'||e.code==='KeyJ'){if(u.mode==='reveal')lootNext();else if(LOOT.packs>0)lootPick()}
   return}}
 if(menuOpen){if(menuNav(e))e.preventDefault();return}
 if(e.code==='KeyM'){setMenu(true);return}
 if(e.code==='KeyF'){fs();return}
 if(arcade.state==='select'&&arcade.pvp){const v=arcade.vs;
  if(renderer.sel.launching){e.preventDefault();return}   // Videos + Feuerwerk laufen: Eingaben sperren
  if(e.code==='Tab'){if(v.step===0&&!v.locked[0]&&!v.locked[1])arcade.cycleMode();e.preventDefault();return}
  if((arcade.mode==='versus'||arcade.mode==='aivsai')&&v.step===0&&e.code==='KeyB'){arcade.setMode(arcade.mode==='versus'?'aivsai':'versus');e.preventDefault();return}
  if(arcade.mode==='melee'&&v.step===0&&!v.locked[0]&&!v.locked[1]){   // Melee-Optionen: B = Spieler 2 Mensch/CPU, T = Stocks, ▲▼ = CPU-Stärke
   if(e.code==='KeyB'){arcade.toggleCpu();e.preventDefault();return}
   if(e.code==='KeyT'){arcade.cycleStocks();e.preventDefault();return}
   if(arcade.cpu&&(e.code==='ArrowUp'||e.code==='ArrowDown')){setDiff(arcade.difficulty+(e.code==='ArrowUp'?1:-1));e.preventDefault();return}}
  const ok1=e.code==='KeyG'||e.code==='Space',ok2=e.code==='Enter'||e.code==='KeyK'||e.code==='Numpad1',back=e.code==='Escape'||e.code==='Backspace';
  if(v.step===0){if(e.code==='KeyC'){if(arcade.vsCycleSkin(1))saveSkins()}else if(e.code==='KeyL'){if(arcade.vsCycleSkin(2))saveSkins()}else if(e.code==='KeyA')arcade.vsMove(1,-1);else if(e.code==='KeyD')arcade.vsMove(1,1);else if(e.code==='ArrowLeft')arcade.vsMove(2,-1);else if(e.code==='ArrowRight')arcade.vsMove(2,1);
   else if(ok1)arcade.vsConfirm(1);else if(ok2)arcade.vsConfirm(2);else if(back)arcade.vsBack()}
  else{if(e.code==='KeyA'||e.code==='ArrowLeft')arcade.vsStageMove(-1);else if(e.code==='KeyD'||e.code==='ArrowRight')arcade.vsStageMove(1);else if(ok1||ok2)startVersus();else if(back)arcade.vsBack()}
  e.preventDefault();return}
 if(arcade.state==='select'){const n=SLOTS().length;
  if(renderer.sel.launching){e.preventDefault();return}   // Feuerwerk läuft: Eingaben sperren
  if(e.code==='ArrowRight'||e.code==='KeyD')arcade.cursor=(arcade.cursor+1)%n;
  else if(e.code==='ArrowLeft'||e.code==='KeyA')arcade.cursor=(arcade.cursor+n-1)%n;
  else if(e.code==='ArrowUp'||e.code==='KeyW')setDiff(arcade.difficulty+1);
  else if(e.code==='ArrowDown'||e.code==='KeyS')setDiff(arcade.difficulty-1);
  else if(e.code==='Tab')arcade.cycleMode();
  else if(e.code==='KeyK'){if(arcade.cycleChapter())game.sfx('ui_round_start',{vol:.5,rate:1.4})}   // Story: Kapitel wählen (nur freigeschaltete)
  else if(e.code==='KeyC'){if(arcade.cycleSkin(SLOTS()[arcade.cursor]))saveSkins()}
  else if(e.code==='KeyE'&&CHARACTERS.custom){arcade.cursor=CI();openStudio()}
  else if(e.code==='Enter'||e.code==='Space'||e.code==='KeyJ')startFight(arcade.cursor);
  e.preventDefault();return}
 if(e.code==='F2'){game.debug=!game.debug;e.preventDefault()}
 if(e.code==='Enter'||e.code==='KeyR')arcade.confirm();
 if(e.code==='Escape'&&(arcade.state==='gameover'||arcade.state==='victory'||arcade.state==='vsover'))arcade.toSelect()});
// Fenster verlassen: KEIN automatisches Pausenmenü mehr (Demokämpfe auf der Startseite laufen im Hintergrund weiter)
// ---- Game-Loop: Akkumulator, Schrittlänge folgt dem Spieltempo ----
let last=performance.now(),acc=0,slowAcc=0,autoT=0;
function assignPads(){const l=navigator.getGamepads?[...navigator.getGamepads()]:[],pads=l.map((g,i)=>g&&g.connected?i:-1).filter(i=>i>=0);
 kb.padIndex=pads.length?pads[0]:-1;kbV1.padIndex=pads.length>1?pads[0]:-1;kbV2.padIndex=pads.length>1?pads[1]:(pads.length?pads[0]:-1)}   // 1 Pad = Spieler 2 (Spieler 1 nutzt Tastatur), 2 Pads = je Spieler eins
// ---- Controller (PS4 / PS5 / Xbox): im Kampf liest KeyboardInput.pollPad den Controller direkt; hier: Verbindungs-Hinweis + Bedienung aller Menüs (Belegung: core/gamepad.js menuKey) ----
const padToast=(txt,ok)=>{let t=$('padtoast');if(!t){t=document.createElement('div');t.id='padtoast';document.body.appendChild(t)}t.textContent=txt;t.className=ok?'ok':'err';clearTimeout(padToast.t);padToast.t=setTimeout(()=>t.classList.add('hidden'),3500)};
addEventListener('gamepadconnected',e=>padToast('🎮 '+padLabel(e.gamepad)+' verbunden',true));
addEventListener('gamepaddisconnected',e=>{padToast('🎮 '+padLabel(e.gamepad)+' getrennt',false);
 if(arcade.state==='fight'&&!menuOpen&&!netMatch&&!intro.active&&!startOpen&&[p1.input,p2.input].some(k=>k&&k.padIndex===e.gamepad.index))setMenu(true)});   // Controller des laufenden Kampfs weg -> Pause
const padNav=new PadNav();
function padPause(n){   // Canvas-Menü: ↑↓ Auswahl, ←→ Wert/Reiter, ✕ bestätigen, ○/Options schließen
 if(n==='options'||n==='circle'){setMenu(false);return}
 if(n==='l1'){showTab(tab-1);return}if(n==='r1'){showTab(tab+1);return}
 if(n==='up')menuUi.move(-1);else if(n==='down')menuUi.move(1);
 else if(n==='left')menuUi.horiz(-1);else if(n==='right')menuUi.horiz(1);
 else if(n==='cross')menuUi.activate();
}
function padMenu(now){
 if(shopClip.active)return;
 const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(g=>g&&g.connected):[];if(!pads.length&&!padNav.prev.size)return;
 let screen;
 if(intro.active)screen='intro';else if(panelsOpen()&&!menuIsEditor)screen=null;else if(menuOpen)screen='pause';
 else if(netMatch&&netMatch.phase!=='pick')screen='online';else if(startOpen)screen='start';else if(arcade.state==='fight')screen=game.story&&((game.story.dealer&&game.story.dealer.active)||(game.story.cine&&game.story.cine.active))?'dealer':'fight';
 else if(arcade.state==='select'&&renderer.sel.launching)screen=null;else if(arcade.state==='select'&&arcade.pvp&&!renderer.lootUi.open)screen='versus';else screen='menu';
 const over=['clear','gameover','victory','vsover'].includes(arcade.state);
 for(const e of padNav.poll(now,pads,screen!==null)){
  if(screen==='pause'){padPause(e.name);continue}
  if(e.name==='cross'&&over&&arcade.t<45)continue;   // wildes ✕-Hämmern am Kampfende überspringt den End-Bildschirm nicht
  const v=arcade.vs,who=pads.length>1?(e.slot===0?1:2):(v&&v.step===0&&v.locked[0]&&!v.locked[1]?2:1);   // 2 Controller = je Spieler einer; 1 Controller wählt erst für Spieler 1, dann für Spieler 2
  const k=menuKey(e.name,{screen,who,ask:netLeaveAsk||arcade.state==='vsover'});
  if(k)for(const t of['keydown','keyup'])dispatchEvent(new KeyboardEvent(t,{code:k,key:k,bubbles:true,cancelable:true}))}}
function loop(now){if(intro.active){last=now;padMenu(now);sound.music('menu');requestAnimationFrame(loop);return}   // Intro: Spiel steht still, aber die Menümusik läuft schon
 const titleOn=startOpen&&start&&start.classList.contains('go')&&!start.classList.contains('min');
 if(titleOn){if(!titleFx.running)replayTitle();titleFx.draw(now)}else if(titleFx.running){titleFx.stop();titleFx.cv.classList.remove('on')}
 assignPads();padMenu(now);const dt=now-last;
 {const showBtns=(startOpen||arcade.state==='select')&&!menuOpen&&!studioIsOpen()&&!bgUi.isOpen&&!musicUi.isOpen&&!renderer.sel.launching&&!renderer.lootUi.open;bgUi.setBtn(showBtns);musicUi.setBtn(showBtns)}   // Hintergrund-Knopf nur im Titelmenü + in den Auswahlbildschirmen
 {const mn=menuish();if(mn&&!curWas)curShow();curWas=mn;   // Menü betreten: Zeiger zeigen, nach 2 s Ruhe weg
  if(mn){const hr=hoverTarget();renderer.hov.want=hr;renderer.sel.hovR=arcade.state==='select'?hr:null;canvas.style.cursor=hr?'pointer':'';renderer.endBtns=arcade.state!=='select'?endBtns():null;renderer.endHot=endHot}
  else{document.body.classList.remove('nocur','curon');canvas.style.cursor='';renderer.hov.want=null;renderer.sel.hovR=null;renderer.endBtns=null}}sound.music(startOpen?'menu':musicFor());   // Titelmusik auf der Startseite, sonst Menü- / Kampf-Track
 if(gfxMode==='auto'&&!startOpen&&!menuOpen&&!document.hidden&&dt<500){autoT+=dt;slowAcc=Math.max(0,slowAcc+(dt>26?dt-16:-4));   // dauerhaft unter ~38 FPS => eine Stufe runter (nach 1,5 s Eingewöhnung)
  if(autoT>1500&&slowAcc>350&&GFX.level>0){setGfx(GFX.level-1);keepBloom();renderer.applyGfx();resize();slowAcc=0;autoT=0}}
 acc+=Math.min(100,dt);last=now;const STEP=1000/(60*(netMatch?SPEED:speed)*(startOpen?(demo&&demo.game?demo.game.timeScale||1:1):(game.timeScale||1)));   // Online: festes Tempo (beide Geräte müssen gleich schnell rechnen)
 while(acc>=STEP){if(startOpen){demo.step()}
  else if(netMatch&&netMatch.phase!=='pick'){if(arcade.state!=='select'&&netMatch.step())arcade.update();else{acc=netMatch&&netMatch.phase==='play'?Math.min(acc,STEP*3):0;break}}   // Online: nur rechnen, wenn die Eingabe des Gegners da ist (Lockstep)
  else if(!menuOpen&&!devUi.isOpen&&arcade.state!=='select'){game.step();arcade.update()}acc-=STEP}
 if(netMatch){netMatch.flush();netMatch.poll()}netBarUpdate();
 if(editorUi&&editorUi.open){
  const u=renderer.g,s=renderer.scale;
  u.setTransform(1,0,0,1,0,0);u.clearRect(0,0,renderer.cv.width,renderer.cv.height);u.setTransform(s,0,0,s,0,0);
  u.fillStyle='#05040f';u.fillRect(0,0,W,H);
  renderer.hud._hot=editorUi.hoverRect||null;
  editorUi.draw(u,now/1000);
 }else if(menuOpen){
  // Menü offen: Szene einfrieren. Kein WebGL-Postprocessing, kein Demokampf-Render pro Frame –
  // nur der letzte Snapshot + das Canvas-Menü. Das senkt die Input-Latenz massiv.
  const u=renderer.g,s=renderer.scale;
  u.setTransform(1,0,0,1,0,0);u.clearRect(0,0,renderer.cv.width,renderer.cv.height);u.setTransform(s,0,0,s,0,0);
  u.fillStyle='#05040f';u.fillRect(0,0,W,H);
  if(renderer.hud.backdrop){u.globalAlpha=.32;u.drawImage(renderer.hud.backdrop,0,0,W,H);u.globalAlpha=1}
  renderer.hud._hot=menuUi.hoverRect||null;   // echte kPlate-Hover-Leuchten der Knöpfe
  menuUi.draw(u,now/1000);
 }else{if(startOpen)renderer.drawDemo(demo.game);else renderer.draw(game)}
 requestAnimationFrame(loop)}
requestAnimationFrame(loop);
sound.unlock();sound.music('menu');   // Menümusik schon beim Intro: Audio sofort vorbereiten (Browser geben es frei, sobald sie dürfen, spätestens bei der ersten Taste/Klick)
intro.start();   // als Letztes: alles ist eingerichtet, das Video startet sofort (kein Startknopf), die Menümusik setzt ein, sobald der Browser Ton erlaubt
new TouchPad().mount();   // Touch-Steuerung: erscheint nur auf Handy/Tablet (löst dieselben Tasten aus wie die Tastatur)
// Test-/Debug-Hooks (für e2e-Tests) nur lokal (localhost, Datei, LAN) – auf dem öffentlichen Host sind keine Spiel-Objekte per Browser-Konsole erreichbar
if(_localHost){window.__net=()=>netMatch;window.__intro=intro;window.__shopclip=shopClip;window.__music=musicUi;window.__dev=devUi;window.__bgui=bgUi;window.__reveal=lootReveal;window.__lootOpen=lootOpen;window.__renderer=renderer;window.__demo=demo;window.__game=game;window.__arcade=arcade;window.__menuUi=menuUi;window.__editorUi=()=>editorUi};
