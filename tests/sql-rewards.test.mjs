// Reward Engine (supabase/migrations/*_rewards.sql) in einer eingebauten Postgres-Datenbank (PGlite): Idempotenz, Server-Zufall, Tageslimits, Hauptgewinn-Freigabe, Administrator-Rechte, Risiko/Zurückhalten, Rechte, Absturz mitten in der Transaktion.
// Nicht Teil von "npm test" (braucht ein Zusatzpaket):  npm run test:sql   (oder: npm i --no-save @electric-sql/pglite && node tests/sql-rewards.test.mjs)
import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';
let PGlite;try{({PGlite}=await import('@electric-sql/pglite'))}catch(e){console.log('übersprungen: @electric-sql/pglite nicht installiert (npm i --no-save @electric-sql/pglite)');process.exit(0)}
const mem=new Map();globalThis.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>{mem.set(k,String(v))},removeItem:k=>{mem.delete(k)}};
const{DAILY,SLOT_SYMBOLS,SLOT_WEIGHTS,SLOT_JACKPOT_PERCENT,SLOT_TRIPLE_PERCENT,SLOT_BONUS}=await import('../src/core/loot.js');
const dir=new URL('../supabase/migrations/',import.meta.url),files=fs.readdirSync(dir).filter(f=>f.endsWith('.sql')).sort(),mig=f=>fs.readFileSync(new URL(f,dir),'utf8');
const db=new PGlite();
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
 alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`);
for(const f of files)await db.exec(mig(f));for(const f of files)await db.exec(mig(f));   // idempotent: zweimal einspielen
const user=async()=>{const id=crypto.randomUUID();await db.query('insert into auth.users values($1)',[id]);return id};
const as=async(id,role,fn)=>{await db.exec(`select set_config('app.uid','${id||''}',false)`);await db.exec(`set role ${role}`);try{return await fn()}finally{await db.exec('reset role')}};
const call=(id,fn,...a)=>as(id,'authenticated',async()=>(await db.query(`select public.${fn}(${a.map((_,i)=>'$'+(i+1)).join(',')}) as r`,a)).rows[0].r);
const tx=()=>crypto.randomUUID();
const cfg=(k,v)=>db.query('update public.reward_config set value=$2::jsonb where key=$1',[k,JSON.stringify(v)]);
const wallet=async id=>(await db.query('select * from public.reward_wallet where user_id=$1',[id])).rows[0];
const events=async(id,kind)=>(await db.query('select * from public.security_events where user_id=$1 and kind=$2',[id,kind])).rows;
const rate=n=>cfg('rate_per_min',n);await rate(100000);
const give=(id,t)=>db.query('insert into public.reward_wallet(user_id,tickets) values($1,$2) on conflict(user_id) do update set tickets=$2',[id,t]);

// 1) Idempotenz: dieselbe Transaktions-ID = dasselbe Ergebnis, keine doppelte Wirkung; eine ID für eine andere Aktion = Manipulationsversuch
{await cfg('daily',{...DAILY,chance:1});const u=await user(),t=tx();const a=await call(u,'daily_roll',t);assert.equal(a.ok,true);assert.equal(a.hit,true);
 const b=await call(u,'daily_roll',t);assert.equal(b.replayed,true);assert.equal(b.hit,true);assert.equal((await wallet(u)).specials.length,1,'Wiederholung bringt kein zweites Pack');
 const c=await call(u,'daily_roll',tx());assert.deepEqual([c.ok,c.reason],[false,'already'],'zweiter Tageswurf am selben Tag');assert.equal((await wallet(u)).specials.length,1);
 const d=await call(u,'buy_ticket',t);assert.deepEqual([d.ok,d.reason],[false,'tx_reuse'],'ID einer anderen Aktion');assert.equal((await events(u,'tx_reuse'))[0].severity,4);
 assert.equal((await call(u,'daily_roll',null)).reason,'no_tx');await assert.rejects(()=>call(null,'daily_roll',tx()),/not authenticated/);await cfg('daily',DAILY)}
console.log('  ✓ Idempotenz: gleiche ID = gleiches Ergebnis ohne Doppelwirkung, ID-Missbrauch erkannt und protokolliert');

// 2) Zufall kommt vom Server und ist gleichverteilt / gewichtet
{const r=await db.query('select v, count(*)::int n from (select public.rnd_int(10) v from generate_series(1,20000)) q group by v order by v');assert.equal(r.rows.length,10);for(const x of r.rows)assert.ok(Math.abs(x.n-2000)<260,'rnd_int Verteilung '+x.v+': '+x.n);
 const w=await db.query('select public.rnd_pick(\'{8,24,24,22,22}\') v, count(*)::int n from generate_series(1,20000) group by 1 order by 1');const exp=[.08,.24,.24,.22,.22];for(const x of w.rows)assert.ok(Math.abs(x.n/20000-exp[x.v-1])<.02,'rnd_pick '+x.v+': '+x.n/20000);
 await assert.rejects(()=>db.query('select public.rnd_int(0)'),/ungültig/)}
console.log('  ✓ Server-Zufall: gleichverteilt (20000 Ziehungen) und nach Gewichten');

// 3) Tageswurf-Trefferquote entspricht der Konfiguration (viele Spieler)
{let hits=0;for(let i=0;i<300;i++){const u=await user();if((await call(u,'daily_roll',tx())).hit)hits++}assert.ok(hits>110&&hits<190,'Treffer bei 50 % Chance: '+hits+'/300')}
console.log('  ✓ Tageswurf: Trefferquote passt zu daily.chance');

// 4) Spezialpack öffnen, Tagesgrenze für Tickets, Käufe, Boss-Tickets
{const u=await user();await give(u,0);await db.query("update public.reward_wallet set specials=$2::jsonb where user_id=$1",[u,JSON.stringify([[{type:'ticket',n:1},{type:'coins',n:90},{type:'ticket',n:1}],[{type:'ticket',n:1},{type:'ticket',n:1},{type:'ticket',n:1}]])]);
 const a=await call(u,'open_special',tx());assert.deepEqual([a.ok,a.tickets,a.coins,a.tickets_total],[true,2,90,2]);assert.equal((await wallet(u)).specials.length,1,'genau ein Pack verbraucht');
 await cfg('tickets_per_day',3);const b=await call(u,'open_special',tx());assert.deepEqual([b.ok,b.reason],[false,'daily_cap'],'2 + 3 Tickets > 3 am Tag');assert.equal((await wallet(u)).specials.length,1,'Pack bleibt ungeöffnet');assert.equal((await wallet(u)).tickets,2);
 await cfg('tickets_per_day',5);const c=await call(u,'open_special',tx());assert.deepEqual([c.ok,c.tickets,c.tickets_total],[true,3,5],'2 + 3 = 5 ist genau die Tagesgrenze: erlaubt');assert.equal((await wallet(u)).specials.length,0)}
{const u=await user();assert.equal((await call(u,'open_special',tx())).reason,'none');assert.equal((await events(u,'open_special_none')).length,1)}
{const u=await user();await cfg('tickets_per_day',5);await cfg('buy_ticket_per_day',2);const r=[];for(let i=0;i<3;i++)r.push(await call(u,'buy_ticket',tx()));assert.deepEqual(r.map(x=>x.ok),[true,true,false]);assert.equal(r[2].reason,'daily_cap');assert.equal((await wallet(u)).tickets,2,'nur 2 Käufe pro Tag');
 await cfg('buy_ticket_per_day',10);const r2=[];for(let i=0;i<4;i++)r2.push((await call(u,'buy_ticket',tx())).ok);assert.deepEqual(r2,[true,true,true,false],'insgesamt höchstens 5 Tickets am Tag');assert.equal((await wallet(u)).tickets,5);await cfg('buy_ticket_per_day',2)}
{const u=await user();await cfg('boss_ticket_chance',1);const a=await call(u,'boss_ticket',tx(),'leon');assert.deepEqual([a.ok,a.hit,a.tickets],[true,true,1]);const b=await call(u,'boss_ticket',tx(),'leon');assert.deepEqual([b.ok,b.reason],[false,'daily_cap'],'derselbe Boss nur einmal am Tag');
 assert.equal((await call(u,'boss_ticket',tx(),'anubis')).hit,true);assert.equal((await call(u,'boss_ticket',tx(),'bad id!')).reason,'bad_input');assert.equal((await call(u,'boss_ticket',tx(),null)).reason,'bad_input');
 await cfg('boss_ticket_chance',0);const v=await user();assert.equal((await call(v,'boss_ticket',tx(),'leon')).hit,false);await cfg('boss_ticket_chance',0.5)}
console.log('  ✓ Spezialpack/Kauf/Boss: Tagesgrenze für alle Tickets, Käufe begrenzt, Boss je Tag einmal, ungültige Eingaben abgelehnt');

// 5) Slotmaschine: Ticket vom Server-Guthaben, Walzen/Preis/Code serverseitig, Häufigkeiten wie in loot.js
{const u=await user();assert.equal((await call(u,'spin_slots',tx())).reason,'no_ticket');assert.equal((await events(u,'spin_no_ticket')).length,1);
 await give(u,3);const t=tx(),s=await call(u,'spin_slots',t);assert.equal(s.ok,true);assert.equal(s.tickets,2);assert.equal(s.reels.length,3);assert.ok(s.reels.every(x=>SLOT_SYMBOLS.includes(x)));
 const again=await call(u,'spin_slots',t);assert.equal(again.replayed,true);assert.deepEqual(again.reels,s.reels);assert.equal((await wallet(u)).tickets,2,'Wiederholung zieht kein zweites Ticket ab');
 if(s.prize.code){assert.match(s.prize.code,/^KAWAII[0-9]{1,2}-[A-Z0-9]{6}$/);assert.equal((await db.query('select user_id,percent,status from public.discount_codes where code=$1',[s.prize.code])).rows[0].status,'issued')}}
{const us=[await user(),await user(),await user()];for(const u of us)await give(u,1000);const N=3000,counts={},codes=new Set();for(let i=0;i<N;i++){const r=await call(us[i%3],'spin_slots',tx());assert.equal(r.ok,true,'Spin '+i+': '+JSON.stringify(r));counts[r.kind]=(counts[r.kind]||0)+1;if(r.prize.code){assert.ok(!codes.has(r.prize.code),'Codes sind eindeutig');codes.add(r.prize.code)}if(r.kind==='jackpot')assert.equal(r.prize.percent,SLOT_JACKPOT_PERCENT)}
 for(const u of us)assert.equal((await wallet(u)).tickets,0,'jeder Spin hat genau ein Ticket gekostet');
 // erwartete Häufigkeiten aus den Gewichten (gleiche Regeln wie spinSlots in loot.js)
 const exp={jackpot:0,triple:0,near:0,pair:0,miss:0};for(const a of SLOT_SYMBOLS)for(const b of SLOT_SYMBOLS)for(const c of SLOT_SYMBOLS){const p=SLOT_WEIGHTS[SLOT_SYMBOLS.indexOf(a)]*SLOT_WEIGHTS[SLOT_SYMBOLS.indexOf(b)]*SLOT_WEIGHTS[SLOT_SYMBOLS.indexOf(c)],r=[a,b,c],tri=a===b&&b===c,cnt={};for(const x of r)cnt[x]=(cnt[x]||0)+1;
  const k=tri&&a==='tiger'?'jackpot':tri?'triple':r.filter(x=>x==='tiger').length===2||r.filter(x=>x==='rabe').length===2?'near':Math.max(...Object.values(cnt))>=2?'pair':'miss';exp[k]+=p}
 for(const k of Object.keys(exp))assert.ok(Math.abs((counts[k]||0)/N-exp[k])<.04,'Häufigkeit '+k+': '+((counts[k]||0)/N).toFixed(3)+' erwartet '+exp[k].toFixed(3));
 assert.equal((await db.query('select count(*)::int n from public.discount_codes where user_id = any($1::uuid[])',[us])).rows[0].n,codes.size,'jeder Code ist in der Tabelle')}
console.log('  ✓ Slotmaschine: Ticket vom Server, Wiederholung ohne Doppelabzug, Codes eindeutig, Häufigkeiten wie in loot.js (3000 Spins)');

// 6) Hauptgewinn: Anspruch -> Freigabe durch Administrator -> Einlösen genau einmal; Fremde/Spieler dürfen nichts davon
{const u=await user(),v=await user(),adm=await user();await db.query('insert into public.admin_users(user_id) values($1)',[adm]);
 const ins=(id,code,pct)=>db.query("insert into public.discount_codes(code,user_id,percent,tx) values($1,$2,$3,gen_random_uuid())",[code,id,pct]);await ins(u,'KAWAII25-ABCDEF',25);await ins(u,'KAWAII10-GHJKLM',10);
 assert.deepEqual(await db.query("select public.check_code('kawaii10-ghjklm') r").then(r=>r.rows[0].r),{valid:true,percent:10},'kleiner Rabatt gilt sofort (Groß/Klein egal)');
 assert.deepEqual(await db.query("select public.check_code('KAWAII25-ABCDEF') r").then(r=>r.rows[0].r),{valid:false},'Hauptgewinn gilt erst nach Freigabe');assert.deepEqual(await db.query("select public.check_code('KAWAII99-XXXXXX') r").then(r=>r.rows[0].r),{valid:false});
 assert.equal((await call(v,'claim_prize',tx(),'KAWAII25-ABCDEF')).reason,'invalid','fremder Code');assert.equal((await events(v,'claim_invalid')).length,1);assert.equal((await call(u,'claim_prize',tx(),'KAWAII10-GHJKLM')).reason,'invalid','kleiner Rabatt braucht keinen Anspruch');
 const c=await call(u,'claim_prize',tx(),'KAWAII25-ABCDEF');assert.deepEqual([c.ok,c.status],[true,'pending']);assert.equal((await call(u,'claim_prize',tx(),'KAWAII25-ABCDEF')).reason,'invalid','nur einmal beanspruchbar');
 assert.equal((await call(u,'admin_decide_claim',c.claim,true,'x')).reason,'forbidden','Spieler kann sich nicht selbst freigeben');assert.equal((await events(u,'admin_forbidden'))[0].severity,5);assert.equal((await call(u,'admin_redeem_code','KAWAII10-GHJKLM')).reason,'forbidden');
 const list=await call(adm,'admin_claims','pending');assert.equal(list.claims.length,1);assert.equal(list.claims[0].code,'KAWAII25-ABCDEF');
 assert.equal((await call(adm,'admin_decide_claim',c.claim,true,'Gewinn geprüft')).status,'approved');assert.equal((await call(adm,'admin_decide_claim',c.claim,false)).reason,'not_pending','nur einmal entscheidbar');
 assert.equal((await events(u,'claim_approved'))[0].detail.by,adm,'Freigabe ist protokolliert (wer, was)');assert.deepEqual(await db.query("select public.check_code('KAWAII25-ABCDEF') r").then(r=>r.rows[0].r),{valid:true,percent:25});
 assert.deepEqual([(await call(adm,'admin_redeem_code','KAWAII25-ABCDEF')).ok,(await call(adm,'admin_redeem_code','KAWAII25-ABCDEF')).reason],[true,'invalid'],'Einlösen nur einmal');assert.equal((await db.query("select status from public.prize_claims where id=$1",[c.claim])).rows[0].status,'paid');
 assert.deepEqual(await db.query("select public.check_code('KAWAII25-ABCDEF') r").then(r=>r.rows[0].r),{valid:false});
 await ins(v,'KAWAII30-QQQQQQ',30);const c2=await call(v,'claim_prize',tx(),'KAWAII30-QQQQQQ');await call(adm,'admin_decide_claim',c2.claim,false,'Verdacht');assert.equal((await db.query("select status from public.discount_codes where code='KAWAII30-QQQQQQ'")).rows[0].status,'void','abgelehnt = Code ungültig');
 const o=await call(adm,'admin_overview');assert.equal(o.ok,true);assert.ok(o.codes.redeemed>=1&&o.codes.void>=1&&o.events_24h.admin_forbidden>=2);assert.ok(Array.isArray((await call(adm,'admin_events',20)).events)&&(await call(adm,'admin_ledger',u,20)).ledger.length>=0)}
console.log('  ✓ Hauptgewinn: Anspruch → manuelle Freigabe (protokolliert) → Einlösen genau einmal; Spieler können sich nicht selbst freigeben');

// 7) Administrator: Wahrscheinlichkeiten nur geprüft änderbar; Normalspieler abgelehnt
{const adm=await user(),p=await user();await db.query('insert into public.admin_users(user_id) values($1)',[adm]);
 assert.equal((await call(p,'admin_set_config','daily',JSON.stringify({chance:1,slots:3,ticketChance:1,coinMin:1,coinMax:2}))).reason,'forbidden');assert.deepEqual((await db.query("select value from public.reward_config where key='daily'")).rows[0].value,DAILY);
 const bad=[['slot_weights',[50,50,0,0,1]],['slot_weights',[100,0,0,0]],['slot_weights','x'],['daily',{chance:1.5,slots:3,ticketChance:0.3,coinMin:1,coinMax:2}],['daily',{chance:0.5,slots:99,ticketChance:0.3,coinMin:1,coinMax:2}],['daily','abc'],['tickets_per_day',-1],['tickets_per_day','viele'],['tickets_per_day',2.5],['boss_ticket_chance',2],
  ['slot_prizes',{jackpot:{percent:90},triple:{},near_tiger:{},near_rabe:{},pair:{},miss:{}}],['slot_prizes',{jackpot:{}}],['gibt_es_nicht',1]];
 for(const[k,v]of bad)assert.equal((await call(adm,'admin_set_config',k,JSON.stringify(v))).ok,false,k+' '+JSON.stringify(v));
 assert.equal((await call(adm,'admin_set_config','tickets_per_day',JSON.stringify(4))).ok,true);assert.equal((await db.query("select value from public.reward_config where key='tickets_per_day'")).rows[0].value,4);await cfg('tickets_per_day',5);
 assert.equal((await call(adm,'admin_set_config','slot_weights',JSON.stringify([10,20,30,20,20]))).ok,true);await cfg('slot_weights',[8,24,24,22,22]);assert.equal((await events(adm,'config_changed')).length,2,'Änderungen protokolliert')}
console.log('  ✓ Administrator: Konfiguration nur geprüft änderbar (13 ungültige Werte abgelehnt), Normalspieler abgelehnt, Änderungen protokolliert');

// 8) Risiko: abgestuft (Ereignis → Anfrage abgelehnt → Belohnungen zurückgehalten → Administrator gibt frei), nie automatische Sperre
{const u=await user(),adm=await user();await db.query('insert into public.admin_users(user_id) values($1)',[adm]);await cfg('risk_hold',10);const t=tx();await call(u,'daily_roll',t);
 for(let i=0;i<2;i++)assert.equal((await call(u,'buy_ticket',t)).reason,'tx_reuse');assert.equal((await wallet(u)).held,false,'8 Risikopunkte: noch nichts zurückgehalten');
 assert.equal((await call(u,'buy_ticket',t)).reason,'tx_reuse');assert.equal((await wallet(u)).held,true,'12 >= 10: zurückgehalten');assert.equal((await events(u,'review_needed')).length,1);
 assert.equal((await call(u,'buy_ticket',tx())).reason,'held');assert.equal((await call(u,'spin_slots',tx())).reason,'held');assert.equal((await call(u,'daily_roll',t)).replayed,true,'Bekanntes wird weiter beantwortet');assert.equal((await call(u,'reward_state')).ok,true,'Stand bleibt lesbar');
 assert.ok((await call(adm,'admin_overview')).risky.some(x=>x.user===u),'Administrator sieht den Spieler');assert.equal((await call(adm,'admin_release',u)).ok,true);assert.equal((await call(u,'buy_ticket',tx())).ok,true,'nach Prüfung wieder normal');await cfg('risk_hold',40)}
{const u=await user();await rate(5);const r=[];for(let i=0;i<7;i++)r.push((await call(u,'reward_state')).ok);for(let i=0;i<7;i++)r.push((await call(u,'buy_ticket',tx())).reason);assert.ok(r.includes('rate'),'Anfragen pro Minute begrenzt: '+r.join());assert.ok((await events(u,'rate_limit')).length>=1);await rate(100000)}
console.log('  ✓ Risiko-System: abgestufte Maßnahmen, Zurückhalten statt Sperren, Freigabe durch Administrator, Rate-Limit');

// 9) Absturz mitten in der Transaktion / Antwort geht verloren
{const u=await user();await give(u,5);const t=tx();
 await db.exec(`select set_config('app.uid','${u}',false)`);await db.exec('begin');await db.query('select public.spin_slots($1)',[t]);await db.exec('rollback');   // Server stirbt vor dem Commit
 assert.equal((await wallet(u)).tickets,5,'nichts abgebucht');assert.equal((await db.query('select count(*)::int n from public.reward_ledger where user_id=$1',[u])).rows[0].n,0);
 const a=await call(u,'spin_slots',t);assert.equal(a.ok,true);assert.equal(a.replayed,undefined);assert.equal((await wallet(u)).tickets,4);
 const b=await call(u,'spin_slots',t);assert.equal(b.replayed,true);assert.deepEqual(b.reels,a.reels);assert.equal((await wallet(u)).tickets,4,'Antwort ging verloren, Client fragt nochmal: kein zweiter Abzug');assert.equal((await db.query('select count(*)::int n from public.reward_ledger where user_id=$1',[u])).rows[0].n,1)}
console.log('  ✓ Absturz vor dem Commit: nichts passiert; erneute Anfrage mit derselben ID: genau eine Wirkung');

// 10) Rechte und Unveränderlichkeit
{const u=await user();await call(u,'daily_roll',tx());
 for(const q of['select * from public.reward_wallet','update public.reward_wallet set tickets=1000','insert into public.reward_ledger(user_id,tx,kind) values (gen_random_uuid(),gen_random_uuid(),\'x\')','select * from public.reward_ledger','select * from public.discount_codes','select * from public.prize_claims','select * from public.security_events','select * from public.admin_users',"insert into public.admin_users(user_id) values (gen_random_uuid())",'update public.reward_config set value=\'1\'','select * from public.reward_config','select public.rnd_int(5)','select public.rw_event(null,\'x\',1,\'{}\')','select public.rw_gate(gen_random_uuid(),gen_random_uuid(),\'x\')','select public.rw_done(gen_random_uuid(),gen_random_uuid(),\'x\',\'{}\',\'{}\')'])
  await assert.rejects(()=>as(u,'authenticated',()=>db.query(q)),/permission denied/,'authenticated: '+q);
 for(const q of['select public.daily_roll(gen_random_uuid())','select public.spin_slots(gen_random_uuid())','select public.reward_state()','select public.admin_overview()','select public.admin_redeem_code(\'x\')'])await assert.rejects(()=>as(u,'anon',()=>db.query(q)),/permission denied/,'anon: '+q);
 assert.ok((await as(null,'anon',()=>db.query("select public.check_code('x') r"))).rows[0].r.valid===false,'check_code darf jeder (ohne Besitzerangaben)');
 await assert.rejects(()=>db.query("update public.reward_ledger set kind='manipuliert'"),/append_only/,'Protokoll ist nur zum Anhängen');await assert.rejects(()=>db.query("update public.security_events set severity=0"),/append_only/)}
console.log('  ✓ Rechte: Tabellen/Hilfsfunktionen für Clients unsichtbar, anon nur check_code, Protokolle unveränderlich');

// 11) Ein normaler Spieler bekommt seine Belohnungen problemlos (Ende-zu-Ende)
{await cfg('daily',{...DAILY,chance:1,ticketChance:1});const u=await user();const d=await call(u,'daily_roll',tx());assert.equal(d.hit,true);const o=await call(u,'open_special',tx());assert.deepEqual([o.ok,o.tickets,o.coins],[true,3,0]);
 const s=await call(u,'spin_slots',tx());assert.equal(s.ok,true);const st=await call(u,'reward_state');assert.equal(st.tickets,2);assert.equal(st.specials,0);assert.equal(st.rolled_today,true);assert.equal(st.tickets_left_today,2);assert.equal(st.codes.length,s.prize.code?1:0);await cfg('daily',DAILY)}
console.log('  ✓ Ende-zu-Ende: Tageswurf → Spezialpack → Tickets → Spin → Stand stimmt');

// 12) Server-Standardwerte = Zahlen in src/core/loot.js (keine stille Abweichung)
{const c=async k=>(await db.query('select value from public.reward_config where key=$1',[k])).rows[0].value;
 assert.deepEqual(await c('daily'),{chance:DAILY.chance,slots:DAILY.slots,ticketChance:DAILY.ticketChance,coinMin:DAILY.coinMin,coinMax:DAILY.coinMax});assert.deepEqual(await c('slot_symbols'),SLOT_SYMBOLS);assert.deepEqual(await c('slot_weights'),SLOT_WEIGHTS.map(x=>Math.round(x*100)));
 const pz=await c('slot_prizes');assert.equal(pz.jackpot.percent,SLOT_JACKPOT_PERCENT);assert.deepEqual(pz.triple.percent,SLOT_TRIPLE_PERCENT);assert.equal(pz.triple.default,10);assert.equal(pz.near_rabe.percent,5);assert.ok(SLOT_BONUS.length>0)}
console.log('  ✓ Server-Konfiguration stimmt mit loot.js überein');
console.log('SQL-Reward-Tests bestanden');process.exit(0);
