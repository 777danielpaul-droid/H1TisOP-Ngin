
// Prüft die Härtung der Cloud-Datenbank (supabase/migrations/*_hardening.sql) in einer eingebauten Postgres-Datenbank (PGlite): Rechte, Formprüfung des Spielstands, Zuwachs-Grenzen für Tickets/Rabattcodes.
// Nicht Teil von "npm test" (braucht ein Zusatzpaket):  npm i --no-save @electric-sql/pglite && node tests/sql-savegames.test.mjs   (oder: npm run test:sql)
import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';
let PGlite;try{({PGlite}=await import('@electric-sql/pglite'))}catch(e){console.log('übersprungen: @electric-sql/pglite nicht installiert (npm i --no-save @electric-sql/pglite)');process.exit(0)}
const dir=new URL('../supabase/migrations/',import.meta.url),files=fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort(),mig=f=>fs.readFileSync(new URL(f,dir),'utf8');
const HARD=files.find(f=>/hardening/.test(f));assert.ok(HARD,'Härtungs-Migration fehlt');
// Nachbau von Supabase: Rollen, auth.uid(), und die Standardrechte, die Supabase neuen Tabellen/Funktionen gibt (genau das soll die Härtung wieder einschränken)
const boot=async()=>{const d=new PGlite();
 await d.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
  grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`);return d};
const db=await boot();
for(const f of files)await db.exec(mig(f));for(const f of files)await db.exec(mig(f));   // idempotent: zweimal einspielen
const user=async()=>{const id=crypto.randomUUID();await db.query('insert into auth.users values($1)',[id]);return id};
const as=async(id,role,fn)=>{await db.exec(`select set_config('app.uid','${id}',false)`);await db.exec(`set role ${role}`);try{return await fn()}finally{await db.exec('reset role')}};
const save=d=>db.query('insert into public.savegames(user_id,data) values (auth.uid(),$1::jsonb) on conflict (user_id) do update set data = excluded.data',[typeof d==='string'?d:JSON.stringify(d)]);
const ok=(id,d)=>as(id,'authenticated',()=>save(d)),no=(id,d,re,msg)=>assert.rejects(()=>as(id,'authenticated',()=>save(d)),re,msg);
const unlock=id=>db.exec(`update public.savegame_guard set last_write = null where user_id='${id}'`);   // Mindestabstand überspringen (der Test läuft schneller als 1 s)
const guard=async id=>(await db.query('select * from public.savegame_guard where user_id=$1',[id])).rows[0];
const good={v:1,unlocks:['anubis','leon'],clears:3,loot:{packs:2,coins:340,cards:{tiger:2,drink:1},skins:{tiger:[1,2]},stages:[1],items:{drink:1},specials:1,tickets:2,codes:[{code:'KAWAII20-AB12',percent:20,at:1000000000}],chatDay:'2026-11-29',abilities:{dash:true}},skins:{skins:{tiger:1},s1:0,s2:2}};
const mut=f=>{const d=JSON.parse(JSON.stringify(good));f(d);return d};

// 1) Ein echter Spielstand wird angenommen, auch mit neuen Feldern späterer Spielversionen
{const u=await user();await ok(u,good);await unlock(u);await ok(u,mut(d=>{d.loot.neuesFeld=7;d.neuerBereich={a:[1,2,{b:true}],c:'text'}}));
 const r=await as(u,'authenticated',()=>db.query('select data from public.savegames'));assert.equal(r.rows.length,1);assert.equal(r.rows[0].data.loot.neuesFeld,7)}
console.log('  ✓ gültiger Spielstand + unbekannte neue Felder werden angenommen');
// 2) Unmögliches wird abgelehnt
{const cases={'negative Coins':d=>d.loot.coins=-5,'Coins viel zu hoch':d=>d.loot.coins=1e12,'Dezimalzahl':d=>d.loot.coins=1.5,'Text statt Zahl':d=>d.loot.coins='99','Tickets > 500':d=>d.loot.tickets=501,
 'Code ohne Format':d=>d.loot.codes=[{code:'FREI-100',percent:100}],'Prozent passt nicht zum Code':d=>d.loot.codes=[{code:'KAWAII20-AB12',percent:50}],'Prozent 0':d=>d.loot.codes=[{code:'KAWAII0-AB12',percent:0}],'51 Codes':d=>d.loot.codes=Array(51).fill({code:'KAWAII5-AAAA',percent:5}),
 '33 Freischaltungen':d=>d.unlocks=Array.from({length:33},(_,i)=>'u'+i),'Freischaltung mit Leerzeichen':d=>d.unlocks=['a b'],'chatDay kaputt':d=>d.loot.chatDay='morgen','zu viele Karten':d=>d.loot.cards.tiger=100000,
 'Karten-Schlüssel mit Leerzeichen':d=>d.loot.cards['a b']=1,'null':d=>d.loot.extra=null,'zu tief':d=>d.loot.x={a:{b:{c:{d:{e:{f:{g:1}}}}}}},'zu langer Text':d=>d.loot.note='x'.repeat(65),'Fähigkeit keine Ja/Nein-Angabe':d=>d.loot.abilities.dash=1,
 'Farbwahl ungültig':d=>d.skins.s1=999,'Unlock keine Liste':d=>d.unlocks='alle','clears zu hoch':d=>d.clears=1e6,'loot keine Hülle':d=>d.loot=[1]};
 const before=(await db.query('select count(*)::int as n from public.savegames')).rows[0].n;
 for(const[n,f]of Object.entries(cases)){const u=await user();await no(u,mut(f),/invalid_save|check|violates/,n)}
 const u=await user();await no(u,'[1,2]',/invalid_save: root/,'Wurzel muss ein Objekt sein');
 await no(u,'{"loot":{"__proto__":{"x":1}}}',/invalid_save/,'__proto__ in loot');await no(u,'{"__proto__":1}',/invalid_save/,'__proto__ oben');
 await no(u,JSON.stringify({loot:{blob:'x'.repeat(40000)}}),/invalid_save|check|violates/,'Größenlimit');
 assert.equal((await db.query('select count(*)::int as n from public.savegames')).rows[0].n,before,'abgelehnte Spielstände wurden nicht gespeichert')}
console.log('  ✓ Unmögliches wird abgelehnt (Typen, Grenzen, Codes, Größe, __proto__, Tiefe)');
// 3) Zuwachs-Grenzen für Tickets und Rabattcodes (24-Stunden-Fenster; die Buchführung liegt außerhalb der Reichweite des Spielers)
{const T=n=>mut(d=>{d.loot.tickets=n;d.loot.codes=[]}),C=n=>mut(d=>{d.loot.tickets=0;d.loot.codes=Array.from({length:n},(_,i)=>({code:'KAWAII5-A'+String(i).padStart(3,'0'),percent:5,at:1}))});
 const u=await user();await ok(u,T(0));await unlock(u);await ok(u,T(15));await unlock(u);await no(u,T(16),/invalid_save: tickets/,'16. neues Ticket am selben Tag');await unlock(u);
 await ok(u,T(5));await unlock(u);await no(u,T(10),/invalid_save: tickets/,'ausgeben und wieder auffüllen zählt im selben Fenster mit (15 + 5 > 15)');await unlock(u);
 await db.exec(`update public.savegame_guard set win_start = now() - interval '25 hours' where user_id='${u}'`);await ok(u,T(10));assert.equal((await guard(u)).tickets_gain,5,'neues Fenster: nur der neue Zuwachs zählt');
 await db.exec(`delete from public.savegames where user_id='${u}'`);await unlock(u);await ok(u,T(10));assert.equal((await guard(u)).tickets_gain,5,'Zeile löschen und neu anlegen setzt die Buchführung nicht zurück (Ausgangsstand bleibt 10)');
 await db.exec(`delete from public.savegames where user_id='${u}'`);await unlock(u);await no(u,T(30),/invalid_save: tickets/,'nach Löschen: 20 neue Tickets sind trotzdem zu viel');
 const c=await user();await ok(c,C(0));await unlock(c);await ok(c,C(6));await unlock(c);await no(c,C(7),/invalid_save: codes/,'7. Rabattcode am selben Tag');
 const f=await user();await ok(f,T(0));await no(f,T(0),/too fast/,'zwei Speichervorgänge innerhalb einer Sekunde');await unlock(f);await ok(f,T(0));
 const w=await user();await ok(w,T(0));await unlock(w);await ok(w,T(3));assert.equal((await guard(w)).tickets_gain,3,'Upsert zählt den Zuwachs genau einmal (nicht je Trigger-Zweig)')}
console.log('  ✓ Tickets/Rabattcodes: Zuwachs je 24 h begrenzt, Löschen/Neuanlegen und Upsert umgehen die Grenze nicht, Mindestabstand');
// 4) Rechte: kein Zugriff auf fremde Zeilen, Buchführung und Hilfsfunktionen; kein DELETE/TRUNCATE
{const A=await user(),B=await user();await ok(A,good);
 for(const q of['delete from public.savegames','truncate public.savegames','select * from public.savegame_guard','update public.savegame_guard set tickets=0',"insert into public.savegame_guard(user_id) values (gen_random_uuid())",
   "select public.savegames_guard()","select public.sg_int('1'::jsonb,9,'x')","select public.savegame_check('{}'::jsonb)","select public.savegames_touch()"])
  await assert.rejects(()=>as(A,'authenticated',()=>db.query(q)),/permission denied|trigger functions can only/,'authenticated: '+q);
 for(const q of['select * from public.savegames','insert into public.savegames(user_id,data) values (gen_random_uuid(),\'{}\')','select * from public.savegame_guard'])
  await assert.rejects(()=>as(A,'anon',()=>db.query(q)),/permission denied/,'anon: '+q);
 assert.equal((await as(B,'authenticated',()=>db.query('select * from public.savegames'))).rows.length,0,'B sieht den Spielstand von A nicht');
 assert.equal((await as(B,'authenticated',()=>db.query(`update public.savegames set data='{}' where user_id='${A}' returning 1`))).rows.length,0,'B kann den Spielstand von A nicht ändern');
 await assert.rejects(()=>as(B,'authenticated',()=>db.query(`insert into public.savegames(user_id,data) values ('${A}','{}')`)),/row-level security|duplicate key/,'B kann nicht für A schreiben');
 await ok(B,good);await assert.rejects(()=>as(B,'authenticated',()=>db.query(`update public.savegames set user_id='${A}' where user_id='${B}'`)),/./,'Zeile kann nicht auf eine fremde ID umgeschrieben werden')}
console.log('  ✓ Rechte: nur eigene Zeile, keine Buchführung/Hilfsfunktionen, kein DELETE/TRUNCATE, anon ohne Zugriff');
// 5) Bestehende Spielstände werden als Ausgangsstand übernommen (kein falscher „Zuwachs“ beim ersten Speichern nach dem Einspielen)
{const d2=new PGlite();await d2.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;`);
 for(const f of files.filter(f=>f<HARD))await d2.exec(mig(f));const id=crypto.randomUUID();await d2.query('insert into auth.users values($1)',[id]);
 const old=mut(d=>{d.loot.tickets=9;d.loot.codes=Array.from({length:7},(_,i)=>({code:'KAWAII10-B'+i,percent:10,at:1}))});await d2.query('insert into public.savegames(user_id,data) values ($1,$2::jsonb)',[id,JSON.stringify(old)]);
 await d2.exec(mig(HARD));const g=(await d2.query('select tickets,codes from public.savegame_guard')).rows[0];assert.deepEqual(g,{tickets:9,codes:7});
 await d2.query('update public.savegames set data = $2::jsonb where user_id=$1',[id,JSON.stringify(old)]);assert.equal((await d2.query('select tickets_gain,codes_gain from public.savegame_guard')).rows[0].tickets_gain,0,'gleicher Stand zählt nicht als Zuwachs')}
console.log('  ✓ Migration übernimmt bestehende Spielstände als Ausgangsstand');
console.log('SQL-Spielstand-Tests bestanden');process.exit(0);
