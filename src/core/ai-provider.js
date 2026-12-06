// KI-Anbieter-Schnittstelle für den AI Character Studio (ohne DOM, ohne feste Abhängigkeit von einem Anbieter).
// Der Charaktereditor spricht nur mit dieser Schicht; Puter ist der erste Anbieter (core/ai-puter.js), weitere (eigene API über den Server, andere Bildmodelle) kommen als zusätzliche Provider dazu.
//
// Ein Provider ist ein Objekt:
//  { id, label, capabilities:{chat,image,imageEdit,vision}, imageModels:[{id,label}],
//    ready()            -> Promise   lädt/initialisiert den Anbieter (beim Öffnen des KI-Reiters, NICHT im Klick, sonst blockt der Browser das Anmelde-Fenster)
//    isSignedIn()       -> Promise<boolean>
//    signIn()           -> Promise   muss synchron im Klick-Handler gestartet werden (Pop-up)
//    user()             -> Promise<{name}|null>
//    chat(messages,{model,signal,onText}) -> Promise<string>   messages = [{role:'system'|'user'|'assistant',content:string}]
//    image({prompt,refImage,model,signal}) -> Promise<Blob>    refImage = Blob (optional, Bild-zu-Bild)
//    describeImage(blob,instruction,{model,signal}) -> Promise<string>   (optional)
//  }
// Fehler werden auf wenige Codes vereinheitlicht (AIError.code), damit die Oberfläche anbieterunabhängig reagieren kann.
// Keine API-Schlüssel im Clientcode: Puter arbeitet mit dem Konto des Nutzers (User-Pays); ein späterer eigener Anbieter spricht den eigenen Server an, der Schlüssel und Kontingent verwaltet.
export const AI_ERR=Object.freeze({AUTH:'auth',FUNDS:'funds',LIMIT:'limit',CONTENT:'content',NETWORK:'network',CANCELED:'canceled',UNKNOWN:'unknown'});
export const AI_ERR_TEXT={
 auth:'Bitte zuerst anmelden.',
 funds:'Das Guthaben bzw. Kontingent ist aufgebraucht.',
 limit:'Zu viele Anfragen – bitte kurz warten und erneut versuchen.',
 content:'Das Modell hat die Anfrage abgelehnt. Beschreibung anpassen und erneut versuchen.',
 network:'Keine Verbindung zum KI-Dienst.',
 canceled:'Abgebrochen.',
 unknown:'Unbekannter Fehler beim KI-Dienst.'};
export class AIError extends Error{constructor(code,message,cause){super(message||AI_ERR_TEXT[code]||code);this.name='AIError';this.code=code;this.cause=cause}}
// Beliebige Fehlerformen (Error, {error:{code,message}}, Strings) -> AIError
export function aiNormalizeError(e){
 if(e instanceof AIError)return e;
 const raw=(e&&e.error&&typeof e.error==='object')?e.error:e,code=String((raw&&(raw.code||raw.error))||'').toLowerCase(),sub=String((raw&&raw.errorCode)||'').toLowerCase(),msg=String((raw&&raw.message)||(e&&e.message)||(typeof e==='string'?e:'')||''),t=(code+' '+sub+' '+msg).toLowerCase();
 let c=AI_ERR.UNKNOWN;
 if((e&&e.name==='AbortError')||/abort|auth_canceled|cancell?ed|user.?cancel|dialog.?closed/.test(t))c=AI_ERR.CANCELED;
 else if(/not.?signed|sign.?in|log.?in|unauthori[sz]ed|token|forbidden|auth(?!_canceled)/.test(t))c=AI_ERR.AUTH;
 else if(/rate.?limit|too many|429|throttl/.test(t))c=AI_ERR.LIMIT;
 else if(/insufficient|credit|funds|balance|quota|payment|usage.?limit|out of usage|402/.test(t))c=AI_ERR.FUNDS;
 else if(/safety|policy|blocked|refus|moderat|prohibited|not allowed|content/.test(t))c=AI_ERR.CONTENT;
 else if(/network|failed to fetch|failed to load|timeout|timed out|offline|connection/.test(t))c=AI_ERR.NETWORK;
 return new AIError(c,c===AI_ERR.UNKNOWN&&msg?msg:AI_ERR_TEXT[c],e)}
// Registry: Reihenfolge = Registrierung; der erste Provider ist der Standard
const AI_REG=new Map();
export const aiRegister=p=>{if(p&&p.id)AI_REG.set(p.id,p);return p};
export const aiGet=id=>AI_REG.get(id)||null;
export const aiList=()=>[...AI_REG.values()];
export const aiDefault=()=>aiList()[0]||null;
// Blob <-> Base64 (für Bild-zu-Bild-Aufrufe)
export function aiBlobToDataURL(blob){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result));r.onerror=()=>no(new AIError(AI_ERR.UNKNOWN,'Bild konnte nicht gelesen werden'));r.readAsDataURL(blob)})}
