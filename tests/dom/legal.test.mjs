// AGB- und Datenschutz-Knöpfe auf der Startseite (läuft gegen dist/hitisop.html): Knöpfe da, Klick öffnet, Esc/Schließen/Klick daneben schließt, Umschalten AGB <-> Datenschutz,
// Knöpfe hängen am Titelmenü (blenden mit #start.min aus).
import {JSDOM} from 'jsdom';import {loadImage} from 'canvas';import fakeIDB from 'fake-indexeddb';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const html=fs.readFileSync(path.join(root,'dist/hitisop.html'),'utf8'),css=fs.readFileSync(path.join(root,'styles/main.css'),'utf8');
const errors=[];
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'http://localhost/',beforeParse(w){
 w.indexedDB=fakeIDB.indexedDB||fakeIDB;w.HTMLImageElement.prototype.decode=()=>Promise.resolve();w.URL.createObjectURL=()=>'blob:t';w.URL.revokeObjectURL=()=>{};
 w.createImageBitmap=async f=>{const img=await loadImage(Buffer.from(await f.arrayBuffer()));img.close=()=>{};return img};w.alert=m=>errors.push('ALERT '+m);w.confirm=()=>true;
 w.addEventListener('error',e=>errors.push('ERR '+e.message));w.HTMLCanvasElement.prototype.focus=()=>{};
 w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=()=>{};}});
const w=dom.window,d=w.document,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)process.exitCode=1};
await sleep(1000);
const agb=d.getElementById('lgAgb'),dsg=d.getElementById('lgDsg'),lg=d.getElementById('legal'),start=d.getElementById('start');
ok(agb&&dsg&&start.contains(agb)&&start.contains(dsg),'beide Knöpfe liegen im Titelmenü (#start)');
ok(agb.classList.contains('l')&&dsg.classList.contains('r'),'AGB links, Datenschutz rechts');
ok(/#start\.min \.lchip\{[^}]*opacity:0/.test(css)&&/\.lchip\.l\{[^}]*left:/.test(css)&&/\.lchip\.r\{[^}]*right:/.test(css),'CSS: unten links/rechts, blendet mit #start.min aus (wie #acct)');
ok(lg.classList.contains('hidden'),'Fenster zu');
agb.click();await sleep(30);
ok(!lg.classList.contains('hidden')&&/AGB/.test(lg.querySelector('h1').textContent)&&lg.querySelectorAll('.lg-h').length>=8,'Klick auf AGB öffnet die AGB');
ok(/H!TisOP/.test(lg.textContent)&&/Daniel Paul/.test(lg.textContent)&&/Imhoffst/.test(lg.textContent)&&/21423/.test(lg.textContent)&&/777danielpaul@gmail\.com/.test(lg.textContent)&&/29\.11\.2026/.test(lg.textContent),'Betreiber-Angaben stehen im Text');
ok(!lg.querySelector('.lg-todo')&&!lg.querySelector('.lg-note'),'keine offenen Platzhalter mehr');
d.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Escape',bubbles:true,cancelable:true}));await sleep(30);
ok(lg.classList.contains('hidden'),'Esc schließt');
dsg.click();await sleep(30);
ok(!lg.classList.contains('hidden')&&/DATEN/.test(lg.querySelector('h1').textContent)&&/Render/.test(lg.textContent)&&/Supabase/.test(lg.textContent),'Klick auf Datenschutz öffnet die Datenschutzerklärung (Hosting, Cloud)');
lg.querySelector('[data-k="doc"]').click();await sleep(30);
ok(/AGB/.test(lg.querySelector('h1').textContent),'Umschalter wechselt zur AGB');
lg.querySelector('[data-k="close"]').click();await sleep(30);
ok(lg.classList.contains('hidden'),'Schließen-Knopf schließt');
agb.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Enter',bubbles:true,cancelable:true}));await sleep(30);
ok(!lg.classList.contains('hidden'),'Enter auf dem Knopf öffnet (Tastatur)');
lg.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await sleep(30);
ok(lg.classList.contains('hidden'),'Klick neben das Fenster schließt');
ok(errors.length===0,'keine Fehler im Spiel'+(errors.length?': '+errors.join(' | '):''));
process.exit(process.exitCode||0);
