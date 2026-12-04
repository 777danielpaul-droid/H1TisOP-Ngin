

// Eigene Hintergründe (Bild oder Video). Die Dateien liegen als Blob in IndexedDB (große Videos passen nicht in localStorage),
// die Einstellungen (Abdunklung, Anpassung, Bewegung, Häuser) in localStorage. Nichts wird hochgeladen – alles bleibt im Browser.
// Slots: 'all' = gilt überall, 'title' = Titelmenü, 'select' = Auswahlbildschirme, 'fight' = Kampf (inkl. Story/Melee/Zwischenscreens).
// Ein Einzel-Slot (title/select/fight) kann: leer sein (= erbt 'all'), eine eigene Datei haben, oder auf 'off' stehen (= Originalhintergrund).
// Der Zeichencode läuft im Renderer (Canvas 2D): Videos/Bilder werden per drawImage als erste Ebene gezeichnet.
export const BG_SLOTS=['all','title','select','fight'];
export const BG_NAMES={all:'Überall',title:'Titelmenü',select:'Auswahlbildschirme',fight:'Kampf'};
// Eingebaute Standard-Hintergründe (assets/bg/<name>.jpg, vom Build als window.__BGS__ eingebettet). Level-Reihenfolge = THEMES in stage.js.
export const STD_BG=['neon_city','tempel','hafen','labyrinth','start'];
export const BG_DEFAULTS={dim:0,bright:1,fit:'cover',parallax:true,houses:true};
export const BG_IMG_EXT=/\.(png|jpe?g|webp|gif|avif|bmp|svg)$/i,BG_VID_EXT=/\.(mp4|m4v|webm|ogv|ogg|mov)$/i;
// Dateityp bestimmen: MIME zuerst, sonst Endung. -> 'image' | 'video' | null
export const bgKind=f=>{if(!f)return null;const t=(f.type||'').toLowerCase(),n=f.name||'';
 if(t.startsWith('image/'))return'image';if(t.startsWith('video/'))return'video';if(BG_IMG_EXT.test(n))return'image';if(BG_VID_EXT.test(n))return'video';return null};
