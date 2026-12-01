// Online-Server: Sicherheit (ungültige/manipulierte Nachrichten, Raten-/Adressgrenzen, Raum-Code-Durchprobieren, Administrator-Zugang). node tests/online-security.test.js
import assert from'node:assert/strict';import http from'node:http';import WebSocket from'ws';
import{startServer,cleanRelay,LIMITS}from'../server/server.js';
const ok=n=>console.log('  ✓',n);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(f,ms=3000,what='')=>{const t=Date.now();while(!f()){if(Date.now()-t>ms)throw new Error('Zeitüberschreitung: '+what);await sleep(4)}};
const open=(port,headers={})=>new Promise((res,rej)=>{const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers});ws.msgs=[];ws.closed=null;ws.on('message',d=>{try{ws.msgs.push(JSON.parse(d.toString()))}catch(e){}});ws.on('open',()=>res(ws));ws.on('error',rej);ws.on('close',(c,r)=>{ws.closed={code:c,reason:r.toString()}})});
const J=(ws,o)=>ws.send(JSON.stringify(o)),has=(ws,t)=>ws.msgs.some(m=>m.t===t);
const pairUp=async port=>{const a=await open(port),b=await open(port);await wait(()=>has(a,'hello')&&has(b,'hello'));J(a,{t:'host'});await wait(()=>has(a,'hosted'));J(b,{t:'join',code:a.msgs.find(m=>m.t==='hosted').code});await wait(()=>has(a,'paired')&&has(b,'paired'));return[a,b]};
const get=(port,path,headers={})=>new Promise((res,rej)=>{http.get({host:'127.0.0.1',port,path,headers},r=>{let b='';r.on('data',d=>b+=d);r.on('end',()=>res({status:r.statusCode,body:b}))}).on('error',rej)});
const peers=m=>m.filter(x=>x.t==='x').map(x=>x.d);

// 1) cleanRelay: bekannte Nachrichten werden bereinigt, alles andere verworfen
{const g={i:{t:'i',e:1,f:12,a:[5,2047,0]},h:{t:'h',e:1,f:30,h:4294967295},p:{t:'p',ts:1.7e12},q:{t:'q',ts:5},rdy:{t:'rdy',e:2},rm:{t:'rm',e:2},pick:{t:'pick',id:'tiger',skin:2,ready:true},
  go:{t:'go',cfg:{ids:['tiger','wolf'],skins:[0,1],stage:2,e:1,stam:true,tune:{a:1,b:[1,2]}}}};
 for(const[k,d]of Object.entries(g))assert.deepEqual(cleanRelay(d),d,'gültig: '+k);
 assert.deepEqual(cleanRelay({...g.i,evil:'<script>',__proto__:{x:1}}),g.i,'unbekannte Felder werden entfernt');
 const bad={'Typ unbekannt':{t:'chat',txt:'hi'},'kein Typ':{e:1},'Liste':[1],'null':null,'Text':'x','i: Wert zu groß':{t:'i',e:1,f:1,a:[2048]},'i: negativ':{t:'i',e:1,f:1,a:[-1]},'i: Dezimalzahl':{t:'i',e:1,f:1,a:[1.5]},'i: 65 Werte':{t:'i',e:1,f:1,a:Array(65).fill(5)},'i: leer':{t:'i',e:1,f:1,a:[]},'i: Epoche Text':{t:'i',e:'1',f:1,a:[5]},'i: Frame negativ':{t:'i',e:1,f:-1,a:[5]},
  'h: nicht ganzzahlig':{t:'h',e:1,f:1,h:1.5},'h: zu groß':{t:'h',e:1,f:1,h:2**32},'p: Text':{t:'p',ts:'1'},'p: unendlich':{t:'p',ts:Infinity},'pick: Id mit Leerzeichen':{t:'pick',id:'a b',skin:0,ready:true},'pick: ready fehlt':{t:'pick',id:'tiger',skin:0},'pick: Skin 100':{t:'pick',id:'tiger',skin:100,ready:false},
  'go: ohne cfg':{t:'go'},'go: eine Figur':{t:'go',cfg:{ids:['tiger'],skins:[0,1],stage:1,e:1}},'go: Stage Text':{t:'go',cfg:{ids:['a','b'],skins:[0,1],stage:'x',e:1}},'go: tune zu tief':{t:'go',cfg:{ids:['a','b'],skins:[0,1],stage:1,e:1,tune:{a:{b:{c:{d:1}}}}}},'go: langer Text':{t:'go',cfg:{ids:['a','b'],skins:[0,1],stage:1,e:1,tune:'x'.repeat(65)}},'rdy: ohne Epoche':{t:'rdy'}};
 for(const[n,d]of Object.entries(bad))assert.equal(cleanRelay(d),null,n)}
