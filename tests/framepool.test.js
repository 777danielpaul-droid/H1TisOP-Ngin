// Frame-Pool in der Cloud (Editor, nur auf Wunsch): Bereinigung, Anfragen an Supabase (Pfad, Kopfzeilen, Body), Fehlertexte. node tests/framepool.test.js
import assert from'node:assert/strict';
const mem={};const fake={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}};
try{Object.defineProperty(globalThis,'localStorage',{value:fake,configurable:true,writable:true})}catch(e){globalThis.localStorage=fake}
globalThis.__SUPABASE__={url:'https://abcdefgh.supabase.co',key:'eyJtest'};
const calls=[];let reply=[];
globalThis.fetch=async(url,o)=>{calls.push({url,o});return{ok:true,status:200,text:async()=>JSON.stringify(reply)}};
const C=await import('../src/core/cloud.js');
let n=0;const ok=(name,fn)=>Promise.resolve(fn()).then(()=>{n++;console.log('  ✓ '+name)});
const img='data:image/webp;base64,AAAA',row={id:'0123456789abcdef',label:'Idle · 1',w:100,h:200,ox:-50,oy:-200,img};
await ok('cloudPoolClean: gültige Zeile bleibt, Unfug fällt weg',()=>{
 assert.deepEqual(C.cloudPoolClean(row),row);
 assert.equal(C.cloudPoolClean({...row,id:'XYZ'}),null);
 assert.equal(C.cloudPoolClean({...row,img:'http://evil/x.png'}),null);
 assert.equal(C.cloudPoolClean({...row,img:'data:image/svg+xml;base64,AAAA'}),null);
 assert.equal(C.cloudPoolClean({...row,w:0}),null);assert.equal(C.cloudPoolClean({...row,ox:99999}),null);
 assert.equal(C.cloudPoolClean({...row,img:'data:image/webp;base64,'+'A'.repeat(C.CL_POOL_IMG)}),null);
 assert.equal(C.cloudPoolClean(null),null);assert.equal(C.cloudPoolClean({...row,label:'x'.repeat(200)}).label.length,60)});
await ok('ohne Anmeldung: Fehler „nosession“, keine Anfrage',async()=>{calls.length=0;
 await assert.rejects(()=>C.cloudPoolList(),e=>e.code==='nosession');await assert.rejects(()=>C.cloudPoolPut([row]),e=>e.code==='nosession');assert.equal(calls.length,0)});
mem['hitisop.cloud.session']=JSON.stringify({access_token:'tok123',refresh_token:'r',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'u1',email:'a@b.de'}});
await ok('cloudPoolPut: Upsert mit on_conflict, Token, nur gültige Zeilen',async()=>{calls.length=0;reply=null;
 assert.equal(await C.cloudPoolPut([row,{...row,id:'bad'}]),1);const c=calls[0];
 assert.match(c.url,/\/rest\/v1\/framepool\?on_conflict=user_id,id$/);assert.equal(c.o.method,'POST');
 assert.equal(c.o.headers.Authorization,'Bearer tok123');assert.match(c.o.headers.Prefer,/merge-duplicates/);
 assert.deepEqual(JSON.parse(c.o.body),[row]);assert.equal(await C.cloudPoolPut([]),0)});
await ok('cloudPoolList: liest, säubert, verwirft kaputte Zeilen',async()=>{calls.length=0;reply=[row,{id:'x'},{...row,id:'fedcba9876543210'}];
 const l=await C.cloudPoolList();assert.equal(l.length,2);assert.match(calls[0].url,/\/rest\/v1\/framepool\?select=id,label,w,h,ox,oy,img&order=created_at\.asc&limit=500$/)});
await ok('cloudPoolDelete: nur gültige IDs, DELETE auf die eigene Zeile',async()=>{calls.length=0;reply=null;
 await C.cloudPoolDelete('0123456789abcdef');assert.equal(calls[0].o.method,'DELETE');assert.match(calls[0].url,/framepool\?id=eq\.0123456789abcdef$/);
 await assert.rejects(()=>C.cloudPoolDelete('x&user_id=neq.0'),e=>e.code==='bad_id')});
await ok('cloudPoolError: verständliche Texte',()=>{
 assert.match(C.cloudPoolError({code:'42P01'}),/supabase-setup/);assert.match(C.cloudPoolError({code:'nosession'}),/angemeldet/);
 assert.match(C.cloudPoolError({code:'network'}),/Verbindung/);assert.match(C.cloudPoolError({code:'42501'}),/500/)});
console.log('Frame-Pool-Tests bestanden ('+n+')');
