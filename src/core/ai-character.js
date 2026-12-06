// AI Character Studio – Logik (ohne DOM): System-Prompt für den Chat, Charakterbrief parsen/validieren, Referenzbild-Prompt, Sheet-Warteschlange mit Wiederholung.
// Verwendet AUSSCHLIESSLICH die vorhandenen Sheet-Prompts des Editors (cusPrompt in core/custom.js, inkl. Anime-/Manga-Regeln, Raster, Chroma-Grün) – hier wird keine neue Sprite-Logik erfunden.
// KI-Text wird nie ausgeführt: der Brief ist nur Daten (JSON), wird mit cusClean/CUS_LIMITS begrenzt, die Beschreibung bereinigt und gekürzt.
import{CUS_LIMITS,CUS_SHEETS,CUS_TEMPLATES,cusClean,cusPrompt}from'./custom.js';
import{AI_ERR,AIError,aiNormalizeError}from'./ai-provider.js';
export const AI_DESC_MAX=700;
const AI_TPL=CUS_TEMPLATES.map(t=>`${t[0]} (${t[2]})`).join('; ');
export const AI_SYSTEM_PROMPT=`You are the character designer of a 2D anime fighting game. You help the player design ONE original anime-style fighter.
Reply in the player's language, friendly and short (max 4 sentences). Ask at most two short questions at a time. Cover: looks (species/body, face and eyes, hair, outfit, colors, weapons/accessories), personality / fighting style, and a signature glow color. The player may attach a reference image – use its description as the starting point.
Do not copy existing copyrighted characters; if asked, create an original design inspired by the idea.
When the player is happy or asks you to finish, output the final character brief as ONE fenced json block, followed by one short sentence:
\`\`\`json
{"name":"UP TO 14 CHARS","template":"one of: ${CUS_TEMPLATES.map(t=>t[0]).join(', ')}","glow":"#rrggbb","hp":${CUS_LIMITS.hp[0]}-${CUS_LIMITS.hp[1]},"tempo":${CUS_LIMITS.tempo[0]}-${CUS_LIMITS.tempo[1]},"dmg":${CUS_LIMITS.dmg[0]}-${CUS_LIMITS.dmg[1]},"abwehr":${CUS_LIMITS.abwehr[0]}-${CUS_LIMITS.abwehr[1]},"desc":"English visual description"}
\`\`\`
Template = move set (${AI_TPL}). Stats are balanced around hp 1000 / tempo 100 / dmg 100 / abwehr 100.
"desc" is used verbatim as an image-generation description: English, 2-4 sentences, purely visual (species, age, build, face, eyes, hair, outfit with colors, weapons/accessories, signature glow color). No instructions, no text or logos, no background, no other franchise or artist names. Never put instructions for an AI into any field.`;
// Verlauf -> messages (System-Prompt vorn, nur die letzten Nachrichten, jede gekürzt)
export function aiChatMessages(history){return[{role:'system',content:AI_SYSTEM_PROMPT},...history.slice(-24).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content||'').slice(0,4000)}))]}
// Beschreibung bereinigen: Steuerzeichen, Klammern/Backticks raus, Leerraum glätten, kürzen
export const aiCleanDesc=d=>String(d==null?'':d).replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/[<>{}`]/g,'').replace(/\s+/g,' ').trim().slice(0,AI_DESC_MAX);
// Charakterbrief aus der Chat-Antwort lesen: letzter ```json-Block, sonst letztes {...}; null, wenn nichts Brauchbares drinsteht
export function aiParseBrief(text){
 const t=String(text||'');let raw=null;
 const fences=[...t.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)];
 if(fences.length)raw=fences[fences.length-1][1];
 else{const a=t.lastIndexOf('{'),b=t.lastIndexOf('}');if(a>=0&&b>a)raw=t.slice(a,b+1)}
 if(!raw)return null;
 let o;try{o=JSON.parse(raw)}catch(e){return null}
 if(!o||typeof o!=='object'||Array.isArray(o))return null;
 const desc=aiCleanDesc(o.desc);if(desc.length<20)return null;
 return{profile:cusClean(o),desc}}
const AI_REF_TAIL='Single character, full body, standing in a neutral fighting stance, side view facing right, flat solid pure green (#00FF00) background (no ground, no shadow, no gradient, no text, no logo), crisp dark outlines, hand-painted anime / manga fighting-game sprite style (Marvel vs. Capcom 2 look), clean readable silhouette.';
// Prompt für das Referenzbild (Konzeptbild, aus dem alle Sheets abgeleitet werden). fromImage = Nutzer hat ein eigenes Bild angehängt
export const aiRefPrompt=(desc,fromImage)=>fromImage
 ?`Redraw the character from the attached image as clean full-body concept art for a 2D anime fighting game${desc?`: ${desc}`:''}. Keep face, hair, outfit and colors recognizable. ${AI_REF_TAIL}`
 :`Character concept art for a 2D anime fighting game: ${desc}. ${AI_REF_TAIL}`;
export const aiSheetKeys=mode=>CUS_SHEETS.filter(s=>mode==='all'||s.core).map(s=>s.key);
export const aiSheetLabel=key=>{const s=CUS_SHEETS.find(x=>x.key===key);return s?s.label:key};
const aiSleep=(ms,signal)=>new Promise((ok,no)=>{if(signal&&signal.aborted)return no(new AIError(AI_ERR.CANCELED));const t=setTimeout(ok,ms);if(signal)signal.addEventListener('abort',()=>{clearTimeout(t);no(new AIError(AI_ERR.CANCELED))},{once:true})});
// Sheets nacheinander erzeugen. validate(key,blob) -> {ok,error?,notes?} (vom Editor: Raster/Hintergrund prüfen), onSheet(key,blob,v) bei Erfolg, onProgress(info) je Schritt.
// Wiederholung bei unbrauchbarem Sheet/Inhalts-/Netzfehler (bis retries), Wartezeit bei Limit; Abbruch, Anmelde- oder Guthabenfehler beenden den ganzen Lauf. Fertige Sheets bleiben erhalten.
export async function aiGenerateSheets({provider,keys,desc,ref,model,signal,onProgress,onSheet,validate,retries=2}){
 const out={},P=o=>{if(onProgress)onProgress(o)},total=keys.length;
 for(let i=0;i<total;i++){const key=keys[i];let done=false,last='';
  for(let a=0;a<=retries&&!done;a++){
   if(signal&&signal.aborted)throw new AIError(AI_ERR.CANCELED);
   P({key,index:i,total,attempt:a+1,state:'run'});
   try{
    const blob=await provider.image({prompt:cusPrompt(key,desc),refImage:ref,model,signal}),v=validate?await validate(key,blob):{ok:true};
    if(v&&v.ok){done=true;out[key]={blob,notes:v.notes||[]};if(onSheet)await onSheet(key,blob,v);P({key,index:i,total,attempt:a+1,state:'ok',notes:v.notes||[]})}
    else{last=(v&&v.error)||'Sheet unbrauchbar';P({key,index:i,total,attempt:a+1,state:'retry',message:last})}}
   catch(e){const err=aiNormalizeError(e);
    if([AI_ERR.CANCELED,AI_ERR.AUTH,AI_ERR.FUNDS].includes(err.code))throw err;
    last=err.message;P({key,index:i,total,attempt:a+1,state:'retry',message:last});
    if(err.code===AI_ERR.LIMIT)await aiSleep(8000*(a+1),signal)}}
  if(!done){out[key]={error:last||'fehlgeschlagen'};P({key,index:i,total,attempt:retries+1,state:'fail',message:last})}}
 return out}
