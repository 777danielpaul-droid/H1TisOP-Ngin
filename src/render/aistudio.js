// Oberfläche des KI-Designers (Reiter im Eigene-Figur-Editor): Anmeldung, Chat, Referenzbild, Charakterbrief, Sheet-Erzeugung mit Fortschritt.
// Spricht nur mit core/ai-provider.js (Puter ist der erste Anbieter) und kennt den Editor nur über die Funktionen in ctx:
//  ctx.begin(profile,desc) -> bool   legt eine NEUE Figur an (fragt bei ungespeicherten Änderungen), bestehende Figuren werden nie überschrieben
//  ctx.addFiles(files)               gibt fertige Sheets (File "<sheet>.png") an die bestehende Import-Pipeline
//  ctx.validate(key,blob)            prüft ein Sheet mit der bestehenden Auswertung (Raster, Hintergrund)
//  ctx.setStatus(text,bad)
import{CUS_TEMPLATES,CUS_SHEETS}from'../core/custom.js';
import{AI_ERR,aiDefault,aiList,aiNormalizeError}from'../core/ai-provider.js';
import'../core/ai-puter.js';
import{aiChatMessages,aiCleanDesc,aiParseBrief,aiRefPrompt,aiSheetKeys,aiSheetLabel,aiGenerateSheets}from'../core/ai-character.js';
const aiEl=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.textContent=h;return e};
// Zustand lebt im Modul: Chat, Referenzbild und Brief bleiben beim Wechseln der Reiter / Schließen des Editors erhalten
const AIS={history:[],ref:null,refDesc:null,gen:null,brief:null,busy:null,provider:null,signed:false};
const aiShrink=async(blob,max=1024)=>{const bm=await createImageBitmap(blob),k=Math.min(1,max/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*k));c.height=Math.max(1,Math.round(bm.height*k));
 c.getContext('2d').drawImage(bm,0,0,c.width,c.height);if(bm.close)bm.close();return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('Bild konnte nicht gelesen werden')),'image/png'))};
