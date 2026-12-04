// Rendert hud.elec (Kombo-Anzeige, Story-HUD-Schrift) mit node-canvas in eine PNG -> .shots/elec_<name>.png
// Aufruf: node tests/_shot_elec.mjs <name> [pfad/zu/hud.js]     (ohne Pfad: src/render/hud.js)   Schrift ist Ersatz (F_TECH nicht installiert), die Farbverläufe stimmen.
import{createRequire}from'node:module';import path from'node:path';import fs from'node:fs';import{pathToFileURL}from'node:url';
const here=path.dirname(new URL(import.meta.url).pathname),require=createRequire(import.meta.url);
const{createCanvas}=require(path.join(here,'dom/node_modules/canvas'));
globalThis.localStorage={getItem:()=>null,setItem(){},removeItem(){}};globalThis.location={search:''};globalThis.window=globalThis;
const name=process.argv[2]||'test',hudPath=process.argv[3]?path.resolve(process.argv[3]):path.join(here,'../src/render/hud.js');
const{Hud}=await import(pathToFileURL(hudPath).href);
const W=960,H=300,cv=createCanvas(W,H),g=cv.getContext('2d'),hud=new Hud(W,H);
g.fillStyle='#0b1020';g.fillRect(0,0,W,H);
const grd=g.createLinearGradient(0,0,0,H);grd.addColorStop(0,'#101a3a');grd.addColorStop(1,'#060912');g.fillStyle=grd;g.fillRect(0,0,W,H);
hud.elec(g,'12',140,110,96,'center',0,.5,0);        // Kombo-Zahl
hud.elec(g,'HITS',140,205,30,'center',0,.5,0);
hud.elec(g,'KAPITEL 3  ·  WELLE 2/4',560,80,34,'center',0,.35,0);
hud.elec(g,'KOMBO ANZEIGE',560,160,54,'center',0,.8,0);
hud.elec(g,'DANACH  A+',560,235,28,'center',0,0,0);
fs.writeFileSync(path.join(here,'../.shots/elec_'+name+'.png'),cv.toBuffer('image/png'));console.log('ok',name);
