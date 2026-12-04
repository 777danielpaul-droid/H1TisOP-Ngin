// Character-Export (render/customstudio.js „JSON Datei“, Checkbox „Bilder“) -> feste Roster-Daten.
// Nutzung: node tools/import-character-export.mjs pfad/zum/export.json
// Schreibt assets/<set>/atlas.<ext> + meta.json und generiert src/core/generatedChars.js.
// Ohne eingebettetes Atlas-Bild bricht der Import ab: die mv_* Frames sind dann nicht im Spiel vorhanden.
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const arg=process.argv[2];
if(!arg){console.error('Nutzung: node tools/import-character-export.mjs <export.json>');process.exit(1)}
let d;try{d=JSON.parse(fs.readFileSync(arg,'utf8'))}catch(e){console.error('JSON nicht lesbar: '+e.message);process.exit(1)}
if(d.format!=='hitisop-character-export'){console.error('Kein hitisop-character-export (format falsch)');process.exit(1)}
const id=d.targetId||'custom',set=d.sprite&&d.sprite.set||id;
const url=d.images&&d.images.atlas;
if(!url||!/^data:image\//.test(url)){
 console.error('\nFEHLER: Der Export enthält kein eingebettetes Atlas-Bild (data.images.atlas).');
 console.error('Bitte im Character Editor die Checkbox „Bilder“ anhaken, erneut „JSON Datei“ klicken und die neue Datei hier übergeben.');
 console.error('Ohne Bild kann ich die mv_* Frames nicht nach assets/ legen - die hardcodierten Animationen würden ins Leere zeigen.\n');process.exit(1)}
const m=/^data:image\/(webp|png|jpeg);base64,(.+)$/.exec(url);
if(!m){console.error('Atlas-Bild ist kein WebP/PNG/JPEG-Data-URL');process.exit(1)}
const bytes=Buffer.from(m[2],'base64');if(!bytes.length){console.error('Atlas-Bild ist leer');process.exit(1)}
const frames=d.sprite.frames||{},anims=d.animations||{};
const missing=[];for(const k in anims)for(const n of (anims[k].frames||[]))if(!frames[n])missing.push(k+': '+n);
if(missing.length){console.error('Animationen verweisen auf Frames ohne Atlas-Eintrag:\n  '+missing.slice(0,12).join('\n  '));process.exit(1)}
const ext=m[1]==='jpeg'?'jpg':m[1];
const w=d.sprite.atlasWidth||Math.max(1,...Object.values(frames).map(f=>(f.x||0)+(f.w||0)))+2;
const h=Math.max(1,...Object.values(frames).map(f=>(f.y||0)+(f.h||0)))+2;
const dir=path.join(root,'assets',set);fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'atlas.'+ext),bytes);
const meta={frames,standH:d.sprite.standHeight||300,atlas:[w,h],cell:d.sprite.cell||512,anims};
fs.writeFileSync(path.join(dir,'meta.json'),JSON.stringify(meta,null,2));
const statePath=path.join(root,'tools','generated-chars.json');
const state=fs.existsSync(statePath)?JSON.parse(fs.readFileSync(statePath,'utf8')):{};
state[id]={character:d.character,spriteDef:{...(d.sprite.def||{}),anims}};
fs.writeFileSync(statePath,JSON.stringify(state,null,2));
const js='// GENERIERT von tools/import-character-export.mjs - NICHT von Hand bearbeiten.\n'
 +'// Quelle: Character-Export mit eingebetteten Bildern. Zum Ändern: Editor -> „Bilder“ -> JSON Datei -> Import erneut ausführen.\n'
 +'export const GENERATED_CHARS='+JSON.stringify(Object.fromEntries(Object.entries(state).map(([k,v])=>[k,v.character])),null,2)+';\n'
 +'export const GENERATED_SPRITE_DEFS='+JSON.stringify(Object.fromEntries(Object.entries(state).map(([k,v])=>[k,v.spriteDef])),null,2)+';\n';
fs.writeFileSync(path.join(root,'src','core','generatedChars.js'),js);
console.log('Importiert: '+id+' (Sprite-Satz '+set+')');
console.log('  assets/'+set+'/atlas.'+ext+' + meta.json ('+Object.keys(frames).length+' Frames, '+Object.keys(anims).length+' Animationen)');
console.log('  src/core/generatedChars.js ('+Object.keys(state).join(', ')+')');
console.log('Bitte „npm run check“ ausführen und das Spiel testen.');