export function buildAiPane(ctx){
 const root=aiEl('div','ai-box');root.id='st-pane-ai';
 root.innerHTML=`<div class="ai-top"><b>KI-Designer</b><span class="st-sm" id="ai-who">Lade Puter …</span><button id="ai-login" hidden>Mit Puter anmelden</button><span id="ai-pv" hidden></span></div>
 <p class="st-sm" style="margin:0">Beschreibe deinen Kämpfer im Chat. Die KI erstellt daraus einen Charakterbrief, ein Referenzbild und danach die Sprite-Sheets – mit denselben Prompts wie der Master-Prompt. Die Kosten trägt dein eigenes Puter-Konto.</p>
 <div class="ai-log" id="ai-log"></div>
 <div class="ai-ref" id="ai-ref" hidden><img id="ai-ref-img" alt="Referenzbild"><span class="st-sm" id="ai-ref-n"></span><button id="ai-ref-x" title="Referenzbild entfernen">✕</button></div>
 <div class="ai-in"><textarea id="ai-text" rows="2" placeholder="z. B. Eine junge Kitsune-Kämpferin mit silbernem Haar, rotem Kimono und blauem Geisterfeuer …"></textarea>
  <div class="ai-btns" style="display:flex;flex-direction:column;gap:4px"><button id="ai-send">Senden</button><button id="ai-attach" title="Referenzbild einfügen (auch per Strg+V oder Drag &amp; Drop)">Referenzbild</button></div></div>
 <div style="display:flex;gap:8px;flex-wrap:wrap"><button id="ai-finish" title="Die KI fasst alles zu einem Charakterbrief zusammen">Charakterbrief erstellen</button><button id="ai-new">Neuer Chat</button></div>
 <input type="file" id="ai-file" accept="image/*" hidden>
 <div class="ai-brief" id="ai-brief" hidden><b>Charakterbrief</b>
  <label>Name <input id="ai-name" maxlength="14"></label>
  <label>Vorlage <select id="ai-tpl"></select></label>
  <label>Glow <input type="color" id="ai-glow"></label>
  <label style="align-items:flex-start;flex-direction:column">Beschreibung (Englisch, wird für die Bilder verwendet)<textarea id="ai-desc"></textarea></label>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button id="ai-mkref">Referenzbild erzeugen</button><button id="ai-useref" title="Dein eigenes Bild direkt als Vorlage für alle Sheets nutzen" hidden>Mein Bild direkt verwenden</button></div>
  <div class="ai-gen" id="ai-gen" hidden><img id="ai-gen-img" alt="Erzeugtes Referenzbild"></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><label>Umfang <select id="ai-mode"><option value="core">Kern: ${aiSheetKeys('core').length} Sheets (spielbar)</option><option value="all">Alle ${aiSheetKeys('all').length} Sheets</option></select></label>
   <label>Bildmodell <select id="ai-model"></select></label><button id="ai-run" disabled>Figur erzeugen</button><button id="ai-stop" hidden>Abbrechen</button></div>
  <div class="st-sm" id="ai-hint"></div><div class="ai-prog" id="ai-prog"></div></div>`;
 const q=id=>root.querySelector('#'+id),u={who:q('ai-who'),login:q('ai-login'),log:q('ai-log'),ref:q('ai-ref'),refImg:q('ai-ref-img'),refN:q('ai-ref-n'),text:q('ai-text'),brief:q('ai-brief'),name:q('ai-name'),tpl:q('ai-tpl'),glow:q('ai-glow'),desc:q('ai-desc'),
  gen:q('ai-gen'),genImg:q('ai-gen-img'),mode:q('ai-mode'),model:q('ai-model'),run:q('ai-run'),stop:q('ai-stop'),hint:q('ai-hint'),prog:q('ai-prog'),mkref:q('ai-mkref'),useref:q('ai-useref'),send:q('ai-send'),file:q('ai-file')};
 for(const t of CUS_TEMPLATES){const o=aiEl('option',null,t[1]);o.value=t[0];u.tpl.appendChild(o)}
 const P=()=>AIS.provider||(AIS.provider=aiDefault());
 const say=(role,text)=>{const m=aiEl('div','ai-m '+role,text);u.log.appendChild(m);u.log.scrollTop=u.log.scrollHeight;return m};
 const shown=t=>t.replace(/```[\s\S]*?```/g,'[Charakterbrief ↓]').trim()||'…';
 const err=e=>{const x=aiNormalizeError(e);say('e',x.message);if(x.code===AI_ERR.AUTH){AIS.signed=false;sync()}ctx.setStatus(x.message,x.code!==AI_ERR.CANCELED);return x};
 const lock=on=>{for(const b of[u.send,u.mkref,u.run,q('ai-finish'),q('ai-new')])b.disabled=!!on;u.stop.hidden=!on||!AIS.runner}
 function sync(){const p=P();u.login.hidden=AIS.signed;u.who.textContent=!p?'Kein KI-Anbieter verfügbar':AIS.signed?`Angemeldet bei ${p.label}${AIS.user?': '+AIS.user:''}`:`Nicht angemeldet (${p.label})`;
  const ok=!!(AIS.gen||AIS.ref);u.run.disabled=!!AIS.busy||!ok||!AIS.brief;u.useref.hidden=!AIS.ref;u.hint.textContent=AIS.brief&&!ok?'Erst ein Referenzbild erzeugen oder eigenes Bild anhängen.':''}
 async function refreshAuth(){const p=P();if(!p){sync();return}try{await p.ready();AIS.signed=await p.isSignedIn();const w=AIS.signed&&await p.user();AIS.user=w?w.name:''}catch(e){AIS.signed=false;u.who.textContent=aiNormalizeError(e).message}sync()}
 u.login.onclick=()=>{const p=P();if(!p)return;p.signIn().then(refreshAuth,e=>{err(e)})};   // direkt im Klick (Pop-up)
 const models=()=>{const p=P(),prev=u.model.value;u.model.innerHTML='';for(const m of(p&&p.imageModels)||[]){const o=aiEl('option',null,m.label);o.value=m.id;u.model.appendChild(o)}if(prev&&[...u.model.options].some(o=>o.value===prev))u.model.value=prev};
 const setRef=async f=>{if(!f)return;try{AIS.ref=await aiShrink(f);AIS.refDesc=null;u.refImg.src=URL.createObjectURL(AIS.ref);u.refN.textContent=(f.name||'Bild aus Zwischenablage')+' – wird als Referenz verwendet';u.ref.hidden=false;say('b','Referenzbild angehängt. Schreib dazu, was angepasst werden soll – oder „Charakterbrief erstellen“.');sync()}catch(e){err(e)}};
 const clearRef=()=>{AIS.ref=null;AIS.refDesc=null;u.ref.hidden=true;u.refImg.removeAttribute('src');sync()};
 q('ai-attach').onclick=()=>u.file.click();u.file.onchange=()=>{setRef(u.file.files[0]);u.file.value=''};q('ai-ref-x').onclick=clearRef;
 root.addEventListener('paste',e=>{const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\//.test(x.type));if(f){e.preventDefault();setRef(f)}});
 for(const n of['dragenter','dragover'])root.addEventListener(n,e=>{e.preventDefault();e.stopPropagation()});
 root.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();const f=[...e.dataTransfer.files].find(x=>/^image\//.test(x.type));if(f)setRef(f)});   // stopPropagation: nicht als Sheet-Import behandeln
 function showBrief(b){AIS.brief=b;u.name.value=b.profile.name;u.tpl.value=b.profile.template;u.glow.value=b.profile.glow;u.desc.value=b.desc;u.brief.hidden=false;sync()}
 const readBrief=()=>{if(!AIS.brief)return null;const p={...AIS.brief.profile,name:u.name.value,template:u.tpl.value,glow:u.glow.value},d=aiCleanDesc(u.desc.value);return{profile:p,desc:d}};
 async function send(text){const p=P();if(!p||AIS.busy)return;if(!AIS.signed){say('e','Bitte zuerst bei Puter anmelden.');u.login.focus();return}
  text=(text||'').trim();if(!text&&!AIS.ref)return;
  const needDesc=!!(AIS.ref&&AIS.refDesc==null);
  say('u',text||'(Referenzbild)');u.text.value='';
  const bubble=say('b',needDesc?'Analysiere Referenzbild …':'…');AIS.busy=true;lock(true);
  let pushed=false;
  try{
   let content=text;
   if(needDesc){
    try{AIS.refDesc=p.describeImage?await p.describeImage(AIS.ref,'Describe the character in this image for an artist: species, body, face, hair, outfit, colors, accessories. English, max 90 words.'):''}
    catch(e){const x=aiNormalizeError(e);if([AI_ERR.AUTH,AI_ERR.FUNDS,AI_ERR.CANCELED].includes(x.code))throw x;AIS.refDesc=''}
    bubble.textContent='…';
    content+=`\n[Reference image attached. ${AIS.refDesc?'Visual description: '+AIS.refDesc.slice(0,700):'It could not be analyzed – ask the player to describe it briefly.'}]`}
   AIS.history.push({role:'user',content:content||'[Reference image attached]'});pushed=true;
   const out=await p.chat(aiChatMessages(AIS.history),{onText:t=>{bubble.textContent=shown(t);u.log.scrollTop=u.log.scrollHeight}});
   AIS.history.push({role:'assistant',content:out});bubble.textContent=shown(out);const b=aiParseBrief(out);if(b)showBrief(b)}
  catch(e){bubble.remove();if(pushed)AIS.history.pop();if(needDesc)AIS.refDesc=null;err(e)}
  AIS.busy=null;lock(false);sync()}
 u.send.onclick=()=>send(u.text.value);u.text.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(u.text.value)}});
 q('ai-finish').onclick=()=>send('Bitte schließe jetzt ab und erstelle den fertigen Charakterbrief als json-Block.');
 q('ai-new').onclick=()=>{if(AIS.history.length&&!confirm('Chat, Charakterbrief und Referenzbild verwerfen?'))return;AIS.history=[];AIS.brief=null;AIS.gen=null;clearRef();u.log.innerHTML='';u.brief.hidden=true;u.gen.hidden=true;u.prog.innerHTML='';say('b','Hallo! Beschreibe deinen Kämpfer – wie sieht er aus, wie kämpft er? Du kannst auch ein Referenzbild anhängen.');sync()};
 u.mkref.onclick=async()=>{const p=P(),b=readBrief();if(!p||!b)return;if(!AIS.signed){say('e','Bitte zuerst bei Puter anmelden.');return}
  AIS.busy=true;lock(true);u.mkref.textContent='Erzeuge Referenzbild …';
  try{const blob=await p.image({prompt:aiRefPrompt(b.desc,!!AIS.ref),refImage:AIS.ref||undefined,model:u.model.value});AIS.gen=blob;u.genImg.src=URL.createObjectURL(blob);u.gen.hidden=false;u.mkref.textContent='Neu erzeugen'}
  catch(e){u.mkref.textContent='Referenzbild erzeugen';err(e)}
  AIS.busy=null;lock(false);sync()};
 u.useref.onclick=()=>{AIS.gen=null;u.gen.hidden=true;u.mkref.textContent='Referenzbild erzeugen';say('b','Dein Bild wird direkt als Vorlage für alle Sheets verwendet.');sync()};
 const row={};const mkRows=keys=>{u.prog.innerHTML='';for(const k of keys){const d=aiEl('div','',`○ ${aiSheetLabel(k)}`);row[k]=d;u.prog.appendChild(d)}};
 const mark=(k,cls,t)=>{const d=row[k];if(d){d.className=cls;d.textContent=t}};
 u.run.onclick=async()=>{const p=P(),b=readBrief();if(!p||!b)return;const ref=AIS.gen||AIS.ref;if(!ref){sync();return}
  if(!AIS.signed){say('e','Bitte zuerst bei Puter anmelden.');return}
  const keys=aiSheetKeys(u.mode.value);
  if(!confirm(`Es werden bis zu ${keys.length} Bilder erzeugt (mit Wiederholungen eventuell mehr). Die Kosten trägt dein Puter-Konto. Fortfahren?`))return;
  if(!ctx.begin(b.profile,b.desc))return;   // neue Figur – bestehende bleiben unberührt
  mkRows(keys);AIS.runner=new AbortController();AIS.busy=true;lock(true);ctx.setStatus('KI erzeugt die Sheets …');
  try{const res=await aiGenerateSheets({provider:p,keys,desc:b.desc,ref,model:u.model.value,signal:AIS.runner.signal,validate:ctx.validate,
    onSheet:(k,blob)=>ctx.addFiles([new File([blob],k+'.png',{type:'image/png'})]),
    onProgress:o=>{const n=`${aiSheetLabel(o.key)}`;if(o.state==='run')mark(o.key,'run',`… ${n} (Versuch ${o.attempt})`);else if(o.state==='ok')mark(o.key,'ok',`✓ ${n}${o.notes&&o.notes.length?' – '+o.notes[0]:''}`);else if(o.state==='retry')mark(o.key,'run',`↻ ${n}: ${o.message}`);else mark(o.key,'fail',`✗ ${n}: ${o.message}`)}});
   const bad=Object.keys(res).filter(k=>res[k].error).length;
   say('b',bad?`Fertig – ${keys.length-bad} von ${keys.length} Sheets erzeugt. Fehlgeschlagene kannst du im Reiter „Sheets“ nachladen oder hier erneut starten. Die Figur ist noch NICHT gespeichert: prüfe die Vorschau und klicke auf Speichern.`:'Fertig! Prüfe die Vorschau rechts und speichere die Figur. Es wurde eine neue Figur angelegt, deine bisherigen bleiben unverändert.');
   ctx.setStatus(bad?`${bad} Sheet(s) fehlgeschlagen.`:'Alle Sheets erzeugt – bitte prüfen und speichern.',!!bad)}
  catch(e){err(e)}
  AIS.runner=null;AIS.busy=null;lock(false);sync()};
 u.stop.onclick=()=>{if(AIS.runner)AIS.runner.abort()};
 say('b','Hallo! Beschreibe deinen Kämpfer – wie sieht er aus, wie kämpft er? Du kannst auch ein Referenzbild anhängen.');models();
 return{el:root,onShow(){models();refreshAuth()}}}
