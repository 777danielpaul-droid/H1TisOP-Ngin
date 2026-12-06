// Puter.js als KI-Anbieter (Chat + Bildgenerierung/Bildbearbeitung). Erster Provider hinter core/ai-provider.js.
// - Kein API-Schlüssel im Code: Puter arbeitet mit dem Konto des Nutzers (User-Pays-Modell), Anmeldung per puter.auth.signIn().
// - Das Script wird erst geladen, wenn der KI-Reiter geöffnet wird (ready()); es ist ein Fremd-Script (js.puter.com), das sich laufend ändert -> alle Aufrufe defensiv.
// - Bildmodelle: die Gemini-Bildmodelle von Puter nehmen ein Referenzbild als input_image (Base64) und liefern laut Doku derzeit 1024x1024.
import{AI_ERR,AIError,aiBlobToDataURL,aiNormalizeError,aiRegister}from'./ai-provider.js';
const PUTER_SRC='https://js.puter.com/v2/';
let puterLoading=null;
function puterLoad(){
 if(typeof window==='undefined'||typeof document==='undefined')return Promise.reject(new AIError(AI_ERR.NETWORK,'Puter ist nur im Browser verfügbar.'));
 if(window.puter)return Promise.resolve(window.puter);
 if(puterLoading)return puterLoading;
 puterLoading=new Promise((ok,no)=>{const s=document.createElement('script');s.src=PUTER_SRC;s.async=true;
  s.onload=()=>window.puter?ok(window.puter):(puterLoading=null,no(new AIError(AI_ERR.NETWORK,'Puter wurde geladen, ist aber nicht verfügbar.')));
  s.onerror=()=>{puterLoading=null;no(new AIError(AI_ERR.NETWORK,'Puter konnte nicht geladen werden (Netzwerk, Werbeblocker oder Firewall?).'))};
  document.head.appendChild(s)});
 return puterLoading}
// Antwort von puter.ai.chat (String, {message:{content}}, {text}, Teile-Array) -> Text
function puterChatText(r){
 if(r==null)return '';if(typeof r==='string')return r;
 const m=r.message&&r.message.content!=null?r.message.content:(r.text!=null?r.text:r.content);
 if(typeof m==='string')return m;
 if(Array.isArray(m))return m.map(x=>typeof x==='string'?x:(x&&x.text)||'').join('');
 return String(m||'')}
// HTMLImageElement (puter.ai.txt2img) -> PNG-Blob
async function puterImgToBlob(img){
 if(img instanceof Blob)return img;
 const src=img&&img.src;if(!src)throw new AIError(AI_ERR.UNKNOWN,'Das Modell hat kein Bild geliefert.');
 try{const r=await fetch(src);if(r.ok){const b=await r.blob();if(b&&b.size)return b}}catch(e){}
 if(img.decode)try{await img.decode()}catch(e){}
 const c=document.createElement('canvas');c.width=img.naturalWidth||1024;c.height=img.naturalHeight||1024;c.getContext('2d').drawImage(img,0,0);
 return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new AIError(AI_ERR.UNKNOWN,'Das Bild war leer.')),'image/png'))}
const puterAbortIf=signal=>{if(signal&&signal.aborted)throw new AIError(AI_ERR.CANCELED)};
export const puterProvider={
 id:'puter',label:'Puter',
 capabilities:{chat:true,image:true,imageEdit:true,vision:true},
 // Modellnamen ändern sich bei Puter öfter; beide unterstützen input_image. Die Liste ist nur der Vorschlag der Oberfläche.
 imageModels:[{id:'gemini-2.5-flash-image-preview',label:'Gemini 2.5 Flash Image (schnell)'},{id:'gemini-3-pro-image-preview',label:'Gemini 3 Pro Image (beste Qualität)'}],
 ready:()=>puterLoad().then(()=>true),
 async isSignedIn(){const p=await puterLoad();try{return !!p.auth.isSignedIn()}catch(e){return false}},
 // MUSS direkt im Klick-Handler aufgerufen werden (vorher ready() abwarten), sonst blockt der Browser das Anmelde-Fenster
 signIn(){
  const p=typeof window!=='undefined'&&window.puter;
  if(!p)return Promise.reject(new AIError(AI_ERR.NETWORK,'Puter ist noch nicht geladen – bitte kurz warten und erneut klicken.'));
  return Promise.resolve(p.auth.signIn()).then(()=>true,e=>{throw aiNormalizeError(e)})},
 async user(){const p=await puterLoad();try{const u=await p.auth.getUser();return u?{name:u.username||u.email||'Puter-Nutzer'}:null}catch(e){return null}},
 async chat(messages,{model,signal,onText}={}){
  const p=await puterLoad();puterAbortIf(signal);
  try{
   const o={stream:true};if(model)o.model=model;
   const res=await p.ai.chat(messages,o);let out='';
   if(res&&typeof res[Symbol.asyncIterator]==='function'){
    for await(const part of res){puterAbortIf(signal);const t=part&&typeof part.text==='string'?part.text:'';if(t){out+=t;if(onText)onText(out)}}}
   else{out=puterChatText(res);if(onText)onText(out)}
   return out}
  catch(e){throw aiNormalizeError(e)}},
 async image({prompt,refImage,model,signal}){
  const p=await puterLoad();puterAbortIf(signal);
  try{
   const o={model:model||puterProvider.imageModels[0].id};
   if(refImage){const d=await aiBlobToDataURL(refImage),i=d.indexOf(',');o.input_image=d.slice(i+1);o.input_image_mime_type=refImage.type||(d.slice(5,d.indexOf(';'))||'image/png')}
   const img=await p.ai.txt2img(prompt,o);puterAbortIf(signal);
   return await puterImgToBlob(img)}
  catch(e){throw aiNormalizeError(e)}},
 // Referenzbild des Nutzers kurz beschreiben lassen (Sichtmodell); schlägt es fehl, beschreibt der Nutzer die Figur selbst
 async describeImage(blob,instruction,{model,signal}={}){
  const p=await puterLoad();puterAbortIf(signal);
  try{const d=await aiBlobToDataURL(blob),o={};if(model)o.model=model;return puterChatText(await p.ai.chat(instruction,d,false,o))}
  catch(e){throw aiNormalizeError(e)}}
};
aiRegister(puterProvider);
