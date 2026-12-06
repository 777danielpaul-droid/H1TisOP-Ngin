// Puter.js als KI-Anbieter (Chat + Bildgenerierung/Bildbearbeitung). Erster Provider hinter core/ai-provider.js.
// - Kein API-Schlüssel im Code: Puter arbeitet mit dem Konto des Nutzers (User-Pays-Modell), Anmeldung per puter.auth.signIn().
// - Das Script wird erst geladen, wenn der KI-Reiter geöffnet wird (ready()); es ist ein Fremd-Script (js.puter.com), das sich laufend ändert -> alle Aufrufe defensiv.
// - Bildmodelle: die Gemini-Bildmodelle von Puter nehmen ein Referenzbild als input_image (Base64) und liefern mit quality:'1K' 1024x1024.
import{AI_ERR,AIError,aiBlobToDataURL,aiNormalizeError,aiRegister}from'./ai-provider.js';
const PUTER_SRC='https://js.puter.com/v2/';
// Aktuelle Chat-/Vision-Modelle laut Puter-Katalog (alle unterstützen Text + Bild). Explizit mitgeben, sonst meldet Puter „Model not found: undefined“.
const PUTER_CHAT_MODELS=['gpt-5.4-nano','gemini-2.5-flash','gpt-4o-mini'];
let puterChatModel=PUTER_CHAT_MODELS[0];
let puterLoading=null;
const puterIsModelErr=e=>/model\s*not\s*found|unknown\s*model|invalid\s*model|no\s*such\s*model/i.test(aiNormalizeError(e).message);
const puterChatCandidates=model=>model?[model]:[puterChatModel,...PUTER_CHAT_MODELS.filter(m=>m!==puterChatModel)];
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
 if(r.error)throw r.error;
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
 chatModels:PUTER_CHAT_MODELS,
 // Aktuelle Bildmodelle laut Puter-Doku (alle unterstützen input_image für Bild-zu-Bild).
 imageModels:[
  {id:'gemini-3.1-flash-image',label:'Gemini 3.1 Flash Image (schnell)'},
  {id:'gemini-3-pro-image',label:'Gemini 3 Pro Image (beste Qualität)'},
  {id:'gemini-nano-banana-2.1',label:'Nano Banana 2.1'},
  {id:'gpt-image-2.6-flare',label:'GPT Image 2.6 (OpenAI)'}],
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
  let lastErr=null;
  for(const m of puterChatCandidates(model)){
   let out='';
   try{
    const o={model:m,stream:true};if(signal)o.signal=signal;
    const res=await p.ai.chat(messages,false,o);
    if(res&&typeof res[Symbol.asyncIterator]==='function'){
     for await(const part of res){
      puterAbortIf(signal);
      if(part&&(part.type==='error'||part.error))throw part.error||part;
      const t=part&&(!part.type||part.type==='text')&&typeof part.text==='string'?part.text:'';
      if(t){out+=t;if(onText)onText(out)}}}
    else{out=puterChatText(res);if(onText)onText(out)}
    if(!model)puterChatModel=m;
    return out}
   catch(e){
    const err=aiNormalizeError(e);
    if(!model&&!out&&puterIsModelErr(err)){lastErr=err;continue}
    throw err}}
  throw lastErr||new AIError(AI_ERR.UNKNOWN,'Kein passendes Puter-Chatmodell verfügbar.')},
 async image({prompt,refImage,model,signal}){
  const p=await puterLoad();puterAbortIf(signal);
  try{
   const id=model||puterProvider.imageModels[0].id,o={model:id};
   if(/^gemini-/i.test(id))o.quality='1K';   // gemini-3.1-flash-image nutzt sonst 512 px Standardauflösung
   if(refImage){const d=await aiBlobToDataURL(refImage),i=d.indexOf(',');o.input_image=d.slice(i+1);o.input_image_mime_type=refImage.type||(d.slice(5,d.indexOf(';'))||'image/png')}
   const img=await p.ai.txt2img(prompt,o);puterAbortIf(signal);
   return await puterImgToBlob(img)}
  catch(e){throw aiNormalizeError(e)}},
 // Referenzbild des Nutzers kurz beschreiben lassen (Sichtmodell); schlägt es fehl, beschreibt der Nutzer die Figur selbst
 async describeImage(blob,instruction,{model,signal}={}){
  const p=await puterLoad();puterAbortIf(signal);
  const d=await aiBlobToDataURL(blob);let lastErr=null;
  for(const m of puterChatCandidates(model)){
   try{
    const o={model:m};if(signal)o.signal=signal;
    const txt=puterChatText(await p.ai.chat(instruction,d,false,o));
    if(!model)puterChatModel=m;
    return txt}
   catch(e){
    const err=aiNormalizeError(e);
    if(!model&&puterIsModelErr(err)){lastErr=err;continue}
    throw err}}
  throw lastErr||new AIError(AI_ERR.UNKNOWN,'Kein passendes Puter-Sichtmodell verfügbar.')}
};
aiRegister(puterProvider);
