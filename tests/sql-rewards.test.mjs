// Reward Engine (supabase/migrations/*_rewards.sql) in einer eingebauten Postgres-Datenbank (PGlite): Idempotenz, Server-Zufall, Tageslimits, Hauptgewinn-Freigabe, Administrator-Rechte, Risiko/Zurückhalten, Rechte, Absturz mitten in der Transaktion.
// Nicht Teil von "npm test" (braucht ein Zusatzpaket):  npm run test:sql   (oder: npm i --no-save @electric-sql/pglite && node tests/sql-rewards.test.mjs)
import assert from'node:assert/strict';import fs from'node:fs';import crypto from'node:crypto';
let PGlite;try{({PGlite}=await import('@electric-sql/pglite'))}catch(e){console.log('übersprungen: @electric-sql/pglite nicht installiert (npm i --no-save @electric-sql/pglite)');process.exit(0)}
const mem=new Map();globalThis.localStorage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>{mem.set(k,String(v))},removeItem:k=>{mem.delete(k)}};
const{DAILY,SLOT_SYMBOLS,SLOT_OUTCOMES,SLOT_COST,BRAND_REWARDS,PACK_TICKET,SLOT_BONUS,GOLDEN}=await import('../src/core/loot.js');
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
const forceOutcome=kind=>cfg('slot_outcomes',SLOT_OUTCOMES.map(o=>({...o,w:o.kind===kind?1000:0})));   // Ergebnis für den Test erzwingen (direkt in der Konfiguration)

