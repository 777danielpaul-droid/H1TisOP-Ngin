// Prüft die ECHTE SQL-Funktion submit_highscore (+ start_run, Spielzeit-Abgleich) in einer eingebauten Postgres-Datenbank (PGlite) gegen den JS-Zwilling verifyRun/verifyPace.
// Nicht Teil von "npm test" (braucht ein Zusatzpaket):  npm i --no-save @electric-sql/pglite && node tests/sql-highscores.test.mjs   (oder: npm run test:sql)
import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';
let PGlite;try{({PGlite}=await import('@electric-sql/pglite'))}catch(e){console.log('übersprungen: @electric-sql/pglite nicht installiert (npm i --no-save @electric-sql/pglite)');process.exit(0)}
import{verifyRun,verifyPace,minPlaySeconds}from'../src/core/score.js';
const db=new PGlite(),sql=fs.readFileSync(new URL('../supabase/migrations/20261128010000_highscores.sql',import.meta.url),'utf8');
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);
await db.exec(sql);await db.exec(sql);   // idempotent
const user=async()=>{const id=crypto.randomUUID();await db.query('insert into auth.users values($1)',[id]);await db.exec(`select set_config('app.uid','${id}',false)`);return id};
// Lauf-Marke holen und die Startzeit um sec Sekunden zurückdatieren (= so lange wurde „gespielt“)
const tok=async sec=>{const id=(await db.query('select public.start_run() as r')).rows[0].r;await db.query("update public.run_tokens set started_at = now() - make_interval(secs => $2) where id = $1",[id,sec]);return id};
const call=async(n,f,d,l,run)=>{try{return{ok:true,r:(await db.query('select public.submit_highscore($1,$2,$3,$4::jsonb,$5::uuid) as r',[n,f,d,JSON.stringify(l),run??null])).rows[0].r}}catch(e){return{ok:false,msg:e.message}}};
const rnd=n=>Math.floor(Math.random()*n);
// 1) SQL = JS bei zufälligen Protokollen (Spielzeit großzügig: 2 Stunden)
let valid=0,rejected=0;
for(let k=0;k<300;k++){const n=1+rnd(8),log=Array.from({length:n},(_,i)=>{const last=i===n-1,w=last?(Math.random()<.5?1:0):1,rd=Math.random()<.9?2+rnd(2):1+rnd(11),mut=Math.random()<.35,h=rnd(70*rd+(mut?60:0)),wr=w?2:1;
  return[Math.random()<.04?2:w,h,rnd(40),Math.min(h,rnd(28)),rnd(wr+2),rnd(100*wr+(mut?60:5)),rnd(99*wr+(mut?60:5)),rd,last&&Math.random()<.5?1:(Math.random()<.03?1:0)]}),diff=rnd(4),js=verifyRun(log,diff);
 await user();const sq=await call('Test','tiger',diff,log,await tok(7200));
 if(js.ok){valid++;assert.ok(sq.ok&&sq.r.score===js.score,'Abweichung bei '+JSON.stringify(log)+' '+sq.msg)}else{rejected++;assert.ok(!sq.ok,'SQL nahm an, JS lehnt ab ('+js.reason+'): '+JSON.stringify(log))}}