// Welcher Eintrag gilt für einen Slot? Einzel-Slot > 'all'; 'off' = Original (null).
export const resolveSlot=(items,slot)=>{const e=items[slot];if(e&&e.off)return null;if(e)return slot;if(slot!=='all'&&items.all&&!items.all.off)return'all';return null};
// Titel-Demo: Arena-Grenzen aus dem Schwenkbereich ext (siehe panExtent). Das Bild liegt in der Welt bei x = -ext … w+ext, die Kämpfer dürfen bis pad vor beide Ränder.
export const demoBounds=(ext,w,pad)=>({l:Math.round(-ext+pad),r:Math.round(w+ext-pad)});
export const bgClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const bgHasDoc=()=>typeof document!=='undefined'&&!!document.body;
export class Backdrop{
 constructor(){this.items={};this.media={};this.opts={...BG_DEFAULTS};this.persist=true;this.std={};this.ready=false;this.onchange=null;this.db=null;this._timer=null;this.mem={};
  // Abdunkelung (dim): Standard 0. Gespeicherte Optionen mit v<3 (meist die frühere Standard-Abdunkelung von 25 %) werden einmalig auf 0 gesetzt; bewusst gewählte Werte bleiben ab v3.
  try{const o=JSON.parse(localStorage.getItem('hitisop.bg.opts')||'null');if(o&&typeof o==='object'){this.opts.dim=o.v>=3?bgClamp(+o.dim,0,.9):0;if(isNaN(this.opts.dim))this.opts.dim=BG_DEFAULTS.dim;this.opts.bright=Number.isFinite(+o.bright)&&o.bright!=null?bgClamp(+o.bright,.5,1.5):1;this.opts.fit=o.fit==='contain'?'contain':'cover';this.opts.parallax=o.parallax!==false;this.opts.houses=o.v===2?!!o.houses:true}}catch(e){}}
 saveOpts(){try{localStorage.setItem('hitisop.bg.opts',JSON.stringify({...this.opts,v:3}))}catch(e){}}
 setOpt(k,v){if(k==='dim')v=bgClamp(+v||0,0,.9);if(k==='bright')v=bgClamp(+v||1,.5,1.5);if(k==='fit')v=v==='contain'?'contain':'cover';if(k==='parallax'||k==='houses')v=!!v;this.opts[k]=v;this.saveOpts();this.emit()}
 emit(){if(this.onchange)try{this.onchange()}catch(e){}}
 // ---- IndexedDB (Blob je Slot) ----
 openDb(){return new Promise(res=>{try{const r=indexedDB.open('hitisop-bg',1);r.onupgradeneeded=()=>r.result.createObjectStore('bg');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
 idb(mode,fn){return new Promise(res=>{if(!this.db)return res(null);try{const tx=this.db.transaction('bg',mode),st=tx.objectStore('bg'),r=fn(st);tx.oncomplete=()=>res(r&&r.result!==undefined?r.result:true);tx.onerror=tx.onabort=()=>res(null)}catch(e){res(null)}})}
 async init(){if(this.ready)return;this.db=await this.openDb();this.persist=!!this.db;
  if(this.db)for(const s of BG_SLOTS){const e=await this.idb('readonly',st=>st.get(s));if(e&&(e.off||e.blob)){this.items[s]={name:e.name||'',kind:e.kind||null,off:!!e.off};if(!e.off)try{await this.load(s,e.blob,e.kind)}catch(err){delete this.items[s]}}}
  this.loadStd();this.ready=true;this.startTimer();this.emit()}
 // Eingebaute Bilder laden (nur wenn der Build sie eingebettet hat). Gilt für jeden Bereich, in dem der Spieler nichts Eigenes gesetzt hat.
 loadStd(){const B=typeof window!=='undefined'&&window.__BGS__;if(!B||typeof Image==='undefined')return;for(const k in B){const im=new Image();im.onload=()=>{if(im.naturalWidth)this.std[k]={kind:'image',el:null,src:()=>im,w:()=>im.naturalWidth,h:()=>im.naturalHeight,url:null,use:0}};im.src=B[k]}}
 // ---- Medien laden ----
 // Videos: stumm, Endlosschleife, unsichtbar im DOM (sonst pausieren manche Browser). Bilder: große Bilder einmal auf max. 2560 px verkleinern; GIF/animiertes WebP werden in Frames zerlegt (siehe frames()).
 async load(slot,blob,kind){this.unload(slot);const url=URL.createObjectURL(blob);let m;
  try{
   if(kind==='video'){const v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.autoplay=true;v.preload='auto';v.setAttribute('muted','');v.setAttribute('playsinline','');
    v.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';document.body.appendChild(v);
    await new Promise((ok,no)=>{v.onloadeddata=ok;v.onerror=()=>no(new Error('Video kann von diesem Browser nicht abgespielt werden (Format/Codec).'));v.src=url;v.load()});
    if(!v.videoWidth)throw new Error('Video enthält kein Bild.');v.play().catch(()=>{});
    m={kind,el:v,src:()=>v,w:()=>v.videoWidth,h:()=>v.videoHeight,url,use:0}}
   else{const nm=this.items[slot]?this.items[slot].name:'',ty=(blob.type||'').toLowerCase()||(/\.gif$/i.test(nm)?'image/gif':/\.webp$/i.test(nm)?'image/webp':''),an=/^image\/(gif|webp)$/.test(ty)?await this.frames(blob,ty):null;
    if(an){URL.revokeObjectURL(url);m={kind,el:null,url:null,use:0,frames:an.fr,w:()=>an.w,h:()=>an.h,src:()=>{const x=(performance.now()%an.total);let f=an.fr[0];for(const q of an.fr){if(q.t0<=x)f=q.bmp;else break}return f}}}   // GIF / animiertes WebP: Frame nach Zeit wählen
    else{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=()=>no(new Error('Bild kann nicht gelesen werden.'));im.src=url});
     if(!im.naturalWidth)throw new Error('Bild hat keine Größe (SVG ohne Maße?).');
     const k=Math.min(1,2560/Math.max(im.naturalWidth,im.naturalHeight*16/9)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
     c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);m={kind,el:null,src:()=>c,w:()=>c.width,h:()=>c.height,url:null,use:0}}}
  }catch(e){URL.revokeObjectURL(url);throw e}
  this.media[slot]=m}
 // Animierte Bilder (GIF / animiertes WebP) in Einzelframes zerlegen. Der Browser animiert <img> im Canvas nicht zuverlässig, daher eigene Zeitsteuerung.
 // Speichergrenze: max. 400 Frames und ca. 400 MB Bitmaps (Frames werden dafür verkleinert). Ohne ImageDecoder/bei Fehler: null => normales Standbild des ersten Frames.
 async frames(blob,type){try{if(typeof ImageDecoder==='undefined')return null;const dec=new ImageDecoder({data:await blob.arrayBuffer(),type});await dec.tracks.ready;const n=Math.min(dec.tracks.selectedTrack.frameCount||1,400);if(n<2){dec.close();return null}
   const f0=await dec.decode({frameIndex:0}),w0=f0.image.displayWidth,h0=f0.image.displayHeight,k=Math.min(1,2560/Math.max(w0,h0*16/9),Math.sqrt(4e8/(4*n*w0*h0))),w=Math.max(1,Math.round(w0*k)),h=Math.max(1,Math.round(h0*k)),fr=[];let t=0;
   for(let i=0;i<n;i++){const r=i?await dec.decode({frameIndex:i}):f0,vf=r.image,d=Math.max(20,(vf.duration||100000)/1000);fr.push({bmp:await createImageBitmap(vf,{resizeWidth:w,resizeHeight:h}),t0:t,d});t+=d;vf.close()}
   dec.close();return{fr,w,h,total:t}}catch(e){return null}}
 unload(slot){const m=this.media[slot];if(!m)return;if(m.kind==='video'){try{m.el.pause();m.el.removeAttribute('src');m.el.load()}catch(e){}}if(m.frames)for(const q of m.frames)try{q.bmp.close()}catch(e){}if(m.el&&m.el.parentNode)m.el.parentNode.removeChild(m.el);if(m.url)URL.revokeObjectURL(m.url);delete this.media[slot]}
 // ---- Bedienung (UI ruft das auf) ----
 // Datei einem Slot zuweisen. -> {ok,msg}
 async set(slot,file){if(!BG_SLOTS.includes(slot))return{ok:false,msg:'Unbekannter Bereich.'};const kind=bgKind(file);if(!kind)return{ok:false,msg:'Das ist kein Bild und kein Video.'};
  if(!bgHasDoc())return{ok:false,msg:'Kein Browser.'};const prev=this.items[slot];this.items[slot]={name:file.name,kind,off:false};
  try{await this.load(slot,file,kind)}catch(e){if(prev)this.items[slot]=prev;else delete this.items[slot];return{ok:false,msg:e.message||'Datei konnte nicht geladen werden.'}}
  let saved=false;if(this.persist)saved=(await this.idb('readwrite',st=>st.put({name:file.name,kind,type:file.type,off:false,blob:file},slot)))!==null;
  this.items[slot].mem=!saved;   // mem = nur im Arbeitsspeicher (Browser-Speicher fehlt oder ist voll) -> geht beim Schließen des Tabs verloren
  this.emit();return{ok:true,msg:(kind==='video'?'Video':'Bild')+' „'+file.name+'“ → '+BG_NAMES[slot]+(saved?'':' (nur für diese Sitzung gespeichert – Browser-Speicher nicht verfügbar oder voll)')}}
 // Einzel-Slot auf Original stellen (kein eigener Hintergrund, auch wenn 'all' gesetzt ist)
 async off(slot){if(slot==='all')return this.clear('all');this.unload(slot);this.items[slot]={name:'',kind:null,off:true};if(this.persist)await this.idb('readwrite',st=>st.put({off:true},slot));this.emit()}
 // Slot leeren: 'all' => Standard-Hintergründe, Einzel-Slot => erbt wieder von 'all'
 async clear(slot){this.unload(slot);delete this.items[slot];if(this.persist)await this.idb('readwrite',st=>st.delete(slot));this.emit()}
 // ---- Zeichnen ----
 // Welches Medium gilt jetzt für den Bereich? (null = Originalhintergrund; auch solange das Medium noch lädt)
 pick(area,key){const s=resolveSlot(this.items,area),m=s&&this.media[s];if(!m)return this.std[key||area]||null;
  if(m.kind==='video'){const v=m.el;if(v.error||v.readyState<2||!v.videoWidth)return null;m.use=performance.now();if(v.paused&&!(typeof document!=='undefined'&&document.hidden))v.play().catch(()=>{})}
  else if(!m.w())return null;return m}
 has(area,key){return !!this.pick(area,key)}
 isCustom(area){const s=resolveSlot(this.items,area);return !!(s&&this.media[s])}
 // Wie weit (px) kann die Kamera im Titel-Demo nach links/rechts schwenken, bis der Bildrand erreicht ist? Breite Bilder (z. B. 21:9) bekommen 16 % Höhenreserve für Luftkämpfe, 16:9 25 %.
 panExtent(area,key,W,H){const m=this.pick(area,key);if(!m)return 0;const sw=m.w(),sh=m.h(),k0=Math.max(W/sw,H/sh)*(sw/sh>W/H*1.15?1.16:1.25);return Math.max(0,(sw*k0-W)/2)}
 // Hintergrund im Bildschirmraum zeichnen (0,0)-(W,H). o.cam = Kamera für leichte Parallaxe (Kampf), o.dimAdd = zusätzliche Abdunklung (Menüs: Lesbarkeit).
 draw(g,W,H,area,o={}){const m=this.pick(area,o.key);if(!m)return false;const sw=m.w(),sh=m.h(),P=this.opts;
  if(P.fit==='contain'){g.fillStyle='#000';g.fillRect(-60,-60,W+120,H+120);const s=Math.min(W/sw,H/sh),dw=sw*s,dh=sh*s;g.drawImage(m.src(),(W-dw)/2,(H-dh)/2,dw,dh)}
  else if(o.lock&&o.cam&&P.parallax){   // Kampf: Bild liegt wie eine Ebene in der Welt und zoomt mit der Kamera (Drehpunkt = Boden-Mitte) -> der Abstand Spieler↔Hintergrund bleibt bei jedem Zoom identisch; o.lock.pan (-1..1) bildet den Kamerabereich auf die volle Bildbreite ab
   const c=o.cam,L=o.lock,z=c.z||1,k=Math.max(W/sw,H/sh)*Math.max(1.25,1.06/Math.max(.3,L.zmin||1)),dw=sw*k,dh=sh*k,off=-((dw-W)/2)*(L.pan||0),top0=Math.min((H-dh)/2,L.gy-L.gy/Math.max(.3,L.zmin||1)),yg=(L.gy-c.y)*z+H/2;   // yg = Bildschirmzeile des Weltbodens; k: bei Herauszoomen (Melee) größer, damit das Bild den Schirm weiter füllt
   g.drawImage(m.src(),bgClamp(W/2-z*dw/2+z*off,Math.min(0,W-dw*z),0),bgClamp(yg+(top0-L.gy)*z,Math.min(0,H-dh*z),0),dw*z,dh*z)}
  else if(o.anchor&&P.parallax&&o.cam){   // Boden-Anker (Startbildschirm & Kampf): Bild liegt 1:1 in der Welt; Boden wandert beim Hoch-/Runterfahren der Kamera exakt synchron mit Spielern, Schatten & Effekten mit
   const c=o.cam,z=c.z||1,R=o.anchor.range,k0=Math.max(W/sw,H/sh)*(sw/sh>W/H*1.15?(R?1:1.16):1.25),dh0=sh*k0,dy=o.anchor.dy||0,top0=R?(H-dh0)/2:(H-dh0),fy=(o.anchor.wy+dy-top0)/dh0,px=o.anchor.px==null?.04:o.anchor.px;let k=k0*Math.max(.8,z);
   if(R){const zb=o.anchor.zb||1;let kb=Math.max(k0*Math.max(.8,zb),(W+(R.max-R.min)*px*zb)/sw);if(o.anchor.rise!=null){const yf0=(o.anchor.wy-o.anchor.cy0)*zb+H/2+dy;kb=Math.max(kb,(yf0+o.anchor.rise*zb)/(fy*sh))}   // rise: so weit (Welt-px) darf die Kamera über die Grundhöhe steigen, ohne dass der Bildrand oben sichtbar wird -> Bild hört nie mitten im Sprung auf zu scrollen
    k=kb*(z/zb)}   // Story (anchor.range = Kamera-Bereich des ganzen Levels): Bild so groß, dass es über die volle Levellänge reicht (mit Parallaxe px, damit nicht zu stark vergrößert wird) und auf Levelmitte zentriert
   k=Math.max(k,(H+2)/sh,(W+2)/sw);   // Bild füllt immer die ganze Bildhöhe/-breite (vorher blieb oben ein Streifen frei, wenn die Kamera herausgezoomt war, z. B. Story-Zoom .88)
   const dw=sw*k,dh=sh*k,yf=(o.anchor.wy-c.y)*z+H/2+dy;
   const dx=bgClamp(-(c.x-(R?(R.min+R.max)/2:W/2))*px*z,-(dw-W)/2,(dw-W)/2),rx=(W-dw)/2+dx,ry=R?bgClamp(yf-fy*dh,H-dh,0):Math.max(H-dh,yf-fy*dh);
   if(ry>0&&!o.anchor.noSkyStrip){const strip=Math.max(2,Math.min(sh*.08,24));g.drawImage(m.src(),0,0,sw,strip,rx,-2,dw,Math.ceil(ry)+4)}   // Extrem hoher Luftkampf: oberen Himmelsstreifen fortführen (außer bei freigestellter Skyline mit dynamischem Nachthimmel)
   g.drawImage(m.src(),rx,ry,dw,dh)}   // anchor.px = Mitbewegung mit der Kamera (1 = fest in der Welt, Standard .04); mal Zoom z, damit das Bild auch bei Kamerafahrten (z > 1) exakt in der Welt steht
  else{const c=o.cam,par=P.parallax&&c,mul=par?Math.max(1.03,1.25*Math.pow(Math.max(.3,c.z||1),.4)):1.04,k=Math.max(W/sw,H/sh)*mul,dw=sw*k,dh=sh*k;
   let dx=0,dy=0;if(par){dx=bgClamp(-(c.x-W/2)*.04,-(dw-W)/2,(dw-W)/2);dy=bgClamp(-(c.y-H/2)*.04,-(dh-H)/2,(dh-H)/2)}
   g.drawImage(m.src(),(W-dw)/2+dx,(H-dh)/2+dy,dw,dh)}
  const d=bgClamp(P.dim+(o.dimAdd||0),0,.95);if(d>0){g.fillStyle='rgba(5,2,12,'+d+')';g.fillRect(-60,-60,W+120,H+120)}
  const br=P.bright==null?1:P.bright;   // Hintergrundhelligkeit (M-Menü → Optionen): <1 abdunkeln, >1 aufhellen
  if(br<1){g.fillStyle='rgba(5,2,12,'+(1-br)+')';g.fillRect(-60,-60,W+120,H+120)}else if(br>1){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,255,255,'+((br-1)*.4)+')';g.fillRect(-60,-60,W+120,H+120);g.restore()}
  return true}
 // Videos, die gerade nicht gebraucht werden (anderer Bereich aktiv), pausieren: spart GPU/CPU
 startTimer(){if(this._timer||typeof setInterval==='undefined')return;this._timer=setInterval(()=>{const n=performance.now();for(const s in this.media){const m=this.media[s];if(m.kind==='video'&&!m.el.paused&&n-m.use>1500)m.el.pause()}},1000)}
}

// --- Zufälliger Glitch auf dem Hintergrundbild der Auswahlmenüs ---
// Wird direkt nach dem Hintergrund gezeichnet (Canvas enthält dann nur das Bild). Alle paar Sekunden ein kurzer Ausbruch (ca. 0,15–0,55 s), der ruckartig neu gewürfelt wird:
// seitlich versetzte und teils gestreckte Streifen, Farbton-Kippen, Farbsäume (Cyan/Magenta), invertierte Streifen, Scanlines und bei starken Ausbrüchen ein Doppelbild.
const BG_GL={next:0,until:0,roll:0,sl:[],hue:0,tint:0,mode:0,pw:1},bgExp=m=>-Math.log(1-Math.random())*m;   // bgExp: exponentiell verteilte Wartezeit (unvorhersehbar, kein fester Takt)
export function bgGlitch(g,W,H){
 const now=performance.now();
 if(!BG_GL.next)BG_GL.next=now+2000+bgExp(5000);
 if(now>=BG_GL.next&&now>BG_GL.until){const dur=40*Math.pow(30,Math.pow(Math.random(),1.35));   // Dauer stufenlos zufällig 40 ms … 1,2 s (logarithmisch, tendenziell eher kurz): mal nur ein Zucken, mal ein richtig langer Ausbruch
  BG_GL.until=now+dur;
  BG_GL.next=BG_GL.until+(Math.random()<.18?180+Math.random()*450:Math.min(40000,2500+bgExp(8000)));   // ab und zu ein Nachzucker direkt hinterher, sonst lange und unregelmäßige Pausen (meist 3–15 s, selten deutlich länger)
  BG_GL.roll=0;BG_GL.mode=Math.min(1,Math.random()*.7+dur/3000);BG_GL.pw=.25+Math.random()*.6+Math.min(.9,dur/900)}   // lange Ausbrüche sind tendenziell auch heftiger (mehr Streifen, eher Doppelbild)
 if(now>BG_GL.until)return;
 const cv=g.canvas,tr=g.getTransform?g.getTransform():null,k=tr?tr.a:cv.width/W;
 if(now>=BG_GL.roll){BG_GL.roll=now+45+Math.random()*60;BG_GL.sl=[];
  for(let i=0,n=Math.max(1,Math.round((2+Math.random()*8)*BG_GL.pw));i<n;i++){const h=6+Math.random()*(Math.random()<.25?120:46);BG_GL.sl.push({y:Math.random()*(H-h),h,dx:(Math.random()<.5?-1:1)*(8+Math.random()*(Math.random()<.2?140:48)),st:Math.random()<.25?.3+Math.random()*.7:0,inv:Math.random()<.35})}
  BG_GL.hue=Math.random()*360;BG_GL.tint=Math.random()}
 g.save();
 g.globalCompositeOperation='hue';g.globalAlpha=.3+.4*BG_GL.tint;g.fillStyle='hsl('+BG_GL.hue+',100%,50%)';g.fillRect(0,0,W,H);   // Farben kippen kurz
 g.globalCompositeOperation='source-over';g.globalAlpha=1;
 for(const s of BG_GL.sl){
  const sy=Math.max(0,Math.floor(s.y*k)),sh=Math.max(1,Math.min(cv.height-sy,Math.floor(s.h*k)));
  g.drawImage(cv,0,sy,cv.width,sh,s.dx,s.y-s.h*s.st*.2,W,s.h*(1+s.st*.4));   // Streifen aus dem Bild selbst, seitlich versetzt (teils vertikal gestreckt)
  g.globalCompositeOperation='lighter';g.fillStyle='rgba(0,255,255,.15)';g.fillRect(0,s.y,W,s.h*.5);g.fillStyle='rgba(255,0,140,.15)';g.fillRect(0,s.y+s.h*.5,W,s.h*.5);   // Farbsäume
  if(s.inv){g.globalCompositeOperation='difference';g.fillStyle='rgba(110,190,255,.4)';g.fillRect(0,s.y,W,s.h)}
  g.globalCompositeOperation='source-over'}
 g.globalCompositeOperation='lighter';
 for(let i=0;i<4;i++){g.fillStyle='rgba('+(Math.random()<.5?'160,120,255':'120,255,240')+','+(.08+Math.random()*.14)+')';g.fillRect(0,Math.random()*H,W,1+Math.random()*2)}   // dünne Scanlines
 if(BG_GL.mode>.6){g.globalAlpha=.22;g.drawImage(cv,0,0,cv.width,cv.height,(Math.random()<.5?-1:1)*(6+Math.random()*10),0,W,H)}   // starker Ausbruch: Doppelbild
 g.restore()}