// 1) Idempotenz: dieselbe Transaktions-ID = dasselbe Ergebnis, keine doppelte Wirkung; eine ID für eine andere Aktion = Manipulationsversuch
{await cfg('daily',{...DAILY,chance:1});const u=await user(),t=tx();const a=await call(u,'daily_roll',t);assert.equal(a.ok,true);assert.equal(a.hit,true);
 const b=await call(u,'daily_roll',t);assert.equal(b.replayed,true);assert.equal(b.hit,true);assert.equal((await wallet(u)).specials.length,1,'Wiederholung bringt kein zweites Pack');
 const c=await call(u,'daily_roll',tx());assert.deepEqual([c.ok,c.reason],[false,'already'],'zweiter Tageswurf am selben Tag');assert.equal((await wallet(u)).specials.length,1);
 const d=await call(u,'spin_slots',t);assert.deepEqual([d.ok,d.reason],[false,'tx_reuse'],'ID einer anderen Aktion');assert.equal((await events(u,'tx_reuse'))[0].severity,4);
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
{const u=await user();await assert.rejects(()=>call(u,'buy_ticket',tx()),/does not exist/,'Tickets sind nicht mehr kaufbar');assert.equal((await db.query("select count(*)::int n from pg_proc where proname='buy_ticket'")).rows[0].n,0);
 assert.equal((await db.query("select count(*)::int n from public.reward_config where key in ('buy_ticket_per_day','slot_weights','slot_prizes')")).rows[0].n,0,'alte Schlüssel entfernt')}
{const u=await user();await cfg('boss_ticket_chance',1);const a=await call(u,'boss_ticket',tx(),'leon');assert.deepEqual([a.ok,a.hit,a.tickets],[true,true,1]);const b=await call(u,'boss_ticket',tx(),'leon');assert.deepEqual([b.ok,b.reason],[false,'daily_cap'],'derselbe Boss nur einmal am Tag');
 assert.equal((await call(u,'boss_ticket',tx(),'anubis')).hit,true);assert.equal((await call(u,'boss_ticket',tx(),'bad id!')).reason,'bad_input');assert.equal((await call(u,'boss_ticket',tx(),null)).reason,'bad_input');
 await cfg('boss_ticket_chance',0);const v=await user();assert.equal((await call(v,'boss_ticket',tx(),'leon')).hit,false);await cfg('boss_ticket_chance',0.5)}
console.log('  ✓ Spezialpack/Boss: Tagesgrenze für alle Tickets, Tickets nicht mehr kaufbar (buy_ticket entfernt), Boss je Tag einmal, ungültige Eingaben abgelehnt');

// 5) Slotmaschine: kostet keine Tickets (Coins zieht das Spiel ab), Ergebnis/Walzen/Preis/Code serverseitig, Häufigkeiten wie in loot.js, Tageslimit für Spins und Tickets
{const u=await user(),t=tx(),s=await call(u,'spin_slots',t);assert.equal(s.ok,true,'auch ohne jedes Ticket');assert.equal(s.cost,SLOT_COST);assert.equal(s.reels.length,3);assert.ok(s.reels.every(x=>SLOT_SYMBOLS.includes(x)));assert.ok(SLOT_OUTCOMES.some(o=>o.kind===s.kind));
 const again=await call(u,'spin_slots',t);assert.equal(again.replayed,true);assert.deepEqual(again.reels,s.reels);assert.equal((await db.query("select count(*)::int n from public.reward_ledger where user_id=$1 and kind='spin_slots'",[u])).rows[0].n,1,'Wiederholung zählt nicht doppelt')}
{const us=[await user(),await user(),await user()];await cfg('tickets_per_day',1000);await cfg('slot_spins_per_day',1000);const N=3000,counts={},codes=new Set();
 for(let i=0;i<N;i++){const r=await call(us[i%3],'spin_slots',tx());assert.equal(r.ok,true,'Spin '+i+': '+JSON.stringify(r));counts[r.kind]=(counts[r.kind]||0)+1;const o=SLOT_OUTCOMES.find(x=>x.kind===r.kind);assert.ok(o,'bekannte Ergebnisart '+r.kind);
  const m={};for(const x of r.reels)m[x]=(m[x]||0)+1;
  if(o.sym)assert.deepEqual(r.reels,[o.sym,o.sym,o.sym],r.kind);else if(r.kind==='miss')assert.equal(new Set(r.reels).size,3,'Niete = drei verschiedene');else assert.equal(Math.max(...Object.values(m)),2,r.kind+' = Paar');
  assert.equal(r.prize.tickets,o.prize.tickets||0);assert.equal(r.prize.packs,o.prize.packs||0);assert.equal(r.prize.coins,o.prize.coins||0);assert.equal(r.prize.percent,o.prize.percent||0);
  if(r.prize.code){assert.ok(!codes.has(r.prize.code),'Codes sind eindeutig');codes.add(r.prize.code)}
  if(r.kind==='brand')assert.ok(BRAND_REWARDS.some(b=>b.id===r.prize.brand&&b.label===r.prize.label&&r.prize.code.startsWith(b.prefix+'-')),'Brand-Reward aus der Liste')}
 for(const o of SLOT_OUTCOMES)assert.ok(Math.abs((counts[o.kind]||0)/N-o.w/1000)<.03,'Häufigkeit '+o.kind+': '+((counts[o.kind]||0)/N).toFixed(3)+' erwartet '+(o.w/1000).toFixed(3));
 assert.equal((await db.query('select coalesce(sum(tickets),0)::int n from public.reward_wallet where user_id = any($1::uuid[])',[us])).rows[0].n,counts.ticket||0,'Ticket-Hauptgewinne landen im Server-Guthaben');
 assert.equal((await db.query('select count(*)::int n from public.discount_codes where user_id = any($1::uuid[])',[us])).rows[0].n,codes.size,'jeder Code ist in der Tabelle');
 await cfg('tickets_per_day',5);await cfg('slot_spins_per_day',60)}
// Codes: Rabatt = KAWAII<Prozent>, Brand-Reward = eigenes Präfix; Tageslimit für Spins; Ticket-Hauptgewinn über der Tagesgrenze = Trostpreis
{await forceOutcome('code25');const u=await user();const r=await call(u,'spin_slots',tx());assert.match(r.prize.code,/^KAWAII25-[A-Z2-9]{6}$/);const row=(await db.query('select * from public.discount_codes where code=$1',[r.prize.code])).rows[0];assert.deepEqual([row.kind,row.percent,row.status,row.user_id],['discount',25,'issued',u]);
 await forceOutcome('brand');const b=await call(u,'spin_slots',tx());const br=(await db.query('select * from public.discount_codes where code=$1',[b.prize.code])).rows[0];assert.deepEqual([br.kind,br.percent,br.status],['brand',0,'issued']);assert.equal(br.label,b.prize.label);assert.match(b.prize.code,/^(SHIP|STICKER)-[A-Z2-9]{6}$/);
 assert.deepEqual(await db.query('select public.check_code($1) r',[b.prize.code]).then(x=>x.rows[0].r),{valid:true,percent:0,kind:'brand',label:b.prize.label},'Brand-Reward gilt sofort im Shop')}
{await forceOutcome('miss');await cfg('slot_spins_per_day',3);const u=await user();const r=[];for(let i=0;i<4;i++)r.push(await call(u,'spin_slots',tx()));assert.deepEqual(r.map(x=>x.ok),[true,true,true,false]);assert.equal(r[3].reason,'daily_cap','höchstens 3 Spins pro Tag');assert.equal((await events(u,'spin_cap')).length,1);
 assert.equal((await call(u,'reward_state')).spins_left_today,0);await cfg('slot_spins_per_day',60);assert.equal((await call(u,'reward_state')).spins_left_today,57)}
{await forceOutcome('ticket');await cfg('tickets_per_day',2);const u=await user();const r=[];for(let i=0;i<3;i++)r.push(await call(u,'spin_slots',tx()));assert.deepEqual(r.map(x=>x.prize.tickets),[1,1,0]);assert.deepEqual(r.map(x=>x.capped),[false,false,true]);assert.equal(r[2].prize.coins,150,'Tagesgrenze erreicht: Trostpreis statt Ticket');assert.equal((await wallet(u)).tickets,2);assert.equal((await events(u,'ticket_cap')).length,1);
 await cfg('tickets_per_day',5);await cfg('slot_outcomes',SLOT_OUTCOMES)}
console.log('  ✓ Slotmaschine: kein Ticket-Einsatz, Ergebnis/Walzen/Codes vom Server (3000 Spins, Häufigkeiten wie in loot.js), Brand-Rewards, Spin- und Ticket-Tageslimit');

// 6) Hauptgewinn: Anspruch -> Freigabe durch Administrator -> Einlösen genau einmal; Fremde/Spieler dürfen nichts davon
{const u=await user(),v=await user(),adm=await user();await db.query('insert into public.admin_users(user_id) values($1)',[adm]);
 const ins=(id,code,pct)=>db.query("insert into public.discount_codes(code,user_id,percent,tx) values($1,$2,$3,gen_random_uuid())",[code,id,pct]);await ins(u,'KAWAII25-ABCDEF',25);await ins(u,'KAWAII10-GHJKLM',10);
 assert.deepEqual(await db.query("select public.check_code('kawaii10-ghjklm') r").then(r=>r.rows[0].r),{valid:true,percent:10,kind:'discount',label:null},'kleiner Rabatt gilt sofort (Groß/Klein egal)');
 assert.deepEqual(await db.query("select public.check_code('KAWAII25-ABCDEF') r").then(r=>r.rows[0].r),{valid:false},'Hauptgewinn gilt erst nach Freigabe');assert.deepEqual(await db.query("select public.check_code('KAWAII99-XXXXXX') r").then(r=>r.rows[0].r),{valid:false});
 assert.equal((await call(v,'claim_prize',tx(),'KAWAII25-ABCDEF')).reason,'invalid','fremder Code');assert.equal((await events(v,'claim_invalid')).length,1);assert.equal((await call(u,'claim_prize',tx(),'KAWAII10-GHJKLM')).reason,'invalid','kleiner Rabatt braucht keinen Anspruch');
 const c=await call(u,'claim_prize',tx(),'KAWAII25-ABCDEF');assert.deepEqual([c.ok,c.status],[true,'pending']);assert.equal((await call(u,'claim_prize',tx(),'KAWAII25-ABCDEF')).reason,'invalid','nur einmal beanspruchbar');
 assert.equal((await call(u,'admin_decide_claim',c.claim,true,'x')).reason,'forbidden','Spieler kann sich nicht selbst freigeben');assert.equal((await events(u,'admin_forbidden'))[0].severity,5);assert.equal((await call(u,'admin_redeem_code','KAWAII10-GHJKLM')).reason,'forbidden');
 const list=await call(adm,'admin_claims','pending');assert.equal(list.claims.length,1);assert.equal(list.claims[0].code,'KAWAII25-ABCDEF');
 assert.equal((await call(adm,'admin_decide_claim',c.claim,true,'Gewinn geprüft')).status,'approved');assert.equal((await call(adm,'admin_decide_claim',c.claim,false)).reason,'not_pending','nur einmal entscheidbar');
 assert.equal((await events(u,'claim_approved'))[0].detail.by,adm,'Freigabe ist protokolliert (wer, was)');assert.deepEqual(await db.query("select public.check_code('KAWAII25-ABCDEF') r").then(r=>r.rows[0].r),{valid:true,percent:25,kind:'discount',label:null});
 assert.deepEqual([(await call(adm,'admin_redeem_code','KAWAII25-ABCDEF')).ok,(await call(adm,'admin_redeem_code','KAWAII25-ABCDEF')).reason],[true,'invalid'],'Einlösen nur einmal');assert.equal((await db.query("select status from public.prize_claims where id=$1",[c.claim])).rows[0].status,'paid');
 assert.deepEqual(await db.query("select public.check_code('KAWAII25-ABCDEF') r").then(r=>r.rows[0].r),{valid:false});
 await ins(v,'KAWAII30-QQQQQQ',30);const c2=await call(v,'claim_prize',tx(),'KAWAII30-QQQQQQ');await call(adm,'admin_decide_claim',c2.claim,false,'Verdacht');assert.equal((await db.query("select status from public.discount_codes where code='KAWAII30-QQQQQQ'")).rows[0].status,'void','abgelehnt = Code ungültig');
 const o=await call(adm,'admin_overview');assert.equal(o.ok,true);assert.ok(o.codes.redeemed>=1&&o.codes.void>=1&&o.events_24h.admin_forbidden>=2);assert.ok(Array.isArray((await call(adm,'admin_events',20)).events)&&(await call(adm,'admin_ledger',u,20)).ledger.length>=0)}
console.log('  ✓ Hauptgewinn: Anspruch → manuelle Freigabe (protokolliert) → Einlösen genau einmal; Spieler können sich nicht selbst freigeben');

// 7) Administrator: Wahrscheinlichkeiten nur geprüft änderbar; Normalspieler abgelehnt
{const adm=await user(),p=await user();await db.query('insert into public.admin_users(user_id) values($1)',[adm]);
 assert.equal((await call(p,'admin_set_config','daily',JSON.stringify({chance:1,slots:3,ticketChance:1,coinMin:1,coinMax:2}))).reason,'forbidden');assert.deepEqual((await db.query("select value from public.reward_config where key='daily'")).rows[0].value,DAILY);
 const bad=[['daily',{chance:1.5,slots:3,ticketChance:0.3,coinMin:1,coinMax:2}],['daily',{chance:0.5,slots:99,ticketChance:0.3,coinMin:1,coinMax:2}],['daily','abc'],['tickets_per_day',-1],['tickets_per_day','viele'],['tickets_per_day',2.5],['boss_ticket_chance',2],
  ['slot_outcomes',[{kind:'miss',w:999,prize:{}},{kind:'ticket',w:0,prize:{tickets:1}}]],['slot_outcomes',[{kind:'ticket',w:1000,prize:{tickets:1}},{kind:'small',w:0,prize:{coins:5}}]],['slot_outcomes',[{kind:'miss',w:500,prize:{}},{kind:'miss',w:500,prize:{}}]],
  ['slot_outcomes',[{kind:'miss',w:500,prize:{}},{kind:'ticket',w:500,prize:{tickets:50}}]],['slot_outcomes',[{kind:'miss',w:500,prize:{}},{kind:'code',w:500,prize:{percent:90}}]],['slot_outcomes',[{kind:'miss',w:500,prize:{}},{kind:'x',w:500,sym:'drache',prize:{}}]],['slot_outcomes','x'],
  ['brand_rewards',[{id:'a',label:'X',prefix:'GOLD'}]],['brand_rewards',[{id:'a',label:'X',prefix:'ab'}]],['brand_rewards',[]],['pack_ticket_chance',{first:0.9,premium:0}],['slot_cost',0],
  ['golden',{active:true}],['golden',{active:'ja',editions:{first:0,premium:0},from:'',until:'',maxTotal:0,perPlayer:1}],['golden',{active:true,editions:{first:2,premium:0},from:'',until:'',maxTotal:1,perPlayer:1}],['golden',{active:true,editions:{first:1,premium:0},from:'quatsch',until:'',maxTotal:1,perPlayer:1}],
  ['golden',{active:true,editions:{first:1,premium:0},from:'',until:'',maxTotal:-1,perPlayer:1}],['golden',{active:true,editions:{first:1,premium:0},from:'',until:'',maxTotal:1,perPlayer:1,extra:1}],['gibt_es_nicht',1]];
 for(const[k,v]of bad)assert.equal((await call(adm,'admin_set_config',k,JSON.stringify(v))).ok,false,k+' '+JSON.stringify(v));
 assert.equal((await call(adm,'admin_set_config','tickets_per_day',JSON.stringify(4))).ok,true);assert.equal((await db.query("select value from public.reward_config where key='tickets_per_day'")).rows[0].value,4);await cfg('tickets_per_day',5);
 {const alt=SLOT_OUTCOMES.map(o=>o.kind==='miss'?{...o,w:o.w-10}:o.kind==='small'?{...o,w:o.w+10}:o);assert.equal((await call(adm,'admin_set_config','slot_outcomes',JSON.stringify(alt))).ok,true);await cfg('slot_outcomes',SLOT_OUTCOMES)}
 {const gv={active:true,editions:{first:0.25,premium:0},from:'',until:'',maxTotal:5,perPlayer:1};assert.equal((await call(adm,'admin_set_config','golden',JSON.stringify(gv))).ok,true);await cfg('golden',{active:false,editions:{first:0,premium:0},from:'',until:'',maxTotal:0,perPlayer:1});
  const ev=await events(adm,'config_changed');assert.equal(ev.length,3,'Änderungen protokolliert');assert.deepEqual(ev.find(e=>e.detail.key==='golden').detail.value,gv,'Golden-Ticket-Änderung samt Wert protokolliert')}}
console.log('  ✓ Administrator: Konfiguration nur geprüft änderbar (26 ungültige Werte abgelehnt, auch alle Golden-Ticket-Einstellungen geprüft), Normalspieler abgelehnt, Änderungen protokolliert');

// 8) Risiko: abgestuft (Ereignis → Anfrage abgelehnt → Belohnungen zurückgehalten → Administrator gibt frei), nie automatische Sperre
{const u=await user(),adm=await user();await db.query('insert into public.admin_users(user_id) values($1)',[adm]);await cfg('risk_hold',10);const t=tx();await call(u,'daily_roll',t);
 for(let i=0;i<2;i++)assert.equal((await call(u,'spin_slots',t)).reason,'tx_reuse');assert.equal((await wallet(u)).held,false,'8 Risikopunkte: noch nichts zurückgehalten');
 assert.equal((await call(u,'spin_slots',t)).reason,'tx_reuse');assert.equal((await wallet(u)).held,true,'12 >= 10: zurückgehalten');assert.equal((await events(u,'review_needed')).length,1);
 assert.equal((await call(u,'spin_slots',tx())).reason,'held');assert.equal((await call(u,'spin_slots',tx())).reason,'held');assert.equal((await call(u,'daily_roll',t)).replayed,true,'Bekanntes wird weiter beantwortet');assert.equal((await call(u,'reward_state')).ok,true,'Stand bleibt lesbar');
 assert.ok((await call(adm,'admin_overview')).risky.some(x=>x.user===u),'Administrator sieht den Spieler');assert.equal((await call(adm,'admin_release',u)).ok,true);assert.equal((await call(u,'spin_slots',tx())).ok,true,'nach Prüfung wieder normal');await cfg('risk_hold',40)}
{const u=await user();await rate(5);const r=[];for(let i=0;i<7;i++)r.push((await call(u,'reward_state')).ok);for(let i=0;i<7;i++)r.push((await call(u,'spin_slots',tx())).reason);assert.ok(r.includes('rate'),'Anfragen pro Minute begrenzt: '+r.join());assert.ok((await events(u,'rate_limit')).length>=1);await rate(100000)}
console.log('  ✓ Risiko-System: abgestufte Maßnahmen, Zurückhalten statt Sperren, Freigabe durch Administrator, Rate-Limit');

// 9) Absturz mitten in der Transaktion / Antwort geht verloren
{const u=await user();const t=tx();
 await db.exec(`select set_config('app.uid','${u}',false)`);await db.exec('begin');await db.query('select public.spin_slots($1)',[t]);await db.exec('rollback');   // Server stirbt vor dem Commit
 assert.equal((await db.query('select count(*)::int n from public.reward_ledger where user_id=$1',[u])).rows[0].n,0,'nichts protokolliert');assert.equal((await db.query('select count(*)::int n from public.discount_codes where user_id=$1',[u])).rows[0].n,0,'kein Code entstanden');
 await forceOutcome('code10');const a=await call(u,'spin_slots',t);assert.equal(a.ok,true);assert.equal(a.replayed,undefined);
 const b=await call(u,'spin_slots',t);assert.equal(b.replayed,true);assert.deepEqual(b.reels,a.reels);assert.equal(b.prize.code,a.prize.code,'Antwort ging verloren, Client fragt nochmal: derselbe Code');
 assert.equal((await db.query('select count(*)::int n from public.reward_ledger where user_id=$1',[u])).rows[0].n,1);assert.equal((await db.query('select count(*)::int n from public.discount_codes where user_id=$1',[u])).rows[0].n,1,'genau ein Code trotz Wiederholung');await cfg('slot_outcomes',SLOT_OUTCOMES)}
console.log('  ✓ Absturz vor dem Commit: nichts passiert; erneute Anfrage mit derselben ID: genau eine Wirkung');

// 10) Rechte und Unveränderlichkeit
{const u=await user();await call(u,'daily_roll',tx());
 for(const q of['select * from public.reward_wallet','update public.reward_wallet set tickets=1000','insert into public.reward_ledger(user_id,tx,kind) values (gen_random_uuid(),gen_random_uuid(),\'x\')','select * from public.reward_ledger','select * from public.discount_codes','select * from public.prize_claims','select * from public.security_events','select * from public.admin_users',"insert into public.admin_users(user_id) values (gen_random_uuid())",'update public.reward_config set value=\'1\'','select * from public.reward_config','select public.rnd_int(5)','select public.rw_event(null,\'x\',1,\'{}\')','select public.rw_gate(gen_random_uuid(),gen_random_uuid(),\'x\')','select public.rw_done(gen_random_uuid(),gen_random_uuid(),\'x\',\'{}\',\'{}\')'])
  await assert.rejects(()=>as(u,'authenticated',()=>db.query(q)),/permission denied/,'authenticated: '+q);
 for(const q of['select public.daily_roll(gen_random_uuid())','select public.spin_slots(gen_random_uuid())','select public.reward_state()','select public.admin_overview()','select public.pack_bonus(gen_random_uuid(),\'first\')','select public.admin_golden()','select public.admin_redeem_code(\'x\')'])await assert.rejects(()=>as(u,'anon',()=>db.query(q)),/permission denied/,'anon: '+q);
 assert.ok((await as(null,'anon',()=>db.query("select public.check_code('x') r"))).rows[0].r.valid===false,'check_code darf jeder (ohne Besitzerangaben)');
 await assert.rejects(()=>db.query("update public.reward_ledger set kind='manipuliert'"),/append_only/,'Protokoll ist nur zum Anhängen');await assert.rejects(()=>db.query("update public.security_events set severity=0"),/append_only/)}
console.log('  ✓ Rechte: Tabellen/Hilfsfunktionen für Clients unsichtbar, anon nur check_code, Protokolle unveränderlich');

// 11) Ein normaler Spieler bekommt seine Belohnungen problemlos (Ende-zu-Ende)
{await cfg('daily',{...DAILY,chance:1,ticketChance:1});await forceOutcome('code10');const u=await user();const d=await call(u,'daily_roll',tx());assert.equal(d.hit,true);const o=await call(u,'open_special',tx());assert.deepEqual([o.ok,o.tickets,o.coins],[true,3,0]);
 const s=await call(u,'spin_slots',tx());assert.equal(s.ok,true);assert.equal(s.tickets,3,'der Spin kostet keine Tickets');assert.equal(s.cost,SLOT_COST);const st=await call(u,'reward_state');assert.equal(st.tickets,3);assert.equal(st.specials,0);assert.equal(st.rolled_today,true);assert.equal(st.tickets_left_today,2);
 assert.equal(st.slot_cost,SLOT_COST);assert.equal(st.spins_left_today,59);assert.equal(st.codes.length,1);assert.equal(st.codes[0].kind,'discount');await cfg('daily',DAILY);await cfg('slot_outcomes',SLOT_OUTCOMES)}
console.log('  ✓ Ende-zu-Ende: Tageswurf → Spezialpack → Tickets → Spin (ohne Ticket-Einsatz) → Stand stimmt');

// 12) Server-Standardwerte = Zahlen in src/core/loot.js (keine stille Abweichung)
{const c=async k=>(await db.query('select value from public.reward_config where key=$1',[k])).rows[0].value;
 assert.deepEqual(await c('daily'),{chance:DAILY.chance,slots:DAILY.slots,ticketChance:DAILY.ticketChance,coinMin:DAILY.coinMin,coinMax:DAILY.coinMax});assert.deepEqual(await c('slot_symbols'),SLOT_SYMBOLS);assert.deepEqual(await c('slot_outcomes'),SLOT_OUTCOMES);assert.equal(await c('slot_cost'),SLOT_COST);
 assert.deepEqual(await c('brand_rewards'),BRAND_REWARDS);assert.deepEqual(await c('pack_ticket_chance'),PACK_TICKET);const{issued,...gl}=GOLDEN;assert.deepEqual(await c('golden'),gl,'Golden Ticket: Standard wie im Client (aus, Kontingent 0)');assert.equal(gl.active,false);assert.equal(gl.maxTotal,0);assert.ok(SLOT_BONUS.length>0)}
console.log('  ✓ Server-Konfiguration stimmt mit loot.js überein');

// 13) Golden Ticket + Zusatz-Drops (pack_bonus): standardmäßig aus, Steuerung nur durch den Betreiber, Kontingent/Limit/Zeitfenster/Pack-Art, sofort ein Gewinnanspruch
{const adm=await user(),p=await user(),def={active:false,editions:{first:0,premium:0},from:'',until:'',maxTotal:0,perPlayer:1};await db.query('insert into public.admin_users(user_id) values($1)',[adm]);await rate(100000);
 const G=o=>({active:true,editions:{first:1,premium:1},from:'',until:'',maxTotal:2,perPlayer:0,...o}),setG=async o=>assert.equal((await call(adm,'admin_set_config','golden',JSON.stringify(G(o)))).ok,true,'Konfiguration gültig '+JSON.stringify(o));
 const berlin=async h=>(await db.query(`select to_char((now() at time zone 'Europe/Berlin') + interval '${h} hours','YYYY-MM-DD"T"HH24:MI') as f`)).rows[0].f;
 // Standard: aus, auch bei vielen Versuchen
 {const r=await call(p,'pack_bonus',tx(),'first');assert.deepEqual([r.ok,r.golden,r.ticket],[true,null,false]);const st=await call(adm,'admin_golden');assert.equal(st.state.open,false);assert.equal(st.state.why,'off');assert.deepEqual(st.config,def)}
 // nur Administratoren steuern; ungültige Pack-Art
 assert.equal((await call(p,'admin_set_config','golden',JSON.stringify(G({})))).reason,'forbidden');assert.equal((await call(p,'admin_golden')).reason,'forbidden');assert.deepEqual((await db.query("select value from public.reward_config where key='golden'")).rows[0].value,def,'Spieler können nichts umschalten');
 assert.equal((await call(p,'pack_bonus',tx(),'mega')).reason,'bad_input');assert.equal((await call(p,'pack_bonus',tx(),null)).reason,'bad_input');
 // Schalter an, aber Kontingent 0 = nichts
 await setG({maxTotal:0});assert.equal((await call(p,'pack_bonus',tx(),'first')).golden,null);assert.equal((await call(adm,'admin_golden')).state.why,'stock_empty');
 // an, Kontingent 2, 100 %: Golden Ticket + sofort ein Gewinnanspruch (Freigabe durch den Administrator)
 await setG({maxTotal:2,perPlayer:1});const t1=tx(),a=await call(p,'pack_bonus',t1,'first');assert.equal(a.ok,true);assert.match(a.golden,/^GOLD-[A-Z2-9]{6}$/);
 const row=(await db.query('select * from public.discount_codes where code=$1',[a.golden])).rows[0];assert.deepEqual([row.kind,row.percent,row.status,row.user_id,row.label],['golden',0,'claimed',p,'GOLDEN TICKET · T-SHIRT']);
 const cl=(await db.query('select * from public.prize_claims where code=$1',[a.golden])).rows[0];assert.deepEqual([cl.status,cl.user_id],['pending',p]);
 assert.deepEqual(await db.query('select public.check_code($1) r',[a.golden]).then(r=>r.rows[0].r),{valid:false},'vor der Freigabe nicht einlösbar');assert.equal((await events(p,'golden_issued')).length,1);
 const rep=await call(p,'pack_bonus',t1,'first');assert.equal(rep.replayed,true);assert.equal(rep.golden,a.golden,'gleiche ID = dasselbe Golden Ticket, kein zweites');
 // Limit je Spieler (1): das zweite Pack bringt nichts; anderer Spieler bekommt eins; Kontingent 2 ist dann aufgebraucht
 assert.equal((await call(p,'pack_bonus',tx(),'first')).golden,null,'höchstens 1 je Spieler');const q=await user(),r2=await user();assert.match((await call(q,'pack_bonus',tx(),'first')).golden,/^GOLD-/);assert.equal((await call(r2,'pack_bonus',tx(),'first')).golden,null,'Kontingent 2 aufgebraucht');
 assert.equal((await call(adm,'admin_golden')).state.issued,2);assert.equal((await db.query("select count(*)::int n from public.discount_codes where kind='golden'")).rows[0].n,2,'nie mehr als das Kontingent');
 // Freigabe: erst danach gültig und genau einmal einlösbar; Ablehnung gibt das Kontingent wieder frei
 {const claims=(await call(adm,'admin_claims','pending')).claims.filter(c=>c.kind==='golden');assert.equal(claims.length,2);const cp=claims.find(c=>c.code===a.golden);assert.equal(cp.percent,0);
  assert.equal((await call(adm,'admin_decide_claim',cp.id,true,'T-Shirt Größe M')).ok,true);assert.deepEqual(await db.query('select public.check_code($1) r',[a.golden]).then(x=>x.rows[0].r),{valid:true,percent:0,kind:'golden',label:'GOLDEN TICKET · T-SHIRT'});
  assert.equal((await call(adm,'admin_redeem_code',a.golden)).ok,true);assert.equal((await call(adm,'admin_redeem_code',a.golden)).ok,false,'nur einmal');
  const cq=claims.find(c=>c.user===q);assert.equal((await call(adm,'admin_decide_claim',cq.id,false,'Verdacht')).ok,true);assert.equal((await call(adm,'admin_golden')).state.issued,1,'abgelehnt/ungültig zählt nicht mehr zum Kontingent');
  assert.match((await call(r2,'pack_bonus',tx(),'first')).golden,/^GOLD-/,'frei gewordenes Kontingent wird wieder vergeben')}
 // Pack-Art: nur in den freigegebenen Packs
 await setG({maxTotal:99,editions:{first:0,premium:1}});{const u=await user();assert.equal((await call(u,'pack_bonus',tx(),'first')).golden,null,'normale Packs aus');assert.match((await call(u,'pack_bonus',tx(),'premium')).golden,/^GOLD-/,'Premium-Packs an')}
 await setG({maxTotal:99,editions:{first:1,premium:0}});{const u=await user();assert.equal((await call(u,'pack_bonus',tx(),'premium')).golden,null);assert.match((await call(u,'pack_bonus',tx(),'first')).golden,/^GOLD-/)}
 // Zeitfenster (Berliner Zeit): noch nicht gestartet / abgelaufen / offen
 await setG({maxTotal:99,from:await berlin(2)});{const u=await user();assert.equal((await call(u,'pack_bonus',tx(),'first')).golden,null);assert.equal((await call(adm,'admin_golden')).state.why,'not_started')}
 await setG({maxTotal:99,until:await berlin(-2)});{const u=await user();assert.equal((await call(u,'pack_bonus',tx(),'first')).golden,null);assert.equal((await call(adm,'admin_golden')).state.why,'expired','nach "until" automatisch aus')}
 await setG({maxTotal:99,from:await berlin(-2),until:await berlin(2)});{const u=await user();assert.match((await call(u,'pack_bonus',tx(),'first')).golden,/^GOLD-/,'im Fenster offen')}
 // Chance je Pack: 50 % -> grob die Hälfte (200 Würfe)
 await setG({maxTotal:99999,perPlayer:0,editions:{first:0.5,premium:0}});await cfg('pack_bonus_per_day',1000);{const us=[await user(),await user()];let n=0;for(let i=0;i<200;i++)if((await call(us[i%2],'pack_bonus',tx(),'first')).golden)n++;assert.ok(n>65&&n<135,'ca. 50 %: '+n+' von 200')}
 // Tageslimit für Zusatz-Würfe
 await setG({maxTotal:99,editions:{first:0,premium:0}});await cfg('pack_bonus_per_day',2);{const u=await user();const r=[];for(let i=0;i<3;i++)r.push(await call(u,'pack_bonus',tx(),'first'));assert.deepEqual(r.map(x=>x.ok),[true,true,false]);assert.equal(r[2].reason,'daily_cap');assert.equal((await events(u,'bonus_cap')).length,1)}
 await cfg('pack_bonus_per_day',40);
 // normales Ticket: nur normale Packs, Tagesgrenze gilt
 await cfg('pack_ticket_chance',{first:1,premium:0});await setG({maxTotal:0});{const u=await user();const t=await call(u,'pack_bonus',tx(),'first');assert.deepEqual([t.ok,t.ticket,t.tickets],[true,true,1]);assert.equal((await wallet(u)).tickets,1);assert.equal((await call(u,'pack_bonus',tx(),'premium')).ticket,false,'Spezialpacks: eigene Ticket-Chance');
  await cfg('tickets_per_day',1);assert.equal((await call(u,'pack_bonus',tx(),'first')).ticket,false,'Tagesgrenze für Tickets gilt auch hier');assert.equal((await wallet(u)).tickets,1);await cfg('tickets_per_day',5)}
 await cfg('pack_ticket_chance',PACK_TICKET);
 // Betreiber-Protokoll: wer hat wann welche Einstellung gesetzt
 {const ev=(await events(adm,'config_changed')).filter(e=>e.detail.key==='golden');assert.ok(ev.length>=8&&ev.every(e=>e.detail.value&&e.detail.value.editions),'jede Golden-Ticket-Änderung samt Wert protokolliert')}
 await cfg('golden',def)}
console.log('  ✓ Golden Ticket: aus als Standard, nur Administratoren steuern, Kontingent/Limit je Spieler/Pack-Art/Zeitfenster/Chance, sofort ein Gewinnanspruch (Freigabe, einmal einlösbar), normales Ticket im Pack mit Tagesgrenze');

console.log('SQL-Reward-Tests bestanden');process.exit(0);