console.log('  ✓ SQL = JS bei '+valid+' gültigen und '+rejected+' ungültigen Protokollen');
// 2) Spielzeit-Abgleich: SQL = JS (verifyPace), Marke einmalig, nur für das eigene Konto, 7 Tage gültig, Starts begrenzt
const good=[[1,20,2,6,2,180,60,2,0]],need=minPlaySeconds(good);assert.ok(need>65&&need<66,'Mindestzeit des Beispiels ca. 65,7 s');
{await user();assert.match((await call('Ich','wolf',2,good,await tok(Math.floor(need)-2))).msg,/too short/,'zu kurze Spielzeit seit dem Start');
 const t=await tok(Math.ceil(need)+1);assert.equal((await call('Ich','wolf',2,good,t)).r.score,8610,'genug Spielzeit: angenommen');
 assert.match((await call('x','wolf',2,good,await tok(200))).msg,/too fast/,'Zeitsperre zwischen zwei Einsendungen');
 await db.exec("update public.highscores set submitted_at = now() - interval '1 hour'");assert.match((await call('Ich','wolf',2,good,t)).msg,/no run/,'Marke gilt nur einmal');
 assert.match((await call('Ich','wolf',2,good,null)).msg,/no run/,'ohne Marke');assert.match((await call('Ich','wolf',2,good,crypto.randomUUID())).msg,/no run/,'erfundene Marke')}
{const A=await user(),tA=await tok(500);await user();assert.match((await call('B','wolf',2,good,tA)).msg,/no run/,'Marke eines anderen Kontos');
 await db.exec(`select set_config('app.uid','${A}',false)`);await db.exec(`update public.run_tokens set started_at = now() - interval '8 days' where id='${tA}'`);assert.match((await call('A','wolf',2,good,tA)).msg,/no run/,'nach 7 Tagen abgelaufen');
 const t6=await tok(6*86400);assert.ok((await call('A','wolf',2,good,t6)).ok,'nach 6 Tagen noch gültig (offline gespielt, später nachgereicht)')}
{await user();const fast=[[1,120,0,12,2,198,198,2,0]];assert.ok(verifyRun(fast,2).ok&&minPlaySeconds(fast)===3);
 assert.match((await call('F','wolf',2,fast,await tok(5))).msg,/pace/,'120 Treffer in 5 s');assert.equal(verifyPace(fast,5).reason,'tempo');
 assert.ok((await call('F','wolf',2,fast,await tok(10))).ok,'120 Treffer in 10 s sind möglich');assert.equal(verifyPace(fast,10).ok,true)}
{for(const[sec,pcs]of[[need-.5,false],[need+.5,true]]){await user();const r=await call('G','wolf',2,good,await tok(sec));assert.equal(r.ok,pcs,'Grenze der Mindestzeit bei '+sec.toFixed(1)+' s (JS: '+verifyPace(good,sec).ok+')');assert.equal(verifyPace(good,sec).ok,pcs)}}
{await user();for(let i=0;i<40;i++)await db.query('select public.start_run()');await assert.rejects(()=>db.query('select public.start_run()'),/too many starts/,'41. Start innerhalb einer Stunde')}
console.log('  ✓ Spielzeit-Abgleich: zu kurz/zu viele Treffer je Sekunde abgelehnt, Marke einmalig, nur eigenes Konto, 7 Tage gültig, Starts begrenzt');
// 3) Rechte
for(const q of["insert into public.highscores(user_id,name,score,fighter) values(gen_random_uuid(),'X',1,'a')","update public.highscores set score=999999","delete from public.highscores","select user_id from public.highscores",
  'select * from public.run_tokens',"insert into public.run_tokens(user_id) values (gen_random_uuid())","update public.run_tokens set used=false","delete from public.run_tokens"])
 for(const role of['authenticated','anon']){await db.exec(`set role ${role}`);await assert.rejects(()=>db.query(q),/permission denied/,role+': '+q);await db.exec('reset role')}
await db.exec('set role anon');assert.ok((await db.query('select name,score from public.highscores limit 1')).rows.length>=0);
await assert.rejects(()=>db.query("select public.submit_highscore('a','b',0,'[[1]]'::jsonb,gen_random_uuid())"),/permission denied/);await assert.rejects(()=>db.query('select public.start_run()'),/permission denied/,'anon darf keine Lauf-Marke holen');await db.exec('reset role');
await user();await db.exec('set role authenticated');assert.match((await db.query('select public.start_run() as r')).rows[0].r,/^[0-9a-f-]{36}$/,'angemeldet: Lauf-Marke');await db.exec('reset role');
console.log('  ✓ Schreiben nur über die Funktion, Lesen ohne user_id, Lauf-Marken für Clients unsichtbar, anon darf nichts');
console.log('SQL-Highscore-Tests bestanden');process.exit(0);