ok('Nachrichten-Prüfung: gültige werden bereinigt weitergegeben, '+27+' Arten von Müll verworfen');

// 2) Über echte Verbindungen: nur Gültiges kommt beim Gegner an; zu viel Müll trennt die Verbindung
{const S=await startServer({port:0,quiet:true,distDir:'/nonexistent'});const[a,b]=await pairUp(S.port);
 const valid=[{t:'i',e:1,f:7,a:[5,5,6]},{t:'h',e:1,f:30,h:123456},{t:'p',ts:1},{t:'q',ts:2},{t:'pick',id:'tiger',skin:1,ready:false},{t:'rdy',e:1},{t:'rm',e:1},{t:'go',cfg:{ids:['tiger','wolf'],skins:[0,1],stage:0,e:1,stam:false,tune:null}}];
 for(const d of valid)J(a,{t:'x',d});await wait(()=>peers(b.msgs).length===valid.length,3000,'gültige Nachrichten');assert.deepEqual(peers(b.msgs),valid,'unverändert und in Reihenfolge');
 J(a,{t:'x',d:{t:'i',e:1,f:8,a:[5],evil:{x:1}}});await wait(()=>peers(b.msgs).length===valid.length+1);assert.deepEqual(peers(b.msgs).pop(),{t:'i',e:1,f:8,a:[5]},'fremde Felder werden entfernt');
 const n0=peers(b.msgs).length;J(a,{t:'x',d:{t:'i',e:1,f:9,a:[99999]}});J(a,{t:'x',d:{t:'chat',txt:'hallo'}});J(a,{t:'unbekannt'});a.send('kein json');a.send(JSON.stringify([1,2]));await sleep(120);assert.equal(peers(b.msgs).length,n0,'ungültige Nachrichten kommen nicht an');assert.ok(!a.closed,'wenige Fehler: Verbindung bleibt');
 for(let k=0;k<LIMITS.strikesMax+2;k++)J(a,{t:'x',d:{t:'i',e:1,f:1,a:[-5]}});await wait(()=>a.closed,2000,'Trennung');assert.equal(a.closed.code,1008);assert.match(a.closed.reason,/ungültig/);await wait(()=>has(b,'left'),2000,'Gegner erfährt es');
 const snap=S.security.snapshot();assert.ok(snap.rejected>=LIMITS.strikesMax&&snap.strikes>=LIMITS.strikesMax&&snap.recent.some(e=>e.kind==='strikes_close'),'Ereignisse protokolliert');assert.ok(!JSON.stringify(snap).includes('127.0.0.1'),'Adressen nur als Hash');
 b.close();await S.close()}
ok('Relay: Gültiges unverändert, Müll/fremde Felder/unbekannte Arten verworfen, Dauer-Müll → Verbindung getrennt, Ereignis ohne Klartext-Adresse');

// 3) Übergroße Nachricht, Raum-Befehle im Sekundentakt
{const S=await startServer({port:0,quiet:true,distDir:'/nonexistent'});const a=await open(S.port);await wait(()=>has(a,'hello'));a.send(JSON.stringify({t:'x',d:{t:'pick',id:'a',skin:0,ready:false,pad:'x'.repeat(LIMITS.maxPayload)}}));await wait(()=>a.closed,2000,'zu groß');assert.equal(a.closed.code,1009,'über der Größengrenze: getrennt');
 const c=await open(S.port);await wait(()=>has(c,'hello'));for(let k=0;k<LIMITS.ctlMax+3;k++)J(c,{t:'cancel'});await wait(()=>c.msgs.some(m=>m.t==='err'&&m.code==='slow'),2000,'slow');assert.ok(!c.closed,'Befehls-Flut wird gebremst, nicht sofort getrennt');c.close();await S.close()}
ok('Übergroße Nachricht → getrennt; Raum-Befehle werden gebremst');

