import{CHARACTERS}from'../core/characters.js';
import{CUS_SHEETS,CUS_ANIMS,CUS_ANIM_LABELS,CUS_ATLAS_W,CUS_STAND_H,CUS_AIR_CENTER,CUS_TEMPLATES,CUS_LIMITS,CUS_DEFAULT,CUS_MOVE_GROUPS,CUS_MOVE_KEYS,CUS_MAX_MOVE_FRAMES,CUS_ADJ_LIMITS,CUS_ADJ_DEFAULT,CUS_MOVE_SPECS,cusMovePrompt,cusDetectGrid,cusMoveKeyFromName,cusKeyOut,cusPlanSheet,cusBuildAnims,cusCompleteAnims,cusClean,cusMakeChar,cusPrompt,
 cusCleanMoves,cusCleanProps,cusFrameGeom,cusMoveAnims,cusMoveImgs,cusMoveName,cusNewId,cusPlanImage,cusPlanMoveSheet,cusMvMove,cusMvRemove,cusMvInsert,cusMvReplace,cusMasterPrompt,cusSheetKeyFromName,cusGalleryGroups,cusIsAirVariant,cusFrameGroup,CUS_BASE_SHEETS}from'../core/custom.js';
import{registerSpriteChar,SPRITE_CHARS,sheet}from'./sprites.js';
import{mountPanelFx}from'./panelfx.js';
import{buildAiPane}from'./aistudio.js';
import{ovrAll,ovrSet,ovrReset,ovrHas,ovrSpriteAnims}from'../core/overrides.js';
import{isLocalDev}from'../core/devhost.js';
import{cloudOn,cloudUser,cloudPoolList,cloudPoolPut,cloudPoolDelete,cloudPoolError,CL_POOL_IMG}from'../core/cloud.js';
// Eigene Figur: Editor-Fenster (Upload der Sprite-Sheets, Vorschau, Werte, Speichern). Die Bildverarbeitung läuft komplett im Browser, gespeichert wird in IndexedDB.
// Reiter „Einzelne Moves“ (Move-Editor): jede Attacke/Bewegung bekommt eigene Frames (Sheet oder Einzelbilder), einzelne Frames sind austauschbar, löschbar und umsortierbar; Logik in core/custom.js (cusPlanMoveSheet, cusPlanImage, cusMoveAnims …).
// Logik (Hintergrund, Raster, Maßstab, Animationen): core/custom.js. Draußen nutzbar: studioOpen / studioIsOpen / studioLoadSaved / studioDelete / studioHas.
const STUDIO=(()=>{
 const LOCAL_DEV=isLocalDev();   // wie die Entwicklerkonsole: eingebaute Figuren nur lokal bearbeitbar
 const S={open:false,profile:{...CUS_DEFAULT},desc:'',files:{},cache:{},built:null,saved:null,gen:0,timer:0,raf:0,url:null,ui:null,onDone:null,loose:[],
   moves:{},imgs:{},undo:[],redo:[],tab:'sheets',mv:{key:'punch',sel:0,hold:false,mode:'sheet',cols:3,rows:2,auto:true,calib:true,append:false,pick:'import',hl:-1},ready:false,busy:0,q:Promise.resolve(),over:[],adjSnap:null,packRaf:0};
 const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
 const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const tick=()=>new Promise(r=>setTimeout(r,0));
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 // ---- Speicher (IndexedDB) ----
 const idb=()=>new Promise((ok,no)=>{try{const r=indexedDB.open('hitisop',1);r.onupgradeneeded=()=>r.result.createObjectStore('custom');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});
 const tx=async(mode,fn)=>{const db=await idb();return new Promise((ok,no)=>{const t=db.transaction('custom',mode),r=fn(t.objectStore('custom'));t.oncomplete=()=>{db.close();ok(r&&r.result)};t.onerror=()=>{db.close();no(t.error)};t.onabort=()=>{db.close();no(t.error)}})};
 // ---- Figuren-Bibliothek: beliebig viele eigene Figuren; die gewählte ist im Spiel aktiv (Slot „custom“) ----
 // Speicher: 'lib:<id>' = eine Figur, 'index' = {ids (Reihenfolge), active (im Spiel), names}. Der alte Einzel-Eintrag 'fighter' wird beim ersten Start automatisch übernommen.
 const LIB='lib:';
 async function getIndex(){let ix=null;try{ix=await tx('readonly',s=>s.get('index'))}catch(e){}
  if(ix&&Array.isArray(ix.ids))return{ids:ix.ids.filter(x=>typeof x==='string'),active:ix.active||null,names:ix.names&&typeof ix.names==='object'?{...ix.names}:{}};
  try{const old=await tx('readonly',s=>s.get('fighter'));
   if(old&&old.meta&&old.atlas){const id=cusNewId(),names={[id]:cusClean(old.profile).name};
    await tx('readwrite',s=>{s.put(old,LIB+id);s.put({ids:[id],active:id,names},'index');s.delete('fighter')});return{ids:[id],active:id,names}}}catch(e){}
  return{ids:[],active:null,names:{}}}
 function refreshLib(){const u=S.ui;if(!u)return;const ix=S.ix||{ids:[],active:null,names:{}};u.fig.innerHTML='';const gc=el('optgroup');gc.label='Eigene Figuren';u.fig.appendChild(gc);
  for(const id of ix.ids){const o=el('option');o.value=id;o.textContent=(ix.names[id]||'FIGUR')+(id===ix.active?'  · im Spiel':'');gc.appendChild(o)}
  if(!S.cur){const o=el('option');o.value='__new';o.textContent='＋ Neue Figur (noch nicht gespeichert)';u.fig.appendChild(o);u.fig.value='__new'}
  const gb=el('optgroup');gb.label='Spielfiguren';u.fig.appendChild(gb);   // eingebaute Figuren: nur lokal änderbar (wie die Entwicklerkonsole)
  if(LOCAL_DEV)for(const id of BASE_IDS()){const o=el('option');o.value='base:'+id;o.textContent=CHARACTERS[id].name+' · '+id+(ovrHas(id)?' · angepasst':'');gb.appendChild(o)}
  else{const o=el('option');o.value='__locked';o.disabled=true;o.textContent='nur auf localhost änderbar';gb.appendChild(o)}
  u.fig.value=S.base&&LOCAL_DEV?'base:'+S.base:S.cur||'__new';u.newBtn.disabled=!S.cur&&!S.base}
 function syncUi(){if(!S.ui)return;fillForm();refreshAll();fillAnims();applyMode();refreshLib();if(S.tab==='moves')setTab('moves')}
 const leaveOk=()=>!S.dirty||confirm('Ungespeicherte Änderungen an dieser Figur gehen verloren. Trotzdem wechseln?');
 async function switchFig(id){if(id.startsWith('base:'))return LOCAL_DEV?openBase(id.slice(5)):refreshLib();if(id==='__new')return newFig();if(id===S.cur&&!S.base)return refreshLib();if(!leaveOk())return refreshLib();S.base=null;setLimits(false);
  try{const ix=await getIndex();ix.active=id;await tx('readwrite',s=>s.put({ids:ix.ids,active:ix.active,names:ix.names},'index'));S.ix=ix}catch(e){}
  if(await loadFig(id)){syncUi();setStatus('„'+S.profile.name+'“ ist jetzt deine Figur im Spiel.')}else{syncUi();setStatus('Diese Figur konnte nicht geladen werden.',1)}}
 function newFig(force){if(!force&&!S.cur&&!S.base)return;if(!force&&!leaveOk())return;S.base=null;setLimits(false);   // die gespeicherten Figuren bleiben unverändert; die im Spiel aktive wechselt erst beim Speichern
  S.cur=null;S.dirty=false;S.gen++;clearTimeout(S.timer);S.timer=0;S.saved=null;S.built=null;S.files={};S.cache={};S.moves={};S.imgs={};S.undo=[];S.redo=[];S.ready=false;
  const n=((S.ix&&S.ix.ids.length)||0)+1;S.profile={...CUS_DEFAULT,name:n>1?'FIGUR '+n:CUS_DEFAULT.name};S.desc='';syncUi();setStatus('Neue Figur – deine gespeicherten Figuren bleiben erhalten.')}
 // ---- Ersatz-Sprites: ein Sprite-Satz (CHARACTERS[id].sprites) wird durch einen selbst gebauten ersetzt; alle Figuren/Bosse mit diesem Satz ziehen mit. Gespeichert als 'spr:<Satz>' ----
 const SPR='spr:',SPR_ORIG={};
 const sprOf=id=>CHARACTERS[id]&&CHARACTERS[id].sprites;
 // Original-Sprites einer Spielfigur (vor jedem Ersatz) = Basis für „gezielt austauschen oder erweitern“: geänderte Moves werden darübergelegt, alles andere bleibt wie im Original
 const origSet=sid=>{const o=SPR_ORIG[sid],S0=o?o.S:sid&&sheet(sid),d=o?o.def:SPRITE_CHARS[sid];return S0&&S0.meta&&S0.img&&S0.img.complete!==false&&S0.img.width?{S:S0,def:d}:null};
 const cutMap=new Map();   // 'Satz:x,y,w,h' -> Canvas; Luft-Varianten teilen sich ein Bild
 function cutOrig(name){const sid=S.base&&sprOf(S.base),O=sid&&origSet(sid),f=O&&O.S.meta.frames[name];if(!f)return null;const k=sid+':'+f.x+','+f.y+','+f.w+','+f.h;let c=cutMap.get(k);
  if(!c){c=mk(f.w,f.h);c.getContext('2d').drawImage(O.S.img,f.x,f.y,f.w,f.h,0,0,f.w,f.h);cutMap.set(k,c)}return{canvas:c,w:f.w,h:f.h,ox:f.ox,oy:f.oy}}
 // Original-Frame als eigenes Move-Frame übernehmen: Pixel kopiert, Anker bleibt, die Größenkorrektur der Figur (frameSc, Luft-Varianten erben vom Basis-Frame) wandert in die Feinabstimmung
 function takeOrig(name){const c=cutOrig(name);if(!c)return null;const O=origSet(sprOf(S.base)),fs=(O&&O.def&&O.def.frameSc)||{},sc=fs[cusIsAirVariant(name,O&&O.S.meta.frames)?name.slice(0,-1):name]||1;
  const cp=mk(c.w,c.h);cp.getContext('2d').drawImage(c.canvas,0,0);const img=cusNewId();S.imgs[img]={canvas:cp};
  return{id:cusNewId(),img,w:c.w,h:c.h,ox:c.ox,oy:c.oy,air:false,adj:{...CUS_ADJ_DEFAULT,s:Math.min(CUS_ADJ_LIMITS.s[1],Math.max(CUS_ADJ_LIMITS.s[0],sc))}}}
 async function applySprites(sid,meta,blob,merge){const first=!SPR_ORIG[sid];if(first)sheet(sid);   // erst Original initialisieren (setzt dessen Anim-Liste vollständig), dann sichern
  const url=URL.createObjectURL(blob),img=new Image();img.src=url;
  try{await img.decode()}catch(e){await new Promise(r=>{img.onload=r;img.onerror=r})}
  const o=SPR_ORIG[sid]||(SPR_ORIG[sid]={def:SPRITE_CHARS[sid],S:window.__SPRITES__&&window.__SPRITES__[sid]});
  if(o.url)URL.revokeObjectURL(o.url);o.url=url;
  // merge = Original + geänderte Moves: die Figur-Definition (Größe rs/fightScale, Liegepose lie, Frame-Korrekturen frameSc, Pose …) bleibt, nur die Animationen kommen aus dem neuen Atlas
  registerSpriteChar(sid,merge&&o.def?{...o.def,anims:ovrSpriteAnims(o.def.anims,meta.anims)}:{anims:ovrSpriteAnims(o.def&&o.def.anims,meta.anims),fist:[104,-130],height:190});
  (window.__SPRITES__=window.__SPRITES__||{})[sid]={meta,img,replaced:!merge}}
 function restoreSprites(sid){const o=SPR_ORIG[sid];if(!o)return;registerSpriteChar(sid,o.def);if(window.__SPRITES__){if(o.S)window.__SPRITES__[sid]=o.S;else delete window.__SPRITES__[sid]}if(o.url)URL.revokeObjectURL(o.url);delete SPR_ORIG[sid]}
 async function loadSprites(){let keys=[];try{keys=await tx('readonly',s=>s.getAllKeys())}catch(e){}
  for(const k of keys||[]){if(typeof k!=='string'||!k.startsWith(SPR))continue;const sid=k.slice(SPR.length);if(!SPRITE_CHARS[sid])continue;
   try{const r=await tx('readonly',s=>s.get(k));if(r&&r.meta&&r.atlas){if(r.meta.anims){const a=cusCompleteAnims(r.meta.anims);if(a)r.meta.anims=a}await applySprites(sid,r.meta,r.atlas,!!r.merge)}}catch(e){}}}
 // ---- Spielfiguren bearbeiten: Werte der eingebauten Figuren (Name, Leben, Tempo, Schaden, Abwehr, Farbe). Logik + Speicher: core/overrides.js; das Original bleibt jederzeit wiederherstellbar ----
 const BASE_IDS=()=>Object.keys(CHARACTERS).filter(id=>id!=='custom'&&CHARACTERS[id].sprites);
 const BASE_LIM={hp:[50,3000,1],tempo:[40,200,1],dmg:[20,300,1],abwehr:[50,250,1]};   // Regler-Bereiche für Spielfiguren (von Mantis bis Endboss); eigene Figuren behalten CUS_LIMITS
 function setLimits(wide){const u=S.ui;if(!u)return;for(const k of['hp','tempo','dmg','abwehr']){const l=wide?BASE_LIM[k]:[CUS_LIMITS[k][0],CUS_LIMITS[k][1],k==='hp'?10:1];u[k].min=l[0];u[k].max=l[1];u[k].step=l[2]}}
 const baseForm=id=>{const c=CHARACTERS[id];return{name:c.name,template:CUS_DEFAULT.template,hp:Math.round(c.hp),tempo:Math.round(c.walk*100),dmg:Math.round(c.dmg*100),abwehr:Math.round(100/c.def),glow:c.glow||'#ffffff'}};
 // Nur Felder übernehmen, die im Formular wirklich geändert wurden (sonst würde Runden z. B. 1.073 -> 1.07 stillschweigend verändern)
 function readBase(){const u=S.ui,i=S.baseInit,v={name:u.name.value,hp:+u.hp.value,tempo:+u.tempo.value,dmg:+u.dmg.value,abwehr:+u.abwehr.value,glow:u.glow.value},o={};
  if(v.name!==i.name)o.name=v.name;if(v.hp!==i.hp)o.hp=v.hp;if(v.tempo!==i.tempo)o.walk=v.tempo/100;if(v.dmg!==i.dmg)o.dmg=v.dmg/100;if(v.abwehr!==i.abwehr)o.def=100/v.abwehr;if(v.glow!==i.glow)o.glow=v.glow;return o}
 async function loadBase(id){if(!LOCAL_DEV)return;const sid=sprOf(id);S.base=id;S.dirty=false;S.sprDirty=false;S.gen++;clearTimeout(S.timer);S.timer=0;setLimits(true);const f=baseForm(id);S.profile=f;S.baseInit={...f};
  S.built=null;S.cache={};S.files={};S.moves={};S.imgs={};S.undo=[];S.redo=[];S.ready=false;S.saved=null;S.desc='';   // Editor-Zustand = Ersatz-Sprites dieser Figur (leer, solange das Original gilt)
  try{const r=await tx('readonly',s=>s.get(SPR+sid));if(r&&r.meta&&r.atlas&&S.base===id){S.desc=r.desc||'';S.files=r.files||{};S.moves=cusCleanMoves(r.moves);
    for(const mid of cusMoveImgs(S.moves))if(r.frameBlobs&&r.frameBlobs[mid])S.imgs[mid]={blob:r.frameBlobs[mid]};
    S.saved={profile:S.profile,meta:r.meta,atlasBlob:r.atlas,files:S.files,moves:JSON.parse(JSON.stringify(S.moves)),merge:!!r.merge}}}catch(e){}
  if(S.base!==id)return;syncUi();
  setStatus('Spielfigur „'+CHARACTERS[id].name+'“ ('+id+'): Werte gelten im ganzen Spiel (nicht online). Die Vorschau zeigt '+(S.saved?'deine Ersatz-Sprites':'die Standard-Sprites')+'; eigene Sheets ersetzen den Sprite-Satz „'+sid+'“ für alle Figuren, die ihn nutzen.')}
 function openBase(id){if(!LOCAL_DEV||!CHARACTERS[id])return refreshLib();if(!leaveOk())return refreshLib();loadBase(id)}
 async function saveBase(){const id=S.base,sid=sprOf(id);if(!LOCAL_DEV||!id)return;
  if(S.sprDirty){   // Ersatz-Sprites: wie bei einer eigenen Figur zuerst bauen und prüfen (Idle nötig), erst dann irgendetwas speichern
   if(S.timer){clearTimeout(S.timer);S.timer=0;await rebuild()}
   let meta=null,blob=null,merge=false;   // merge = Original + geänderte Moves (eingebaute Figur), sonst kompletter Ersatz
   if(S.built){if(!S.built.anims||!S.built.real.idle){setStatus('Es fehlt noch „Idle“ (Sheet „Idle – Teil 1“ oder eigene Frames im Reiter „Einzelne Moves“) – ohne das geht es nicht.',1);return}
    meta={frames:S.built.frames,standH:CUS_STAND_H,anims:S.built.anims};blob=await toBlob(S.built.canvas);merge=!!S.built.merged}
   else if(S.saved&&S.saved.meta){meta=S.saved.meta;blob=S.saved.atlasBlob;merge=!!S.saved.merge}
   if(meta){setStatus('Speichere …');const mv=cusCleanMoves(S.moves),fb={};
    for(const mid of cusMoveImgs(mv)){const e=S.imgs[mid];if(!e)continue;if(!e.blob)e.blob=await canvasPng(e.canvas);fb[mid]=e.blob}
    try{await tx('readwrite',s=>s.put({v:2,merge:merge?1:0,desc:S.desc,files:S.files,meta,atlas:blob,moves:mv,frameBlobs:fb},SPR+sid));await applySprites(sid,meta,blob,merge)}
    catch(e){alert('Die Sprites konnten nicht dauerhaft im Browser gespeichert werden (nur für diese Sitzung).');try{await applySprites(sid,meta,blob,merge)}catch(x){}}}}
  const ok=ovrSet(id,{...ovrAll()[id],...readBase()});
  if(!ok)alert('Die Änderung konnte nicht dauerhaft im Browser gespeichert werden (nur für diese Sitzung).');S.dirty=false;S.sprDirty=false;close()}
 async function resetBase(){const id=S.base,sid=sprOf(id);if(!LOCAL_DEV||!id||!confirm('Alle Änderungen an „'+CHARACTERS[id].name+'“ ('+id+') zurücksetzen – Werte und eigene Sprites?'))return;
  ovrReset(id);try{await tx('readwrite',s=>s.delete(SPR+sid))}catch(e){}restoreSprites(sid);await loadBase(id);setStatus('Zurückgesetzt – wieder die Originalwerte und Original-Sprites.')}
 async function leaveBase(){S.base=null;S.dirty=false;setLimits(false);   // zurück zur eigenen Figur (gespeicherter Stand), sonst leerer Editor
  try{const ix=await getIndex();S.ix=ix;const id=S.cur&&ix.ids.includes(S.cur)?S.cur:ix.ids.includes(ix.active)?ix.active:ix.ids[0];if(id&&await loadFig(id)){syncUi();return}}catch(e){}
  newFig(true)}
 function applyMode(){const u=S.ui;if(!u)return;const b=!!S.base;
  for(const e of[u.tplRow,u.fightBtn])e.style.display=b?'none':'';   // Spielfiguren behalten ihre eigenen Moves (keine Vorlage); „Speichern & kämpfen“ gibt es nur für die eigene Figur
  u.title.innerHTML=b?'SPIEL<span>FIGUR</span>':'EIGENE <span>FIGUR</span>';
  u.del.textContent=b?'Zurücksetzen':'Figur löschen';u.del.hidden=b?!(ovrHas(S.base)||S.saved):!S.saved}
 const toBlob=async c=>{let b=await new Promise(r=>c.toBlob(r,'image/webp',.92));if(!b)b=await new Promise(r=>c.toBlob(r,'image/png'));return b};
 // ---- Bildverarbeitung ----
 async function decode(file){const bm=await createImageBitmap(file),w=bm.width,h=bm.height;
  if(w*h>50e6){if(bm.close)bm.close();throw new Error('Bild zu groß (über 50 Megapixel)')}
  const c=mk(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);if(bm.close)bm.close();return{c,x,w,h}}
 function cropScale(src,f){let cur=mk(f.sw,f.sh);cur.getContext('2d').drawImage(src,f.sx,f.sy,f.sw,f.sh,0,0,f.sw,f.sh);   // schrittweise halbieren = weniger Treppchen als ein großer Sprung
  while(cur.width/2>=f.dw&&cur.height/2>=f.dh){const n=mk(Math.ceil(cur.width/2),Math.ceil(cur.height/2)),g=n.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cur,0,0,cur.width,cur.height,0,0,n.width,n.height);cur=n}
  const o=mk(f.dw,f.dh),g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cur,0,0,cur.width,cur.height,0,0,f.dw,f.dh);return o}
 async function processSheet(key,file){const out={file,frames:[],notes:[],error:null};
  try{const{c,x,w,h}=await decode(file),id=x.getImageData(0,0,w,h);out.method=cusKeyOut(id.data,w,h);x.putImageData(id,0,0);
   const plan=cusPlanSheet(key,id.data,w,h);out.notes=plan.notes;
   if(plan.error)out.error=plan.error;else for(const f of plan.frames)out.frames.push({name:f.name,ox:f.ox,oy:f.oy,canvas:cropScale(c,f)});
   c.width=c.height=0}catch(e){out.error=String(e&&e.message||e)}
  return out}
 // ---- KI-Designer (Reiter „KI-Designer“, Logik in core/ai-*.js, Oberfläche in render/aistudio.js) ----
 // Neue Figur für ein KI-Ergebnis anlegen: bestehende Figuren bleiben unberührt, bei ungespeicherten Änderungen wird gefragt
 function aiBegin(profile,desc){if(S.dirty&&!confirm('Die aktuelle Figur hat ungespeicherte Änderungen. Für die KI-Figur wird eine NEUE Figur angelegt – deine gespeicherten Figuren bleiben erhalten, ungespeicherte Änderungen an dieser gehen aber verloren. Fortfahren?'))return false;
  newFig(true);S.profile={...S.profile,...cusClean(profile)};S.desc=desc;syncUi();return true}
 // Sheet prüfen wie beim normalen Import (Hintergrund entfernen, Raster/Zellen) – ohne es schon in die Figur zu übernehmen
 async function validateSheet(key,blob){try{const{c,x,w,h}=await decode(blob),id=x.getImageData(0,0,w,h);cusKeyOut(id.data,w,h);const plan=cusPlanSheet(key,id.data,w,h);c.width=c.height=0;
   return plan.error?{ok:false,error:plan.error}:{ok:true,notes:plan.notes||[]}}catch(e){return{ok:false,error:String(e&&e.message||e)}}}
 function pack(list){const by=new Map();for(const f of list){if(!by.has(f.canvas))by.set(f.canvas,[]);by.get(f.canvas).push(f)}   // Frames mit demselben Bild (Luft-Varianten) teilen sich eine Stelle im Atlas
  const items=[...by.keys()].sort((a,b)=>b.height-a.height);let x=0,y=0,rh=0;const pos=[];
  for(const c of items){const w=c.width,h=c.height;if(x+w>CUS_ATLAS_W){x=0;y+=rh+2;rh=0}pos.push([c,x,y]);x+=w+2;rh=Math.max(rh,h)}
  const cv=mk(CUS_ATLAS_W,Math.max(1,y+rh+2)),g=cv.getContext('2d'),frames={};
  for(const[c,px,py]of pos){g.drawImage(c,px,py);for(const f of by.get(c))frames[f.name]={x:px,y:py,w:c.width,h:c.height,ox:f.ox,oy:f.oy}}
  return{canvas:cv,frames}}
 const keyFromName=cusSheetKeyFromName;   // Dateiname -> Sheet (Logik in core/custom.js)
 // ---- Aufbau der Figur ----
 async function rebuild(){const my=++S.gen;setStatus('Verarbeite Bilder …');await decodeImgs();if(my!==S.gen)return;
  for(const sh of CUS_SHEETS){const f=S.files[sh.key];if(!f){delete S.cache[sh.key];continue}
   if(!S.cache[sh.key]||S.cache[sh.key].file!==f){S.cache[sh.key]={file:f,pending:true};refreshSlots();await tick();if(my!==S.gen)return;
    S.cache[sh.key]=await processSheet(sh.key,f);if(my!==S.gen)return;refreshSlots()}}
  repack();S.ready=true;refreshAll();
  {const bad=[],warn=[];for(const sh of CUS_SHEETS){const c=S.cache[sh.key];if(!c||c.pending)continue;if(c.error)bad.push(sh.label+': '+c.error);else if(c.notes&&c.notes.length)warn.push(sh.label+': '+c.notes[0])}
   const more=n=>n>1?` (+${n-1} weitere im Reiter „Sheets“)`:'';setStatus(bad.length?'Fehler – '+bad[0]+more(bad.length):warn.length?'Hinweis – '+warn[0]+more(warn.length):'',!!bad.length)}}
 const schedule=()=>{S.dirty=true;S.sprDirty=true;clearTimeout(S.timer);S.timer=setTimeout(rebuild,250)};
 function setFile(key,file){if(file)S.files[key]=file;else delete S.files[key];schedule();refreshSlots()}
 function addFiles(list){S.loose=[];let first=null;
  for(const f of list){if(!/^image\//.test(f.type)&&!/\.(png|jpe?g|webp)$/i.test(f.name)){S.loose.push(f.name);continue}
   const k=keyFromName(f.name);if(!k)S.loose.push(f.name);else{S.files[k]=f;if(!first)first=k}}
  if(first)focusAnim(first);schedule();refreshSlots();refreshReport()}
  // ---- Move-Editor: eigene Frames je Animation (Reiter „Einzelne Moves“) ----
 // Daten: S.moves[key]={frames:[Frame],props} (Logik in core/custom.js), Bilder liegen in S.imgs[img]={canvas,blob}. Ein Move mit Frames überschreibt Sheet und Behelf.
 // Jede Änderung läuft durch edit(): vorbereiten (Sheets verarbeiten), Undo-Schritt merken, ändern, Atlas neu packen -> die Vorschau zeigt es sofort.
 const natCmp=(a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true});
 const isImg=f=>/^image\//.test(f.type)||/\.(png|jpe?g|webp)$/i.test(f.name);
 const ovr=key=>S.moves[key]&&S.moves[key].frames.length?S.moves[key]:null;
 const canvasPng=c=>new Promise(r=>c.toBlob(r,'image/png'));
 async function blobCanvas(b){const bm=await createImageBitmap(b),c=mk(bm.width,bm.height);c.getContext('2d').drawImage(bm,0,0);if(bm.close)bm.close();return c}
 async function decodeImgs(){let lost=0;   // gespeicherte Frame-Bilder (Blobs) -> Canvas; fehlende Bilder werden samt Frame entfernt
  for(const id of cusMoveImgs(S.moves)){const e=S.imgs[id];if(e&&e.canvas)continue;try{if(!e||!e.blob)throw 0;e.canvas=await blobCanvas(e.blob)}catch(x){delete S.imgs[id];lost++}}
  if(lost){for(const k of Object.keys(S.moves)){S.moves[k].frames=S.moves[k].frames.filter(f=>S.imgs[f.img]);if(!S.moves[k].frames.length)delete S.moves[k]}setStatus(`${lost} Frame-Bild${lost>1?'er':''} fehlen im Speicher – die Frames wurden entfernt.`,1)}}
 const rc=new Map();   // skalierte Frame-Bilder zwischenspeichern
 function renderFrame(fr){const e=S.imgs[fr.img];if(!e||!e.canvas)return null;const g=cusFrameGeom(fr),src=e.canvas;if(src.width===g.dw&&src.height===g.dh)return src;
  const k=fr.img+'|'+g.dw+'x'+g.dh;let c=rc.get(k);if(!c){c=cropScale(src,{sx:0,sy:0,sw:src.width,sh:src.height,dw:g.dw,dh:g.dh});rc.set(k,c);if(rc.size>400)rc.delete(rc.keys().next().value)}return c}
 // Atlas aus Sheet-Frames + Move-Frames neu packen und Animationen bauen (Priorität: Move-Frames > Sheet > Behelf); nicht benutzte Frames fallen heraus
 function repack(){const list=[];for(const k in S.cache){const c=S.cache[k];if(c.frames)list.push(...c.frames)}
  const sheetReal=cusBuildAnims(new Set(list.map(f=>f.name))),ok={};
  for(const k in S.moves){const fr=S.moves[k].frames.filter(f=>renderFrame(f));if(fr.length)ok[k]={...S.moves[k],frames:fr}}
  const own=cusMoveAnims(ok);for(const k in ok)for(const f of ok[k].frames){const g=cusFrameGeom(f);list.push({name:cusMoveName(f.id),canvas:renderFrame(f),ox:g.ox,oy:g.oy})}
  S.over=Object.keys(own).filter(k=>sheetReal[k]);if(!list.length){S.built=null;return}
  const O=S.base&&origSet(sprOf(S.base)),real={...(O&&O.def&&O.def.anims),...sheetReal,...own},anims=cusCompleteAnims(real);let use=list;   // Priorität: eigene Frames > hochgeladene Sheets > Original der Spielfigur
  if(anims){const refs=new Set();for(const a of Object.values(anims))for(const n of a.frames)refs.add(n);use=list.filter(f=>refs.has(f.name));if(!use.length)use=list;
   if(O){const have=new Set(use.map(f=>f.name));for(const n of refs){if(have.has(n))continue;const c=cutOrig(n);if(c)use.push({name:n,canvas:c.canvas,ox:c.ox,oy:c.oy})}}}   // Original-Frames, die die Animationen noch brauchen
  const{canvas,frames}=pack(use);S.built={canvas,frames,real,anims,merged:!!O}}
 async function prepare(){for(let i=0;i<3&&!S.ready;i++)await rebuild()}
 const schedulePack=()=>{cancelAnimationFrame(S.packRaf);S.packRaf=requestAnimationFrame(()=>{repack();refreshAll()})};
 const origAnim=key=>{const O=S.base&&origSet(sprOf(S.base));return O&&O.def&&O.def.anims&&O.def.anims[key]};
 function baseProps(key){const A=S.built,a=A?(A.anims||A.real)[key]:origAnim(key);if(a){const p={...a};delete p.frames;return cusCleanProps(p)}const s=CUS_ANIMS[key];if(!s)return{};const p={...s};delete p.parts;return cusCleanProps(p)}
 // Move eigenständig machen: aktuelle Frames (aus Sheet oder Behelf) werden als eigene Bilder übernommen, nichts geht verloren
 function bake(key){if(ovr(key))return S.moves[key];const A=S.built,a=A?(A.anims||A.real)[key]:origAnim(key),O=S.base&&origSet(sprOf(S.base)),frames=[];
  if(a)for(const n of a.frames){const t=O&&O.S.meta.frames[n]&&takeOrig(n);if(t){frames.push(t);continue}   // Original-Frame: Pixel + Größenkorrektur der Figur übernehmen
   const f=A&&A.frames[n];if(!f)continue;const c=mk(f.w,f.h);c.getContext('2d').drawImage(A.canvas,f.x,f.y,f.w,f.h,0,0,f.w,f.h);const img=cusNewId();S.imgs[img]={canvas:c};
   frames.push({id:cusNewId(),img,w:f.w,h:f.h,ox:f.ox,oy:f.oy,air:f.ox===Math.floor(-f.w/2)&&f.oy===-(CUS_AIR_CENTER+(f.h>>1)),adj:{...CUS_ADJ_DEFAULT}})}
  return S.moves[key]={frames,props:baseProps(key)}}
 // Änderungen laufen nacheinander in einer Warteschlange: ein Klick während der Verarbeitung geht nicht verloren (Bereich bekommt .busy)
 function enqueue(fn,quiet){const run=async()=>{S.busy++;if(!quiet)S.ui.paneM.classList.add('busy');try{return await fn()}catch(e){setStatus(String(e&&e.message||e),1)}finally{if(!--S.busy)S.ui.paneM.classList.remove('busy')}};return S.q=S.q.then(run,run)}
 const edit=fn=>enqueue(async()=>{await prepare();const snap=JSON.stringify(S.moves),r=await fn();if(r===false)return;S.undo.push(snap);if(S.undo.length>40)S.undo.shift();S.redo=[];afterEdit()});
 function afterEdit(){S.dirty=true;S.sprDirty=true;repack();S.mv.sel=Math.max(0,Math.min(S.mv.sel,curLen()-1));refreshAll()}
 const curLen=()=>{const A=curr(),o=ovr(S.mv.key),a=A&&A.anims[S.mv.key];return o?o.frames.length:a?a.frames.length:0};
 function undo(){return enqueue(()=>{if(!S.undo.length)return;S.redo.push(JSON.stringify(S.moves));S.moves=JSON.parse(S.undo.pop());afterEdit()})}
 function redo(){return enqueue(()=>{if(!S.redo.length)return;S.undo.push(JSON.stringify(S.moves));S.moves=JSON.parse(S.redo.pop());afterEdit()})}
 async function loadKeyed(file){const{c,x,w,h}=await decode(file),id=x.getImageData(0,0,w,h);cusKeyOut(id.data,w,h);x.putImageData(id,0,0);return{c,id,w,h}}
 const keepRes=p=>{const r=Math.min(1,2*p.dw/p.sw);return{sx:p.sx,sy:p.sy,sw:p.sw,sh:p.sh,dw:Math.max(1,Math.round(p.sw*r)),dh:Math.max(1,Math.round(p.sh*r))}}   // Bild in bis zu doppelter Spielauflösung behalten (Feinabstimmung bleibt scharf)
 const newFrame=(cv,p,air)=>{const img=cusNewId();S.imgs[img]={canvas:cv};return{id:cusNewId(),img,w:p.dw,h:p.dh,ox:p.ox,oy:p.oy,air:!!air,adj:{...CUS_ADJ_DEFAULT}}};
 async function frameFromFile(file,opts){const{c,id,w,h}=await loadKeyed(file),p=cusPlanImage(id.data,w,h,opts);if(p.error){c.width=c.height=0;throw new Error(file.name+': '+p.error)}
  const cv=cropScale(c,keepRes(p));c.width=c.height=0;return{frame:newFrame(cv,p,opts.air),scale:p.scale,notes:p.notes}}
 function refH(key){const A=curr();if(!A)return CUS_STAND_H;const a=A.anims[key]||A.anims.idle,nm=a&&(a.frames[Math.min(S.mv.sel,a.frames.length-1)]||a.frames[0]),f=nm&&A.frames[nm];return f?f.h:CUS_STAND_H}
 // Sheet für den gewählten Move importieren: ersetzt alle Frames des Moves (Rückgängig möglich)
 // Sheet für einen Move: Raster aus dem Bild erkennen (S.mv.auto, sonst eingestelltes bzw. empfohlenes Raster); Zuschnitt, Kalibrierung und Ankerung wie bei den Sheets
 function importSheet(file,key=S.mv.key){const calib=S.mv.calib,auto=S.mv.auto,sp=CUS_MOVE_SPECS[key];let cols=S.mv.cols,rows=S.mv.rows;
  return edit(async()=>{const{c,id,w,h}=await loadKeyed(file);let gnote='';
   if(auto){const g=cusDetectGrid(id.data,w,h);if(g){cols=g.cols;rows=g.rows;gnote=`Raster ${cols}×${rows} erkannt`}else if(sp){cols=sp.c;rows=sp.r;gnote=`Raster nicht erkennbar – empfohlenes ${cols}×${rows} verwendet`}}
   const plan=cusPlanMoveSheet(id.data,w,h,cols,rows,{calib});
   if(plan.error){c.width=c.height=0;setStatus(CUS_ANIM_LABELS[key]+': '+plan.error,1);return false}
   const frames=plan.frames.slice(0,CUS_MAX_MOVE_FRAMES).map(f=>newFrame(cropScale(c,keepRes(f)),f,!!(sp&&sp.air)));c.width=c.height=0;
   const o0=ovr(key);S.moves[key]={frames,props:o0?o0.props:baseProps(key)};
   if(key===S.mv.key){S.mv.sel=0;S.mv.hold=false;S.mv.cols=cols;S.mv.rows=rows}
   setStatus(`${CUS_ANIM_LABELS[key]}: ${frames.length} Frames importiert`+(gnote?' · '+gnote:'')+(plan.notes.length?' · '+plan.notes.join(' · '):''),0)})}
 // Einzelbilder: where = 'replace' (alle Frames ersetzen), 'end' (anhängen), 'after' (hinter dem gewählten Frame einfügen). Das erste Bild bestimmt den Maßstab, die übrigen folgen ihm.
 function addImages(files,where){files=files.filter(isImg).sort(natCmp);if(!files.length)return;const key=S.mv.key;
  return edit(async()=>{const o0=ovr(key),cur=o0&&o0.frames[S.mv.sel],targetH=cur?cusFrameGeom(cur).dh:refH(key),o=where==='replace'?{frames:[],props:o0?o0.props:baseProps(key)}:bake(key),out=[],notes=[];let scale=0;
   for(const f of files){if(out.length+(where==='replace'?0:o.frames.length)>=CUS_MAX_MOVE_FRAMES){notes.push(`Obergrenze von ${CUS_MAX_MOVE_FRAMES} Frames erreicht`);break}
    const r=await frameFromFile(f,scale?{scale}:{targetH});if(!scale)scale=r.scale;out.push(r.frame);notes.push(...r.notes.map(n=>f.name+': '+n))}
   if(!out.length)return false;
   if(where==='replace'){o.frames=out;S.moves[key]=o;S.mv.sel=0;S.mv.hold=false}else{const at=where==='end'?o.frames.length:S.mv.sel+1;o.frames=cusMvInsert(o.frames,at,...out);S.mv.sel=at}
   setStatus(`${out.length} Bild${out.length>1?'er':''} übernommen`+(notes.length?' · '+notes.join(' · '):''))})}
 function replaceFrame(file){const key=S.mv.key,i=S.mv.sel;   // ein einzelnes Frame austauschen, alles andere bleibt unberührt
  return edit(async()=>{const o=bake(key),old=o.frames[i];if(!old)return false;const r=await frameFromFile(file,{targetH:cusFrameGeom(old).dh,air:old.air});o.frames=cusMvReplace(o.frames,i,r.frame);
   setStatus(`Frame ${i+1} ersetzt`+(r.notes.length?' · '+r.notes.join(' · '):''))})}
 // Sheet-Modus: Dateiname bestimmt den Move (punch.png, hyper.png, duck-schlag.png …); ohne passenden Namen gilt eine einzelne Datei für den gewählten Move. Einzelbilder-Modus: alle Bilder für den gewählten Move.
 function importFiles(files){files=[...files].filter(isImg).sort(natCmp);if(!files.length)return;
  if(S.mv.mode!=='sheet')return addImages(files,S.mv.append?'end':'replace');
  const jobs=files.map(f=>({f,k:cusMoveKeyFromName(f.name)})),hit=jobs.filter(j=>j.k),miss=jobs.filter(j=>!j.k);
  if(!hit.length){if(files.length===1)return importSheet(files[0]);setStatus('Dateinamen passen zu keinem Move (z. B. punch.png, hyper.png, duck-schlag.png) – wähle einen Move und lade nur eine Datei, oder benenne die Dateien um.',1);return}
  const byKey={};for(const j of hit)byKey[j.k]=j.f;const keys=Object.keys(byKey);   // pro Move zählt die letzte Datei
  const first=keys.includes(S.mv.key)?S.mv.key:keys[0];if(first!==S.mv.key)selectMove(first);
  for(const k of keys)importSheet(byKey[k],k);
  if(keys.length>1||miss.length)enqueue(()=>setStatus(`${keys.length} Sheets importiert: ${keys.map(k=>CUS_ANIM_LABELS[k]).join(', ')}`+(miss.length?` · nicht zugeordnet (Name passt zu keinem Move): ${miss.map(j=>j.f.name).join(', ')}`:''),miss.length?1:0),true)}
 function frameOp(kind,arg){const key=S.mv.key,i=S.mv.sel;
  return edit(()=>{const o=bake(key),f=o.frames[i];if(!f)return false;
   if(kind==='del'){o.frames=cusMvRemove(o.frames,i);if(!o.frames.length){delete S.moves[key];setStatus('Der Move hat keine eigenen Frames mehr – es gilt wieder das Sheet bzw. der Behelf.')}else S.mv.sel=Math.min(i,o.frames.length-1)}
   else if(kind==='dup'){if(o.frames.length>=CUS_MAX_MOVE_FRAMES)return false;o.frames=cusMvInsert(o.frames,i+1,{...f,id:cusNewId(),adj:{...f.adj}});S.mv.sel=i+1}
   else if(kind==='left'||kind==='right'){const j=i+(kind==='left'?-1:1);if(j<0||j>=o.frames.length)return false;o.frames=cusMvMove(o.frames,i,j);S.mv.sel=j}
   else if(kind==='drag'){if(arg<0||arg>=o.frames.length||arg===i)return false;o.frames=cusMvMove(o.frames,i,arg);S.mv.sel=arg}
   else if(kind==='adjreset')f.adj={...CUS_ADJ_DEFAULT}
   else if(kind==='copy'||kind==='move'){const dest=arg;if(!dest||dest===key)return false;const d=bake(dest);if(d.frames.length>=CUS_MAX_MOVE_FRAMES)return false;
    d.frames=cusMvInsert(d.frames,d.frames.length,{...f,id:cusNewId(),adj:{...f.adj}});
    if(kind==='move'){o.frames=cusMvRemove(o.frames,i);if(!o.frames.length)delete S.moves[key];else S.mv.sel=Math.min(i,o.frames.length-1)}
    setStatus(`Frame ${kind==='copy'?'kopiert':'verschoben'} nach „${CUS_ANIM_LABELS[dest]}“`)}})}
 function resetMove(){const key=S.mv.key;return edit(()=>{if(!ovr(key)){setStatus('Dieser Move hat keine eigenen Frames.');return false}delete S.moves[key];S.mv.sel=0;S.mv.hold=false;setStatus('Eigene Frames verworfen – es gilt wieder das Sheet bzw. der Behelf.')})}
 function setProps(p){const key=S.mv.key;return edit(()=>{const o=bake(key);if(!o.frames.length)return false;o.props=cusCleanProps({...o.props,...p})})}
 // Schieberegler: viele Eingaben in Folge ergeben nur einen Undo-Schritt (adjDone beim Loslassen). Beides läuft über die Warteschlange (leise, ohne Fortschritts-Mauszeiger):
 // so findet „change“ direkt nach „input“ (Tastatur, Klick auf die Leiste) den gemerkten Zustand immer schon vor und der Undo-Schritt geht nicht verloren.
 function adjInput(fn){const key=S.mv.key,sel=S.mv.sel;return enqueue(async()=>{await prepare();const snap=S.adjSnap||JSON.stringify(S.moves);S.adjSnap=snap;bake(key);const f=S.moves[key].frames[sel];if(!f)return;fn(f);schedulePack()},true)}
 function adjDone(){return enqueue(()=>{if(S.adjSnap){S.undo.push(S.adjSnap);if(S.undo.length>40)S.undo.shift();S.redo=[];S.adjSnap=null;refreshMoves()}},true)}
 function setTab(t){const u=S.ui;S.tab=t;u.paneS.classList.toggle('hidden',t!=='sheets');u.paneM.classList.toggle('hidden',t!=='moves');u.tabS.classList.toggle('on',t==='sheets');u.tabM.classList.toggle('on',t==='moves');
  if(u.paneA){u.paneA.classList.toggle('hidden',t!=='ai');u.tabA.classList.toggle('on',t==='ai');if(t==='ai')S.ai.onShow()}
  if(t==='moves'){setStatus('Bereite Moves vor …');prepare().then(()=>{setStatus('');refreshAll()}).catch(e=>setStatus(String(e&&e.message||e),1))}else refreshAll()}
 function drawThumb(cv,name){const A=curr(),g=cv.getContext('2d'),f=A&&A.frames[name];g.clearRect(0,0,cv.width,cv.height);if(!f)return;
  const k=Math.min((cv.width-4)/f.w,(cv.height-4)/f.h,1);g.imageSmoothingQuality='high';g.drawImage(A.img,f.x,f.y,f.w,f.h,(cv.width-f.w*k)/2,(cv.height-f.h*k)/2,f.w*k,f.h*k)}
 function hlFrame(i){const u=S.ui;if(!u||!u.mv||S.mv.hl===i)return;S.mv.hl=i;u.mv.th.forEach((d,k)=>d.classList.toggle('play',k===i))}
 // ---- Galerie: alle Frames des Original-Atlas der Spielfigur, nach Sheet gruppiert; Klick = in den gewählten Move einfügen oder den gewählten Frame ersetzen ----
const poolSheets=()=>CUS_SHEETS.filter(sh=>{const c=S.cache[sh.key];return c&&c.frames&&c.frames.length});
 const gallerySig=()=>(S.base?sprOf(S.base):'')+'|'+poolSheets().map(sh=>sh.key+S.cache[sh.key].frames.length).join(',')+'|c'+(S.cloud?S.cloud.map(f=>f.id).join(''):'').length;
 function fillGallery(){const v=S.ui&&S.ui.mv,sid=S.base&&sprOf(S.base),O=sid&&origSet(sid);if(!v)return;v.galbody.innerHTML='';S.galFor=null;let n=0;
  for(const sh of poolSheets()){const c=S.cache[sh.key],d=el('div','mv-gg'),row=el('div','mv-galrow');d.appendChild(el('div','st-h','Dein Sheet: '+esc(sh.label)));   // Frame-Pool: alle Frames der hochgeladenen Sheets
   c.frames.forEach((f,i)=>{const src=f.canvas,cv=document.createElement('canvas');cv.width=48;cv.height=58;const b=el('button','mv-gth');b.title=sh.label+' · Frame '+(i+1);b.dataset.sheet=sh.key;b.dataset.i=i;b.appendChild(cv);
    const k=Math.min(46/src.width,56/src.height,1),g2=cv.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(src,0,0,src.width,src.height,(48-src.width*k)/2,(58-src.height*k)/2,src.width*k,src.height*k);row.appendChild(b);n++});
   d.appendChild(row);v.galbody.appendChild(d)}
  if(S.cloud&&S.cloud.length){const d=el('div','mv-gg'),row=el('div','mv-galrow');d.appendChild(el('div','st-h','Cloud-Pool (gesichert)'));   // aus der Cloud geladene Frames
   for(const f of S.cloud){const src=f.canvas,cv=document.createElement('canvas');cv.width=48;cv.height=58;const b=el('button','mv-gth');b.title=f.label||'Cloud-Frame';b.dataset.cloud=f.id;b.appendChild(cv);
    const k=Math.min(46/src.width,56/src.height,1),g2=cv.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(src,0,0,src.width,src.height,(48-src.width*k)/2,(58-src.height*k)/2,src.width*k,src.height*k);row.appendChild(b);n++}
   d.appendChild(row);v.galbody.appendChild(d)}
  if(O)for(const g of cusGalleryGroups(O.S.meta.frames,sid)){const d=el('div','mv-gg'),row=el('div','mv-galrow');d.appendChild(el('div','st-h',esc(g.label)+(g.label!==g.key?' <small>('+esc(g.key)+')</small>':'')));
   for(const nm of g.names){const f=O.S.meta.frames[nm],cv=document.createElement('canvas');cv.width=48;cv.height=58;const b=el('button','mv-gth');b.title=nm;b.dataset.n=nm;b.appendChild(cv);
    const k=Math.min((cv.width-2)/f.w,(cv.height-2)/f.h,1),g2=cv.getContext('2d');g2.imageSmoothingQuality='high';g2.drawImage(O.S.img,f.x,f.y,f.w,f.h,(cv.width-f.w*k)/2,(cv.height-f.h*k)/2,f.w*k,f.h*k);row.appendChild(b);n++}
   d.appendChild(row);v.galbody.appendChild(d)}
  v.galn.textContent='('+n+' Frames)';S.galFor=gallerySig()}
 function takeSheet(key,i){const c=S.cache[key],f=c&&c.frames&&c.frames[i];if(!f||!f.canvas.width)return null;const w=f.canvas.width,h=f.canvas.height,cv=mk(w,h);cv.getContext('2d').drawImage(f.canvas,0,0);const img=cusNewId();S.imgs[img]={canvas:cv};
  return{id:cusNewId(),img,w,h,ox:f.ox,oy:f.oy,air:f.ox===Math.floor(-w/2)&&f.oy===-(CUS_AIR_CENTER+(h>>1)),adj:{...CUS_ADJ_DEFAULT}}}
 // ---- Frame-Pool in der Cloud (nur auf Wunsch: „Sichern“ / „Laden“, Konto nötig) ----
 function takeCloud(id){const f=(S.cloud||[]).find(x=>x.id===id);if(!f)return null;const w=f.canvas.width,h=f.canvas.height,cv=mk(w,h);cv.getContext('2d').drawImage(f.canvas,0,0);const img=cusNewId();S.imgs[img]={canvas:cv};
  return{id:cusNewId(),img,w,h,ox:f.ox,oy:f.oy,air:f.ox===Math.floor(-w/2)&&f.oy===-(CUS_AIR_CENTER+(h>>1)),adj:{...CUS_ADJ_DEFAULT}}}
 const cloudGuard=()=>{if(!cloudOn()){setStatus('Die Cloud ist in dieser Version nicht eingerichtet.',1);return false}if(!cloudUser()){setStatus('Zum Sichern oder Laden bitte zuerst im Startmenü anmelden (Konto).',1);return false}return true};
 const frameHash=async blob=>{const d=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return[...new Uint8Array(d).slice(0,8)].map(x=>x.toString(16).padStart(2,'0')).join('')};
 const blobUrl=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(new Error('Lesefehler'));r.readAsDataURL(blob)});
 async function cloudUpload(){if(!cloudGuard())return;const list=[];for(const sh of poolSheets())S.cache[sh.key].frames.forEach((f,i)=>list.push({sh,f,i}));
  if(!list.length){setStatus('Keine Frames zum Sichern – lade zuerst Sheets hoch (Reiter „Sheets“).',1);return}
  setStatus(`Sichere ${list.length} Frames …`);
  try{const rows=[];let big=0;for(const{sh,f,i}of list){const blob=await toBlob(f.canvas),url=await blobUrl(blob);if(url.length>CL_POOL_IMG){big++;continue}
    rows.push({id:await frameHash(blob),label:(sh.label+' · '+(i+1)).slice(0,60),w:f.canvas.width,h:f.canvas.height,ox:Math.round(f.ox),oy:Math.round(f.oy),img:url})}
   const uniq=[...new Map(rows.map(r=>[r.id,r])).values()];for(let k=0;k<uniq.length;k+=15)await cloudPoolPut(uniq.slice(k,k+15));
   setStatus(`${uniq.length} Frames in der Cloud gesichert`+(big?` · ${big} zu groß, übersprungen`:'')+' – mit „Laden“ holst du sie jederzeit zurück.')}
  catch(e){setStatus('Sichern fehlgeschlagen: '+cloudPoolError(e),1)}}
 async function cloudDownload(){if(!cloudGuard())return;setStatus('Lade Pool aus der Cloud …');
  try{const rows=await cloudPoolList(),out=[];
   for(const r of rows){try{const u8=Uint8Array.from(atob(r.img.slice(r.img.indexOf(',')+1)),c=>c.charCodeAt(0)),bm=await createImageBitmap(new Blob([u8],{type:/png;/.test(r.img.slice(0,24))?'image/png':'image/webp'})),cv=mk(bm.width,bm.height);
     cv.getContext('2d').drawImage(bm,0,0);if(bm.close)bm.close();out.push({id:r.id,label:r.label,ox:r.ox,oy:r.oy,canvas:cv})}catch(e){}}
   S.cloud=out;S.galFor=null;refreshMoves();setStatus(out.length?`${out.length} Frames aus der Cloud geladen – im Frame-Pool unter „Cloud-Pool“.`:'Dein Cloud-Pool ist noch leer – erst mit „Sichern“ Frames hochladen.')}
  catch(e){setStatus('Laden fehlgeschlagen: '+cloudPoolError(e),1)}}
 async function cloudRemove(id,name){if(!cloudGuard())return;if(!confirm('„'+name+'“ aus deinem Cloud-Pool löschen?'))return;
  try{await cloudPoolDelete(id);S.cloud=(S.cloud||[]).filter(f=>f.id!==id);S.galFor=null;refreshMoves();setStatus('Frame aus dem Cloud-Pool gelöscht.')}catch(e){setStatus('Löschen fehlgeschlagen: '+cloudPoolError(e),1)}}
 function galPick(btn){const name=btn.dataset.sheet||btn.dataset.cloud?btn.title:btn.dataset.n,key=S.mv.key,m=S.ui.mv.gal.querySelector('[name=mv-galmode]:checked'),mode=m?m.value:'ins';
  if(mode==='del'){if(btn.dataset.cloud)return cloudRemove(btn.dataset.cloud,name);setStatus('„Cloud-Frame löschen“ gilt nur für Frames aus dem Cloud-Pool.',1);return}
  return edit(()=>{const nf=btn.dataset.cloud?takeCloud(btn.dataset.cloud):btn.dataset.sheet?takeSheet(btn.dataset.sheet,+btn.dataset.i):takeOrig(name);if(!nf)return false;const o=bake(key);if(!o)return false;const i=Math.max(0,Math.min(S.mv.sel,o.frames.length-1));
   if(mode==='repl'&&o.frames[i]){o.frames=cusMvReplace(o.frames,i,nf);S.mv.sel=i;setStatus(`Frame ${i+1} von „${CUS_ANIM_LABELS[key]}“ durch „${name}“ ersetzt`)}
   else{if(o.frames.length>=CUS_MAX_MOVE_FRAMES){setStatus(`Obergrenze von ${CUS_MAX_MOVE_FRAMES} Frames erreicht`,1);return false}const at=o.frames.length?i+1:0;o.frames=cusMvInsert(o.frames,at,nf);S.mv.sel=at;setStatus(`„${name}“ als Frame ${at+1} in „${CUS_ANIM_LABELS[key]}“ eingefügt`)}
   S.mv.hold=true})}
 function refreshMoves(){const u=S.ui;if(!u||!u.mv)return;const v=u.mv,key=S.mv.key,A=curr(),o=ovr(key),a=A?A.anims[key]:null,names=o?o.frames.map(f=>cusMoveName(f.id)):a?a.frames:[];
  for(const k of CUS_MOVE_KEYS){const c=v.chips[k],r=S.built&&S.built.real[k];c.className='mv-chip'+(k===key?' on':'')+(ovr(k)?' own':(r||(!S.built&&A&&A.anims[k]))?' sheet':' fb');c.title=ovr(k)?'eigene Frames':r?'aus einem Sheet':'Behelf'}
  const sh=CUS_ANIMS[key]&&CUS_SHEETS.find(s=>s.key===CUS_ANIMS[key].parts[0][0]);
  const OA=S.base&&origSet(sprOf(S.base)),fromOrig=!o&&OA&&names.length&&(!S.built||S.built.real[key]===(OA.def.anims||{})[key]),
   origText=()=>{const lb=CUS_BASE_SHEETS[sprOf(S.base)]||{};return`Original: ${[...new Set(names.map(x=>{const g=cusFrameGroup(x);return lb[g]||g}))].join(', ')} (${names.length} Frames) – Ersetzen/Einfügen/Löschen macht den Move eigenständig, alle anderen Moves bleiben Original`};
  v.title.textContent=CUS_ANIM_LABELS[key];
  v.src.textContent=o?`Eigene Frames (${o.frames.length})`:fromOrig?origText():S.built&&S.built.real[key]?`aus Sheet „${sh?sh.label:'?'}“ (${names.length} Frames)`:names.length?'Behelf – übernimmt Frames anderer Moves; sobald du etwas änderst, wird der Move eigenständig':'noch nicht belegt';
  v.strip.innerHTML='';v.th=[];S.mv.hl=-1;
  if(!names.length)v.strip.appendChild(el('div','mv-empty','Noch keine Frames – Sheet oder Einzelbilder importieren (Datei wählen oder hier hineinziehen).'));
  names.forEach((n,i)=>{const d=el('div','mv-th'+(i===S.mv.sel?' sel':'')),cv=document.createElement('canvas');cv.width=64;cv.height=76;d.appendChild(cv);d.appendChild(el('small',null,S.base&&!o?`${i+1} · ${esc(n)}`:String(i+1)));d.draggable=true;d.dataset.i=i;d.title='Frame '+(i+1)+' – klicken zum Auswählen, ziehen zum Verschieben, Bild darauf ziehen zum Ersetzen';v.strip.appendChild(d);v.th.push(d);drawThumb(cv,n)});
  const f=o?o.frames[S.mv.sel]:null,adj=f?f.adj:CUS_ADJ_DEFAULT,has=names.length>0,p=o?o.props:a||{};
  v.s.value=Math.round(adj.s*100);v.x.value=adj.dx;v.y.value=adj.dy;v.vs.textContent=Math.round(adj.s*100)+' %';v.vx.textContent=adj.dx;v.vy.textContent=adj.dy;v.air.checked=!!(f&&f.air);
  for(const k of['s','x','y','air','left','right','repl','dup','del','adjreset','copy','move','to'])v[k].disabled=!has;
  v.left.disabled=!has||S.mv.sel<=0;v.right.disabled=!has||S.mv.sel>=names.length-1;
  v.fps.value=p.fps||12;v.loop.checked=!!p.loop;v.fps.disabled=!has||!p.loop;v.loop.disabled=!has;v.play.disabled=!has;v.play.textContent=S.mv.hold?'▶ Animation abspielen':'⏸ Frame anhalten';
  v.undo.disabled=!S.undo.length;v.redo.disabled=!S.redo.length;v.reset.disabled=!o;
  for(const op of v.to.options)op.disabled=op.value===key;if(v.to.value===key)v.to.value=CUS_MOVE_KEYS.find(k=>k!==key);
  v.cols.value=S.mv.cols;v.rows.value=S.mv.rows;v.calib.checked=S.mv.calib;v.auto.checked=S.mv.auto;{const sp=CUS_MOVE_SPECS[key];v.rec.innerHTML=sp?`Empfohlenes Sheet für <b>${esc(CUS_ANIM_LABELS[key])}</b>: ${sp.c}×${sp.r} Zellen – Zelle 1 = neutrale Haltung (Kalibrierung), Zelle 2–${sp.c*sp.r} = der Move. <b>Prompt kopieren</b> erzeugt den fertigen Text für Gemini. Fertiges Sheet hierher ziehen: Raster und Zuschnitt werden automatisch erkannt. Mehrere Dateien mit passendem Namen (punch.png, hyper.png, duck-schlag.png …) landen gleich im richtigen Move.`:''}v.append.checked=!!S.mv.append;
  v.root.querySelectorAll('[name=mv-mode]').forEach(r=>r.checked=r.value===S.mv.mode);v.root.querySelectorAll('.mv-opt').forEach(s=>s.classList.toggle('hidden',s.dataset.m!==S.mv.mode));
  {const G=!!OA||poolSheets().length>0||!!(S.cloud&&S.cloud.length);v.gal.classList.toggle('hidden',!G);if(G&&v.gal.open&&S.galFor!==gallerySig())fillGallery()}}
 function applySpec(k){const sp=CUS_MOVE_SPECS[k];if(sp){S.mv.cols=sp.c;S.mv.rows=sp.r}}   // empfohlenes Raster des Moves vorbelegen
 function selectMove(k){S.mv.key=k;S.mv.sel=0;S.mv.hold=false;applySpec(k);refreshMoves();const u=S.ui;if(u.anim.querySelector(`option[value="${k}"]`))u.anim.value=k}
 function buildMoves(m,u){const P=u.paneM,v=u.mv={chips:{},th:[],root:P};
  P.innerHTML=`<div class="mv-groups"></div><div class="mv-box">
   <div class="mv-head"><b id="mv-title"></b><span id="mv-src" class="st-sm"></span></div>
   <div class="mv-imp"><span class="mv-seg"><label><input type="radio" name="mv-mode" value="sheet" checked> Sheet</label><label><input type="radio" name="mv-mode" value="single"> Einzelbilder</label></span>
    <span class="mv-opt" data-m="sheet">Raster <input id="mv-cols" type="number" min="1" max="8" value="3" title="Spalten"> × <input id="mv-rows" type="number" min="1" max="8" value="2" title="Zeilen"> <label title="Raster aus dem Bild erkennen (Zellen durch freie Streifen getrennt) – sonst gilt das eingestellte Raster"><input id="mv-auto" type="checkbox" checked> automatisch</label> <label title="Zelle 1 = neutrale Haltung: bestimmt die Größe und wird nicht mitimportiert"><input id="mv-calib" type="checkbox" checked> Zelle 1 = Kalibrierung</label></span>
    <span class="mv-opt hidden" data-m="single"><label title="Neue Bilder hinten anhängen statt alle Frames zu ersetzen"><input id="mv-append" type="checkbox"> anhängen</label></span>
    <button id="mv-pick">Datei(en) wählen …</button><button id="mv-prompt" title="Fertiger Text für Gemini: erzeugt das passende Sheet für diesen Move (Figurenbeschreibung unten bei „So entstehen gute Sheets“)">Prompt kopieren</button><button id="mv-reset" class="warn" title="Eigene Frames dieses Moves verwerfen (zurück auf Sheet bzw. Behelf)">Zurücksetzen</button></div>
   <div class="mv-rec st-sm" id="mv-rec"></div>
   <div class="mv-strip" id="mv-strip"></div>
   <div class="mv-cloudbar"><button id="mv-cloud-up" title="Alle Frames deiner hochgeladenen Sheets in deiner Cloud sichern (optional, Konto nötig)">Sichern</button><button id="mv-cloud-down" title="Deinen gesicherten Frame-Pool aus der Cloud holen">Laden</button></div>
   <details class="mv-gal hidden" id="mv-gal"><summary>Frames aus den Sheets dieser Figur <span id="mv-galn" class="st-sm"></span></summary>
    <div class="mv-tools"><span>Klick auf ein Bild:</span><label><input type="radio" name="mv-galmode" value="ins" checked> hinter dem gewählten Frame einfügen (erweitern)</label><label><input type="radio" name="mv-galmode" value="repl"> den gewählten Frame ersetzen</label><label><input type="radio" name="mv-galmode" value="del"> Cloud-Frame löschen</label></div>
    <div class="mv-galbody" id="mv-galbody"></div></details>
   <div class="mv-tools"><button id="mv-left" title="Frame nach links">◀</button><button id="mv-right" title="Frame nach rechts">▶</button><button id="mv-repl">Ersetzen …</button><button id="mv-ins">Einfügen …</button><button id="mv-dup">Duplizieren</button><button id="mv-del" class="warn">Löschen</button>
    <span class="mv-sp"></span><button id="mv-undo" title="Letzte Änderung rückgängig (Strg+Z)">↶</button><button id="mv-redo" title="Wiederholen (Strg+Y)">↷</button></div>
   <div class="mv-tools"><span>Frame nach</span><select id="mv-to"></select><button id="mv-copy">kopieren</button><button id="mv-move">verschieben</button></div>
   <div class="mv-adj"><label>Größe <b id="mv-vs"></b><input id="mv-s" type="range" min="${CUS_ADJ_LIMITS.s[0]*100}" max="${CUS_ADJ_LIMITS.s[1]*100}"></label><label>X <b id="mv-vx"></b><input id="mv-x" type="range" min="${CUS_ADJ_LIMITS.dx[0]}" max="${CUS_ADJ_LIMITS.dx[1]}"></label><label>Y <b id="mv-vy"></b><input id="mv-y" type="range" min="${CUS_ADJ_LIMITS.dy[0]}" max="${CUS_ADJ_LIMITS.dy[1]}"></label>
    <label class="mv-ck"><input id="mv-air" type="checkbox"> Luft-Pose (an der Körpermitte verankert)</label><button id="mv-adjreset">Feinabstimmung zurücksetzen</button></div>
   <div class="mv-anim"><label>Tempo <input id="mv-fps" type="number" min="1" max="60" title="Bilder pro Sekunde (nur bei Schleife)"> B/s</label><label><input id="mv-loop" type="checkbox"> Schleife</label><button id="mv-play">⏸ Frame anhalten</button></div>
   <input id="mv-file" type="file" accept="image/*" multiple hidden></div>`;
  const q=id=>P.querySelector('#'+id);Object.assign(v,{title:q('mv-title'),src:q('mv-src'),strip:q('mv-strip'),cols:q('mv-cols'),rows:q('mv-rows'),calib:q('mv-calib'),append:q('mv-append'),pick:q('mv-pick'),reset:q('mv-reset'),file:q('mv-file'),
   left:q('mv-left'),right:q('mv-right'),repl:q('mv-repl'),ins:q('mv-ins'),dup:q('mv-dup'),del:q('mv-del'),undo:q('mv-undo'),redo:q('mv-redo'),to:q('mv-to'),copy:q('mv-copy'),move:q('mv-move'),
   s:q('mv-s'),x:q('mv-x'),y:q('mv-y'),vs:q('mv-vs'),vx:q('mv-vx'),vy:q('mv-vy'),air:q('mv-air'),adjreset:q('mv-adjreset'),fps:q('mv-fps'),loop:q('mv-loop'),play:q('mv-play'),auto:q('mv-auto'),prompt:q('mv-prompt'),rec:q('mv-rec')});
  Object.assign(v,{gal:q('mv-gal'),galbody:q('mv-galbody'),galn:q('mv-galn')});
  const gbox=P.querySelector('.mv-groups');
  for(const[title,keys]of CUS_MOVE_GROUPS){const g=el('div','mv-g'),row=el('div','mv-chips');g.appendChild(el('div','st-h',title));g.appendChild(row);
   for(const k of keys){const c=el('button','mv-chip',esc(CUS_ANIM_LABELS[k]));c.dataset.k=k;c.onclick=()=>selectMove(k);v.chips[k]=c;row.appendChild(c)}gbox.appendChild(g)}
  for(const k of CUS_MOVE_KEYS){const o=el('option',null,esc(CUS_ANIM_LABELS[k]));o.value=k;v.to.appendChild(o)}
  // Import
  P.querySelectorAll('[name=mv-mode]').forEach(r=>r.onchange=()=>{S.mv.mode=r.value;refreshMoves()});
  v.cols.onchange=()=>{S.mv.cols=Math.max(1,Math.min(8,+v.cols.value||3));refreshMoves()};v.rows.onchange=()=>{S.mv.rows=Math.max(1,Math.min(8,+v.rows.value||2));refreshMoves()};
  v.calib.onchange=()=>{S.mv.calib=v.calib.checked};v.append.onchange=()=>{S.mv.append=v.append.checked};
  const pick=what=>{S.mv.pick=what;v.file.multiple=what!=='replace';v.file.click()};
  v.auto.onchange=()=>{S.mv.auto=v.auto.checked};
  v.prompt.onclick=async()=>{const k=S.mv.key,sp=CUS_MOVE_SPECS[k];if(!sp)return;const t=cusMovePrompt(k,u.desc.value);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(x){const a=el('textarea');a.value=t;document.body.appendChild(a);a.select();try{ok=document.execCommand('copy')}catch(y){}a.remove()}
   setStatus(ok?`Prompt für „${CUS_ANIM_LABELS[k]}“ kopiert – ${sp.c}×${sp.r}-Sheet mit Gemini erzeugen (Bild deiner Figur anhängen) und hierher ziehen.`:'Kopieren nicht möglich – der Browser blockiert die Zwischenablage.',!ok);const b=v.prompt;b.textContent=ok?'Kopiert ✓':'Fehler';setTimeout(()=>b.textContent='Prompt kopieren',1600)};
  v.pick.onclick=()=>pick('import');v.repl.onclick=()=>pick('replace');v.ins.onclick=()=>pick('after');
  v.file.onchange=()=>{const fs=[...v.file.files];v.file.value='';if(S.mv.pick==='replace')replaceFrame(fs[0]);else if(S.mv.pick==='after')addImages(fs,'after');else importFiles(fs)};
  v.reset.onclick=resetMove;
  // Frames bearbeiten
  v.left.onclick=()=>frameOp('left');v.right.onclick=()=>frameOp('right');v.dup.onclick=()=>frameOp('dup');v.del.onclick=()=>frameOp('del');v.adjreset.onclick=()=>frameOp('adjreset');
  v.copy.onclick=()=>frameOp('copy',v.to.value);v.move.onclick=()=>frameOp('move',v.to.value);v.undo.onclick=undo;v.redo.onclick=redo;
  // Reglerwert wird im Moment der Eingabe gelesen (nicht erst beim Abarbeiten der Warteschlange), damit schnelle Folgen von Eingaben nichts verlieren
  v.s.oninput=()=>{const val=Math.min(CUS_ADJ_LIMITS.s[1],Math.max(CUS_ADJ_LIMITS.s[0],+v.s.value/100));adjInput(f=>{f.adj.s=val})};v.x.oninput=()=>{const val=+v.x.value;adjInput(f=>{f.adj.dx=val})};v.y.oninput=()=>{const val=+v.y.value;adjInput(f=>{f.adj.dy=val})};
  for(const k of['s','x','y'])v[k].onchange=adjDone;
  v.air.onchange=()=>edit(()=>{const f=bake(S.mv.key).frames[S.mv.sel];if(!f)return false;f.air=v.air.checked});
  v.fps.onchange=()=>setProps({fps:+v.fps.value||12});v.loop.onchange=()=>setProps({loop:v.loop.checked?1:0});
  v.play.onclick=()=>{S.mv.hold=!S.mv.hold;refreshMoves()};
  // Streifen: auswählen, ziehen = verschieben, Bild darauf ziehen = ersetzen
  const th=e=>e.target.closest&&e.target.closest('.mv-th');
  v.strip.addEventListener('click',e=>{const d=th(e);if(!d)return;S.mv.sel=+d.dataset.i;S.mv.hold=true;refreshMoves()});
  P.querySelector('#mv-cloud-up').onclick=()=>cloudUpload();P.querySelector('#mv-cloud-down').onclick=()=>cloudDownload();
  v.gal.addEventListener('toggle',()=>{if(v.gal.open)fillGallery()});v.galbody.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.mv-gth');if(b)galPick(b)});
  v.strip.addEventListener('dragstart',e=>{const d=th(e);if(!d)return;e.dataTransfer.setData('text/x-hitisop-frame',d.dataset.i);e.dataTransfer.effectAllowed='move'});
  P.addEventListener('dragover',e=>{e.preventDefault();P.classList.add('over')});P.addEventListener('dragleave',e=>{if(!P.contains(e.relatedTarget))P.classList.remove('over')});
  P.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();P.classList.remove('over');const dt=e.dataTransfer||{},files=[...(dt.files||[])],d=th(e),from=typeof dt.getData==='function'?dt.getData('text/x-hitisop-frame'):'';
   if(from!==''&&!files.length){if(d){S.mv.sel=+from;frameOp('drag',+d.dataset.i)}return}
   if(files.length){if(d){S.mv.sel=+d.dataset.i;replaceFrame(files[0])}else importFiles(files)}});
  // Tastatur (nur im Reiter, nicht beim Tippen in Feldern): Pfeile = Frame wählen, Entf = löschen, Strg+Z/Y = Rückgängig/Wiederholen
  addEventListener('keydown',e=>{if(!S.open||S.tab!=='moves')return;const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='SELECT'||t==='TEXTAREA')return;
   if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo()}else if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){e.preventDefault();redo()}
   else if((e.code==='ArrowLeft'||e.code==='ArrowRight')&&!S.cvMenu){const n=curLen();if(!n)return;e.preventDefault();S.mv.sel=Math.max(0,Math.min(n-1,S.mv.sel+(e.code==='ArrowLeft'?-1:1)));S.mv.hold=true;refreshMoves()}
   else if(e.code==='Delete'||e.code==='Backspace'){if(!curLen())return;e.preventDefault();frameOp('del')}});
  u.tabS.onclick=()=>setTab('sheets');u.tabM.onclick=()=>setTab('moves');u.anim.onchange=()=>{if(S.tab==='moves'&&CUS_MOVE_KEYS.includes(u.anim.value)&&u.anim.value!==S.mv.key){S.mv.key=u.anim.value;S.mv.sel=0;S.mv.hold=false;applySpec(S.mv.key);refreshMoves()}}}
 // ---- Figur aktivieren / speichern ----
 async function activate(p,meta,blob){CHARACTERS.custom=cusMakeChar(p,CHARACTERS[p.template]||CHARACTERS.tiger);
  const url=URL.createObjectURL(blob),img=new Image();img.src=url;
  try{await img.decode()}catch(e){await new Promise(r=>{img.onload=r;img.onerror=r})}
  if(S.url)URL.revokeObjectURL(S.url);S.url=url;
  registerSpriteChar('custom',{anims:meta.anims,fist:[104,-130],height:190});(window.__SPRITES__=window.__SPRITES__||{}).custom={meta,img}}
 const readForm=()=>{const u=S.ui;return cusClean({name:u.name.value,template:u.tpl.value,hp:u.hp.value,tempo:u.tempo.value,dmg:u.dmg.value,abwehr:u.abwehr.value,glow:u.glow.value})};
 // ---- Export: kompletter, maschinenlesbarer Stand der Figur (Brücke zum festen Code der Roster-Charaktere) ----
 // Enthält exakt die Frame-Listen (inkl. Duplikate in ihrer Reihenfolge), fps/loop/Optionen, Atlas-Geometrie,
 // Move-Frames samt Feinabstimmung, Charakterwerte und - bei eigener Figur - die Vorlagen-Moves/KI.
 const jsonClone=o=>{try{return o==null?null:JSON.parse(JSON.stringify(o))}catch(e){return null}};
 const fileInfo=f=>f&&typeof f==='object'?{name:f.name||null,size:f.size||null,type:f.type||null,lastModified:f.lastModified||null}:null;
 const dataUrl=async b=>{if(!b)return null;return new Promise(r=>{try{const f=new FileReader();f.onload=()=>r(String(f.result));f.onerror=()=>r(null);f.readAsDataURL(b)}catch(e){r(null)}})};
 const blobOfCanvas=c=>c?canvasPng(c):null;
 async function exportJSON({images=false}={}){
  if(S.timer){clearTimeout(S.timer);S.timer=0;await rebuild()}   // wie beim Speichern: letzte Bildänderungen einbauen
  await prepare();
  const u=S.ui,raw={name:u.name.value,template:S.base?CUS_DEFAULT.template:u.tpl.value,hp:+u.hp.value,tempo:+u.tempo.value,dmg:+u.dmg.value,abwehr:+u.abwehr.value,glow:u.glow.value};
  const A=curr(),anims=jsonClone((S.built&&S.built.anims)||(A&&A.anims)||{});
  let atlasFrames=(S.built&&S.built.frames)||(S.saved&&S.saved.meta&&S.saved.meta.frames);
  if(!atlasFrames&&S.base){const sid=sprOf(S.base),sp=sid&&sheet(sid);atlasFrames=sp&&sp.meta&&sp.meta.frames}
  atlasFrames=jsonClone(atlasFrames||{});
  const moves={};
  for(const k of CUS_MOVE_KEYS){const m=S.moves[k];if(!m||!m.frames||!m.frames.length)continue;
   moves[k]={props:jsonClone(m.props||{}),frames:m.frames.map((f,i)=>({index:i,id:f.id,img:f.img,atlasName:cusMoveName(f.id),w:f.w,h:f.h,ox:f.ox,oy:f.oy,air:!!f.air,adj:jsonClone(f.adj||{}),geom:cusFrameGeom(f)}))}}
  const source={};for(const k of Object.keys(anims))source[k]=(S.over||[]).includes(k)?'move':(S.built&&S.built.real&&S.built.real[k])?'sheet':'fallback';
  const baseId=S.base,sid=baseId&&sprOf(baseId);
  const spriteDef=jsonClone(S.base?(SPRITE_CHARS[sid]||null):(SPRITE_CHARS.custom||null));
  const character=S.base?jsonClone(CHARACTERS[baseId]):jsonClone(cusMakeChar(raw,CHARACTERS[raw.template]||CHARACTERS.tiger));
  const refs=new Set();for(const a of Object.values(anims))for(const n of (a.frames||[]))refs.add(n);
  const notes=[];if(!anims.idle)notes.push('Kein Idle - Speichern im Spiel nicht moeglich');
  const missing=[...refs].filter(n=>!atlasFrames[n]&&!/^mv_/.test(n));if(missing.length)notes.push('Frame-Namen ohne Atlas-Eintrag: '+missing.join(', '));
  const data={format:'hitisop-character-export',version:1,exportedAt:new Date().toISOString(),
   mode:S.base?'base':'custom',targetId:S.base?baseId:'custom',template:raw.template,
   profile:S.base?jsonClone(raw):cusClean(raw),overrides:S.base?jsonClone(readBase()):null,
   description:S.desc||'',character,
   sprite:{set:sid||'custom',def:spriteDef,atlasWidth:CUS_ATLAS_W,standHeight:CUS_STAND_H,airCenter:CUS_AIR_CENTER,frames:atlasFrames},
   sheets:CUS_SHEETS.map(sh=>({key:sh.key,cols:sh.c,rows:sh.r,label:sh.label,file:fileInfo(S.files[sh.key])})),
   looseFiles:[...(S.loose||[])],animations:anims,animationSource:source,moves,notes};
  if(images){const imgs={};for(const id of cusMoveImgs(S.moves)){const e=S.imgs[id];if(e)imgs[id]=await dataUrl(e.blob||await blobOfCanvas(e.canvas))}
   data.images={atlas:await dataUrl((S.built&&(await blobOfCanvas(S.built.canvas)))||(S.saved&&S.saved.atlasBlob)),frames:imgs}}
  const text=JSON.stringify(data,null,2);
  try{localStorage.setItem('hitisop.dev.export',text);data._savedLocal=true}catch(e){data._savedLocal=false;notes.push('Zu gross fuer localStorage - nur Datei/Clipboard verwenden')}
  if(typeof window!=='undefined'){window.__HITISOP_CHAR_EXPORT__=data;window.__HITISOP_CHAR_EXPORT_JSON__=text}
  console.log('[hitisop] Character-Export bereit: window.__HITISOP_CHAR_EXPORT__, localStorage "hitisop.dev.export"',data.mode,data.targetId);
  return{data,json:JSON.stringify(data,null,2)}}
 const copyText=async text=>{try{await navigator.clipboard.writeText(text);return true}catch(e){const a=el('textarea');a.value=text;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}a.remove();return ok}};
 const downloadJSON=(text,name)=>{const b=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(b),a=el('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)};
 async function exportTo(kind){const u=S.ui,imgs=!!(u.expImg&&u.expImg.checked);setStatus('Exportiere ...');
  try{const{data,json}=await exportJSON({images:imgs});const name='hitisop-'+(data.targetId||'figur')+'-export.json';
   if(kind==='file'){downloadJSON(json,name);setStatus(`JSON-Datei „${name}“ erstellt (${Math.round(json.length/1024)} KB, ${Object.keys(data.animations).length} Animationen, ${Object.keys(data.moves).length} Moves).`)}
   else if(await copyText(json))setStatus(`JSON kopiert (${Math.round(json.length/1024)} KB). Auch unter window.__HITISOP_CHAR_EXPORT__ und localStorage „hitisop.dev.export“.`)
   else setStatus('Zwischenablage blockiert - JSON liegt unter window.__HITISOP_CHAR_EXPORT__ und in localStorage.',1)}
  catch(e){setStatus('Export fehlgeschlagen: '+(e&&e.message||e),1)}}
 async function save(fight){const p=readForm();let meta,blob;
  if(S.timer){clearTimeout(S.timer);S.timer=0;await rebuild()}
  if(S.built){if(!S.built.anims||!S.built.real.idle){setStatus('Es fehlt noch „Idle“ (Sheet „Idle – Teil 1“ oder eigene Frames im Reiter „Einzelne Moves“) – ohne das geht es nicht.',1);return}
   meta={frames:S.built.frames,standH:CUS_STAND_H,anims:S.built.anims};blob=await toBlob(S.built.canvas)}
  else if(S.saved){meta=S.saved.meta;blob=S.saved.atlasBlob}
  else{setStatus('Lade zuerst mindestens „Idle – Teil 1“ hoch.',1);return}
  setStatus('Speichere …');await activate(p,meta,blob);S.profile=p;S.desc=S.ui.desc.value;
  const mv=cusCleanMoves(S.moves),fb={};for(const id of cusMoveImgs(mv)){const e=S.imgs[id];if(!e)continue;if(!e.blob)e.blob=await canvasPng(e.canvas);fb[id]=e.blob}   // Move-Frames: Daten + Bilder (PNG)
  S.saved={profile:p,meta,atlasBlob:blob,files:{...S.files},moves:JSON.parse(JSON.stringify(mv))};
  try{const id=S.cur||cusNewId(),ix=await getIndex();if(!ix.ids.includes(id))ix.ids.push(id);ix.active=id;ix.names[id]=p.name;   // jede Figur ein eigener Eintrag, der Index merkt Reihenfolge, Namen und die aktive Figur
  await tx('readwrite',s=>{s.put({v:2,profile:p,desc:S.desc,files:S.files,meta,atlas:blob,moves:mv,frameBlobs:fb},LIB+id);s.put({ids:ix.ids,active:ix.active,names:ix.names},'index')});S.cur=id;S.ix=ix;S.dirty=false}
  catch(e){alert('Die Figur konnte nicht dauerhaft im Browser gespeichert werden (nur für diese Sitzung).')}
  close(true);if(S.onDone)S.onDone({saved:true,fight:!!fight})}
 async function loadSaved(){try{const ix=await getIndex();S.ix=ix;const id=ix.ids.includes(ix.active)?ix.active:ix.ids[0];return id?await loadFig(id):false}catch(e){return false}}
 async function loadFig(id){try{const r=await tx('readonly',s=>s.get(LIB+id));if(!r||!r.meta||!r.atlas)return false;S.cur=id;S.dirty=false;S.gen++;clearTimeout(S.timer);S.timer=0;S.built=null;S.cache={};
   S.profile=cusClean(r.profile);S.desc=r.desc||'';S.files=r.files||{};S.moves=cusCleanMoves(r.moves);S.imgs={};S.undo=[];S.redo=[];S.ready=false;   // v1-Speicherstände haben keine Moves
    for(const id of cusMoveImgs(S.moves))if(r.frameBlobs&&r.frameBlobs[id])S.imgs[id]={blob:r.frameBlobs[id]};
    if(r.meta.anims){const a=cusCompleteAnims(r.meta.anims);if(a)r.meta.anims=a}   // neue Animationen (z. B. Hyper) bekommen einen Behelf, vorhandene bleiben unangetastet
    S.saved={profile:S.profile,meta:r.meta,atlasBlob:r.atlas,files:S.files,moves:JSON.parse(JSON.stringify(S.moves))};await activate(S.profile,r.meta,r.atlas);return true}catch(e){return false}}
 async function remove(){if(!confirm('Diese Figur wirklich löschen? Deine anderen Figuren bleiben erhalten.'))return;
  let next=null;try{const ix=await getIndex(),id=S.cur;if(id){ix.ids=ix.ids.filter(x=>x!==id);delete ix.names[id]}next=ix.ids[0]||null;ix.active=next;
   await tx('readwrite',s=>{if(id)s.delete(LIB+id);s.put({ids:ix.ids,active:ix.active,names:ix.names},'index')});S.ix=ix}catch(e){}
  if(next&&await loadFig(next)){syncUi();setStatus('Figur gelöscht – „'+S.profile.name+'“ ist jetzt deine Figur im Spiel.');return}   // noch andere Figuren da: im Editor bleiben
  delete CHARACTERS.custom;registerSpriteChar('custom',undefined);if(window.__SPRITES__)delete window.__SPRITES__.custom;
  S.cur=null;S.dirty=false;S.saved=null;S.built=null;S.files={};S.cache={};S.moves={};S.imgs={};S.undo=[];S.redo=[];S.ready=false;S.profile={...CUS_DEFAULT};S.desc='';close(true);if(S.onDone)S.onDone({deleted:true})}
 // ---- Oberfläche ----
 function build(){const m=el('div');m.id='studio';m.className='hidden';
  const opts=CUS_TEMPLATES.map(t=>`<option value="${t[0]}">${t[1]} – ${t[2]}</option>`).join('');
  m.innerHTML=`<div class="panel st"><h1>EIGENE <span>FIGUR</span></h1>
  <div class="st-figs" style="display:flex;gap:10px;align-items:center;margin:0 0 10px"><label style="display:flex;gap:8px;align-items:center;flex:1">Figur<select id="st-fig" style="flex:1;min-width:0"></select></label><button id="st-new" title="Weitere Figur anlegen – die bisherigen bleiben gespeichert">＋ Neue Figur</button></div>
  <p class="st-lead">Lade deine Sprite-Sheets hoch und kämpfe mit deinem eigenen Charakter. Nötig ist nur <b>Idle – Teil 1</b>; alles andere kannst du nach und nach nachliefern, bis dahin übernehmen Behelfe. Im Reiter <b>Einzelne Moves</b> bekommt jede Attacke und Bewegung eigene Bilder – einzelne Frames lassen sich dort austauschen, löschen und umsortieren.</p>
  <div class="st-cols"><div class="st-l"><div class="st-tabs tabs"><button id="st-tab-sheets" class="on">Sheets</button><button id="st-tab-moves">Einzelne Moves</button></div><div id="st-pane-sheets">
   <div class="st-drop" id="st-drop"><b>Sheets hier hineinziehen</b><br>oder <button id="st-pick">Dateien wählen</button><div class="st-sm">Dateinamen wie <code>idle_1.png</code>, <code>punch.png</code> … werden automatisch zugeordnet.</div></div>
   <div class="st-master" style="display:flex;gap:8px;align-items:center;margin:8px 0"><button id="st-master" title="Ein Text für einen KI-Agenten (Claude, Codex …): erzeugt alle ${CUS_SHEETS.length} Sheets mit den richtigen Dateinamen, legt sie in einem Ordner ab und prüft sie selbst">Master-Prompt kopieren</button><span class="st-sm">Ein Prompt für einen KI-Agenten: alle ${CUS_SHEETS.length} Sheets, fertig benannt.</span></div>
   <input type="file" id="st-files" multiple accept="image/*" hidden><div id="st-slots" class="st-slots"></div></div><div id="st-pane-moves" class="hidden"></div></div>
  <div class="st-r"><canvas id="st-prev" width="360" height="300"></canvas><select id="st-anim"></select>
   <div class="st-form">
    <label>Name<input id="st-name" maxlength="14" autocomplete="off"></label>
    <label>Moves wie<select id="st-tpl">${opts}</select></label>
    <label>Leben <b id="v-hp"></b><input id="st-hp" type="range" min="${CUS_LIMITS.hp[0]}" max="${CUS_LIMITS.hp[1]}" step="10"></label>
    <label>Tempo <b id="v-tempo"></b><input id="st-tempo" type="range" min="${CUS_LIMITS.tempo[0]}" max="${CUS_LIMITS.tempo[1]}"></label>
    <label>Schaden <b id="v-dmg"></b><input id="st-dmg" type="range" min="${CUS_LIMITS.dmg[0]}" max="${CUS_LIMITS.dmg[1]}"></label>
    <label>Abwehr <b id="v-abwehr"></b><input id="st-abwehr" type="range" min="${CUS_LIMITS.abwehr[0]}" max="${CUS_LIMITS.abwehr[1]}"></label>
    <label>Leucht-Farbe<input id="st-glow" type="color"></label></div>
   <div id="st-report" class="st-report"></div></div></div>
  <details class="st-help"><summary>So entstehen gute Sheets (mit Gemini)</summary>
   <p>Pro Sheet gibt es bei jeder Zeile den Knopf <b>Prompt</b>: Er kopiert einen fertigen Text für Gemini. Hänge dazu ein Bild deiner Figur an und lass es das Sheet erzeugen. Wichtig: <b>grüner Hintergrund (#00FF00)</b>, feste Zellenzahl (3×2 bzw. 4×2), <b>Zelle 1 = neutrale Kampfhaltung</b> (daraus wird die Größe berechnet), Figur blickt nach rechts, in jeder Zelle gleich groß und mit Abstand zum Rand. Höchste Auflösung wählen.</p>
   <p>Statt jedes Sheet einzeln zu erzeugen, kannst du über <b>Master-Prompt kopieren</b> (unter der Ablagefläche) einen einzigen Text an einen KI-Agenten geben (Referenzbild anhängen): Er erzeugt alle Sheets, benennt sie passend (<code>idle_1.png</code> …), legt sie in einen Ordner und prüft sie. Die Figurenbeschreibung unten und der Name oben werden eingesetzt.</p>
   <label class="st-desc">Beschreibung deiner Figur (Englisch, wird in den Prompt eingesetzt)<textarea id="st-desc" rows="2" placeholder="a muscular red panda martial artist with a white-striped tail, black gi and orange belt"></textarea></label></details>
  <div class="foot st-foot"><span id="st-status" class="st-status"></span><span class="st-btns"><button id="st-exp-copy" title="Kompletten Stand als JSON in die Zwischenablage (auch in window.__HITISOP_CHAR_EXPORT__ und localStorage)">JSON kopieren</button><button id="st-exp-file" title="Kompletten Stand als JSON-Datei herunterladen">JSON Datei</button><label class="st-ck" title="Sprite-Bilder als Data-URLs einbetten (Datei wird gross)"><input id="st-exp-img" type="checkbox"> Bilder</label><button id="st-del" class="warn">Figur löschen</button><button id="st-close">Schließen</button><button id="st-save">Speichern</button><button id="st-fight" class="primary">Speichern &amp; kämpfen!</button></span></div></div>`;
  document.body.appendChild(m);
  // Leiterbahn-Gravur im Tansanit-Glas: gemeinsamer Effekt mit dem M-Menü (render/panelfx.js).
  {const pn=m.firstElementChild;pn.insertAdjacentHTML('afterbegin','<svg class="menu-pcb menu-pcb-base" aria-hidden="true"></svg><svg class="menu-pcb menu-pcb-glow" aria-hidden="true"></svg>');
   m._pcb=mountPanelFx(m,pn,pn.querySelector('.menu-pcb-base'),pn.querySelector('.menu-pcb-glow'),{hidden:()=>m.classList.contains('hidden'),watch:true}).draw}
  const q=id=>m.querySelector('#'+id),u={root:m,paneS:q('st-pane-sheets'),paneM:q('st-pane-moves'),tabS:q('st-tab-sheets'),tabM:q('st-tab-moves'),drop:q('st-drop'),pick:q('st-pick'),files:q('st-files'),slots:q('st-slots'),prev:q('st-prev'),anim:q('st-anim'),name:q('st-name'),tpl:q('st-tpl'),
   hp:q('st-hp'),tempo:q('st-tempo'),dmg:q('st-dmg'),abwehr:q('st-abwehr'),glow:q('st-glow'),report:q('st-report'),desc:q('st-desc'),status:q('st-status'),del:q('st-del'),fig:q('st-fig'),newBtn:q('st-new'),title:m.querySelector('h1'),left:m.querySelector('.st-l'),lead:m.querySelector('.st-lead'),help:m.querySelector('.st-help'),fightBtn:q('st-fight'),expImg:q('st-exp-img'),tplRow:q('st-tpl').parentElement,rows:{}};
  u.pick.onclick=()=>u.files.click();u.files.onchange=()=>{addFiles([...u.files.files]);u.files.value=''};
  const stop=e=>{e.preventDefault();e.stopPropagation()};
  ['dragenter','dragover'].forEach(n=>u.drop.addEventListener(n,e=>{stop(e);u.drop.classList.add('over')}));
  ['dragleave','drop'].forEach(n=>u.drop.addEventListener(n,e=>{stop(e);u.drop.classList.remove('over')}));
  u.drop.addEventListener('drop',e=>addFiles([...e.dataTransfer.files]));
  m.addEventListener('dragover',e=>e.preventDefault());m.addEventListener('drop',e=>{e.preventDefault();if(!u.drop.contains(e.target))addFiles([...e.dataTransfer.files])});
  for(const k of['hp','tempo','dmg','abwehr'])u[k].oninput=()=>{m.querySelector('#v-'+k).textContent=u[k].value+(k==='hp'?'':' %')};
  q('st-master').onclick=async e=>{const t=cusMasterPrompt({name:u.name.value,desc:u.desc.value});let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(x){const a=el('textarea');a.value=t;document.body.appendChild(a);a.select();try{ok=document.execCommand('copy')}catch(y){}a.remove()}
   const b=e.target;b.textContent=ok?'Kopiert ✓':'Fehler';setTimeout(()=>b.textContent='Master-Prompt kopieren',1600);
   setStatus(ok?`Master-Prompt kopiert – an einen KI-Agenten übergeben (Referenzbild der Figur anhängen). Danach alle erzeugten Dateien aus dem Ordner hier hineinziehen.`:'Kopieren nicht möglich – Zwischenablage blockiert.')};
  const groups=[['Zum Start empfohlen',CUS_SHEETS.filter(s=>s.core)],['Weitere Bewegungen',CUS_SHEETS.filter(s=>!s.core)]];
  groups.forEach(([title,list],gi)=>{const box=gi?el('details','st-more'):el('div'),head=gi?el('summary',null,title):el('div','st-h',title);box.appendChild(head);
   for(const sh of list){const row=el('div','st-row'),inp=el('input');inp.type='file';inp.accept='image/*';inp.hidden=true;
    row.innerHTML=`<span class="st-n"><b>${sh.label}</b><small>${sh.c}×${sh.r}${sh.hint?' · '+sh.hint:''}</small></span><span class="st-s"></span><span class="st-b"><button data-a="p" title="Prompt für Gemini kopieren">Prompt</button><button data-a="c">Wählen</button><button data-a="x" title="Entfernen">✕</button></span>`;row.appendChild(inp);
    row.querySelector('[data-a=c]').onclick=()=>inp.click();inp.onchange=()=>{if(inp.files[0]){S.loose=[];S.files[sh.key]=inp.files[0];focusAnim(sh.key);schedule();refreshSlots()}inp.value=''};
    row.querySelector('[data-a=x]').onclick=()=>{setFile(sh.key,null);if(!Object.keys(S.files).length){S.built=null;S.cache={}}else schedule();refreshAll()};
    row.querySelector('[data-a=p]').onclick=async e=>{const t=cusPrompt(sh.key,u.desc.value);let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(x){const a=el('textarea');a.value=t;document.body.appendChild(a);a.select();try{ok=document.execCommand('copy')}catch(y){}a.remove()}
     const b=e.target;b.textContent=ok?'Kopiert ✓':'Fehler';setTimeout(()=>b.textContent='Prompt',1600)};
    u.rows[sh.key]={row,st:row.querySelector('.st-s')};box.appendChild(row)}
   u.slots.appendChild(box)});
  {const ai=buildAiPane({begin:aiBegin,addFiles:l=>addFiles(l),validate:validateSheet,setStatus:(t,b)=>setStatus(t,b)});S.ai=ai;u.paneA=ai.el;ai.el.classList.add('hidden');
   u.tabA=el('button',null,'KI-Designer');u.tabA.id='st-tab-ai';u.tabA.onclick=()=>setTab('ai');m.querySelector('.st-tabs').appendChild(u.tabA);m.querySelector('.st-l').appendChild(ai.el)}
  m.querySelector('#st-close').onclick=()=>close();m.querySelector('#st-save').onclick=()=>S.base?saveBase():save(false);m.querySelector('#st-fight').onclick=()=>save(true);m.querySelector('#st-del').onclick=()=>S.base?resetBase():remove();m.querySelector('#st-exp-copy').onclick=()=>exportTo('copy');m.querySelector('#st-exp-file').onclick=()=>exportTo('file');u.fig.onchange=()=>switchFig(u.fig.value);u.newBtn.onclick=()=>newFig();m.querySelector('.st-form').addEventListener('input',()=>{S.dirty=true});
  m.addEventListener('mousedown',e=>{if(e.target===m)close()});
  addEventListener('keydown',e=>{if(S.open&&e.code==='Escape'){e.preventDefault();close()}});
  addEventListener('dragover',e=>{if(S.open)e.preventDefault()});addEventListener('drop',e=>{if(S.open)e.preventDefault()});
  buildMoves(m,u);return u}
 function setStatus(t,bad){if(!S.ui)return;S.ui.status.textContent=t;S.ui.status.classList.toggle('bad',!!bad)}
 function refreshSlots(){if(!S.ui)return;
  for(const sh of CUS_SHEETS){const r=S.ui.rows[sh.key],c=S.cache[sh.key],has=!!S.files[sh.key];let t='–',cls='';
   if(has){if(!c){const old=S.saved&&S.saved.files&&S.saved.files[sh.key]===S.files[sh.key];t=old?'✓ gespeichert':'…';cls=old?'ok':''}else if(c.pending)t='…',cls='';else if(c.error)t='✖ Fehler',cls='bad';else if(c.notes&&c.notes.length)t='⚠ '+c.notes.length+' Hinweis'+(c.notes.length>1?'e':''),cls='warn';else t='✓',cls='ok'}
   r.st.textContent=t;r.st.className='st-s '+cls;r.row.classList.toggle('has',has)}}
 function refreshReport(){if(!S.ui)return;const L=[];
  for(const sh of CUS_SHEETS){const c=S.cache[sh.key];if(!c||c.pending)continue;if(c.error)L.push(`<div class="bad"><b>${sh.label}:</b> ${esc(c.error)}</div>`);for(const n of c.notes||[])L.push(`<div class="warn"><b>${sh.label}:</b> ${esc(n)}</div>`)}
  if(S.loose.length)L.push(`<div class="warn">Nicht zugeordnet: ${S.loose.map(esc).join(', ')} – Dateinamen siehe Liste (z. B. idle_1.png).</div>`);
  if(S.built){const miss=Object.keys(CUS_ANIM_LABELS).filter(k=>!S.built.real[k]);
   if(!S.built.real.idle)L.push('<div class="bad">Es fehlt „Idle – Teil 1“ – ohne geht das Speichern nicht.</div>');
   else if(miss.length)L.push(`<div class="mute">Noch Behelfe: ${miss.map(k=>CUS_ANIM_LABELS[k]).join(', ')}</div>`);else L.push('<div class="ok">Alle Animationen sind eigene Frames.</div>')}
  if(S.over&&S.over.length)L.push(`<div class="mute">Eigene Frames haben Vorrang vor dem Sheet: ${S.over.map(k=>CUS_ANIM_LABELS[k]).map(esc).join(', ')} (im Reiter „Einzelne Moves“ zurücksetzbar).</div>`);
  S.ui.report.innerHTML=L.join('')}
 function fillAnims(){const u=S.ui,A=curr();if(!A)return;const old=u.anim.value;u.anim.innerHTML='';
  const std=S.base&&!S.built&&!S.saved;   // Standard-Sprites einer Spielfigur: eigene Animationsnamen der Figur (z. B. „fireball“, „rising“), sonst die Namen der Sheet-Pipeline
  for(const k of std?Object.keys(A.anims):Object.keys(CUS_ANIM_LABELS)){if(!A.anims[k])continue;const o=el('option');o.value=k;o.textContent=(CUS_ANIM_LABELS[k]||k)+(S.built&&!S.built.real[k]?' (Behelf)':'');u.anim.appendChild(o)}
  u.anim.value=A.anims[old]?old:A.anims.idle?'idle':Object.keys(A.anims)[0]||'';if(S.tab==='moves'&&A.anims[S.mv.key])u.anim.value=S.mv.key}
 function focusAnim(key){const u=S.ui;if(!u)return;S.focus=Object.keys(CUS_ANIMS).find(k=>CUS_ANIMS[k].parts[0][0]===key)||null}
 function refreshAll(){refreshSlots();refreshReport();fillAnims();refreshMoves();if(S.focus&&S.ui.anim.querySelector(`option[value="${S.focus}"]`)&&S.built&&S.built.real[S.focus]){S.ui.anim.value=S.focus;S.focus=null}}
 // aktuelle Daten für die Vorschau: frisch gebaut oder gespeichert
 function curr(){if(S.built)return{img:S.built.canvas,frames:S.built.frames,anims:S.built.anims||S.built.real};
  if(S.base){const sid=sprOf(S.base),sp=sid&&sheet(sid);return sp&&sp.meta&&sp.img?{img:sp.img,frames:sp.meta.frames,anims:(SPRITE_CHARS[sid]&&SPRITE_CHARS[sid].anims)||sp.meta.anims||{}}:null}   // Spielfigur ohne neue Sheets: der Sprite-Satz, der gerade im Spiel gilt (Standard oder gespeicherter Ersatz)
  const sp=window.__SPRITES__&&window.__SPRITES__.custom;return sp&&S.saved?{img:sp.img,frames:sp.meta.frames,anims:sp.meta.anims}:null}
 function draw(){const u=S.ui,c=u.prev,g=c.getContext('2d'),W=c.width,H=c.height,floor=H-34;
  const bg=g.createRadialGradient(W/2,floor,10,W/2,floor-60,230);bg.addColorStop(0,'#2a1a5e');bg.addColorStop(1,'#0a0618');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.strokeStyle='#3a2a6b';g.beginPath();g.moveTo(0,floor);g.lineTo(W,floor);g.stroke();
  const A=curr();if(!A){g.fillStyle='#9d8fd0';g.font='15px system-ui';g.textAlign='center';g.fillText('Vorschau erscheint nach dem ersten Sheet',W/2,H/2);return}
  const key=u.anim.value,a=A.anims[key]||A.anims.idle||Object.values(A.anims)[0];if(!a||!a.frames.length)return;const n=a.frames.length,t=performance.now()/1000;
  let idx=a.loop?Math.floor(t*(a.fps||12))%n:Math.min(n-1,Math.floor(((t%1.4)/1.4)*n));
  const mvOn=S.tab==='moves'&&key===S.mv.key;if(mvOn&&S.mv.hold)idx=Math.min(S.mv.sel,n-1);   // Move-Editor: gewähltes Frame einzeln zeigen
  hlFrame(mvOn?idx:-1);const fr=A.frames[a.frames[idx]];if(!fr)return;
  const k=.72;g.save();g.translate(W/2,floor);if(a.squash)g.scale(1,1-(1-a.squash)*.5);
  g.drawImage(A.img,fr.x,fr.y,fr.w,fr.h,fr.ox*k,fr.oy*k,fr.w*k,fr.h*k);g.restore()}
 const loop=()=>{if(!S.open)return;try{draw()}catch(e){}S.raf=requestAnimationFrame(loop)};
 function fillForm(){const u=S.ui,p=S.profile;u.name.value=p.name;u.tpl.value=p.template;u.hp.value=p.hp;u.tempo.value=p.tempo;u.dmg.value=p.dmg;u.abwehr.value=p.abwehr;u.glow.value=p.glow;u.desc.value=S.desc||'';
  for(const k of['hp','tempo','dmg','abwehr'])u[k].oninput()}
 function open(onDone){if(!S.ui)S.ui=build();if(!LOCAL_DEV)S.base=null;   // öffentlicher Host: keine Bearbeitung der eingebauten Figuren
  S.onDone=onDone;S.loose=[];setLimits(!!S.base);fillForm();refreshAll();fillAnims();applyMode();refreshLib();getIndex().then(ix=>{S.ix=ix;refreshLib()});S.ui.root.classList.remove('hidden');S.open=true;if(S.ui.root._pcb)requestAnimationFrame(S.ui.root._pcb);setStatus('');if(S.tab==='moves')setTab('moves');cancelAnimationFrame(S.raf);loop()}
 function close(silent){if(!S.ui)return;S.open=false;cancelAnimationFrame(S.raf);S.ui.root.classList.add('hidden');if(S.base)leaveBase();if(!silent&&S.onDone)try{S.onDone({closed:true})}catch(e){}}
 if(typeof window!=='undefined')window.__hitisopStudioExport=opts=>exportJSON(opts);   // Dev: window.__hitisopStudioExport({images:false}) -> {data,json}
 return{open,isOpen:()=>S.open,setCanvasMenu:on=>{S.cvMenu=!!on},loadSaved:async()=>{try{await loadSprites()}catch(e){}return loadSaved()},has:()=>!!CHARACTERS.custom,exportJSON}
})();
export const studioOpen=cb=>STUDIO.open(cb);
export const studioIsOpen=()=>STUDIO.isOpen();
export const studioCanvasMenu=on=>STUDIO.setCanvasMenu(on);   // true: Oberfläche ist das Canvas-Menü (Pfeiltasten gehören der Frame-Leiste dort)
export const studioLoadSaved=()=>STUDIO.loadSaved();
export const studioExportJSON=opts=>STUDIO.exportJSON(opts);