// 4) Raum-Codes durchprobieren: Adresse wird gesperrt, auch mit neuer Verbindung
{const S=await startServer({port:0,quiet:true,distDir:'/nonexistent',limits:{ipFailMax:5,ipBlockMs:60000}});let last;
 for(let c=0;c<2;c++){const w=await open(S.port);await wait(()=>has(w,'hello'));for(let k=0;k<3;k++)J(w,{t:'join',code:'ZZZ'+'ABCDEFGH'[k+c]});await sleep(40);last=w}   // 6 Fehlversuche > ipFailMax (5)
 await wait(()=>S.security.ipBlock.size===1,2000,'Sperre');const w2=await open(S.port).catch(()=>null);assert.ok(w2);await wait(()=>w2.closed,2000);assert.equal(w2.closed.code,1008);assert.match(w2.closed.reason,/gesperrt/,'neue Verbindung von der gesperrten Adresse wird abgewiesen');
 assert.ok(S.security.snapshot().blocked>=1);await S.close()}
ok('Durchprobieren von Raum-Codes: Adresse wird gesperrt');

// 5) Verbindungen je Adresse; Proxy-Adresse nur vom Server-Proxy (letzter Eintrag), nicht vom Spieler
{const S=await startServer({port:0,quiet:true,distDir:'/nonexistent',limits:{maxPerIp:3}});const ws=[];for(let k=0;k<3;k++){const w=await open(S.port);await wait(()=>has(w,'hello'));ws.push(w)}
 const w4=await open(S.port);await wait(()=>w4.closed);assert.equal(w4.closed.code,1013,'4. Verbindung von derselben Adresse');ws[0].close();await wait(()=>S.security.ipConns.get('127.0.0.1')===2,2000,'Zähler sinkt');const w5=await open(S.port);await wait(()=>has(w5,'hello'));assert.ok(!w5.closed,'nach dem Schließen wieder Platz');for(const w of[...ws,w5])w.close();await S.close()}
{const S=await startServer({port:0,quiet:true,distDir:'/nonexistent',limits:{maxPerIp:2},trustProxy:true}),via=ip=>open(S.port,{'x-forwarded-for':ip});
 const a1=await via('7.7.7.7, 9.9.9.1'),a2=await via('8.8.8.8, 9.9.9.1');await wait(()=>has(a1,'hello')&&has(a2,'hello'));const a3=await via('1.2.3.4, 9.9.9.1');await wait(()=>a3.closed);assert.equal(a3.closed.code,1013,'gefälschte erste Adresse hilft nicht: zählt wird die letzte');
 const b1=await via('7.7.7.7, 9.9.9.2');await wait(()=>has(b1,'hello'));assert.ok(!b1.closed,'andere echte Adresse ist unabhängig');for(const w of[a1,a2,b1])w.close();await S.close()}
ok('Verbindungen je Adresse begrenzt; hinter dem Proxy zählt die letzte (nicht fälschbare) Adresse');

// 6) Administrator-Übersicht: nur mit Token, kein Token gesetzt = es gibt die Seite nicht, Dauer-Falschversuche werden gesperrt
{const S0=await startServer({port:0,quiet:true,distDir:'/nonexistent',adminToken:''});assert.equal((await get(S0.port,'/admin/stats')).status,404,'ohne ADMIN_TOKEN: nicht vorhanden');await S0.close();
 const S=await startServer({port:0,quiet:true,distDir:'/nonexistent',adminToken:'geheim-test-token',limits:{ipFailMax:3,ipBlockMs:60000}});
 assert.equal((await get(S.port,'/admin/stats')).status,401,'ohne Token');assert.equal((await get(S.port,'/admin/stats',{authorization:'Bearer falsch'})).status,401,'falsches Token');
 const a=await open(S.port);await wait(()=>has(a,'hello'));const r=await get(S.port,'/admin/stats',{authorization:'Bearer geheim-test-token'});assert.equal(r.status,200);const j=JSON.parse(r.body);assert.equal(j.sockets,1);assert.ok(j.recent.some(e=>e.kind==='admin_denied'),'Fehlversuche stehen im Protokoll');assert.ok(!r.body.includes('geheim-test-token')&&!r.body.includes('127.0.0.1'));
 for(let k=0;k<3;k++)await get(S.port,'/admin/stats',{authorization:'Bearer x'+k});assert.equal((await get(S.port,'/admin/stats',{authorization:'Bearer geheim-test-token'})).status,429,'nach vielen Fehlversuchen gesperrt (auch mit richtigem Token)');a.close();await S.close()}
ok('Admin-Übersicht: nur mit Token (zeitkonstanter Vergleich), Fehlversuche protokolliert und gesperrt, keine Klartext-Adressen');
console.log('Online-Sicherheits-Tests bestanden');process.exit(0);
