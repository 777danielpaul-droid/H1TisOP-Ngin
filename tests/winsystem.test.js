import assert from'node:assert/strict';
// Win-System: Slotmaschine kostet 100 Coins (Hauptgewinn = Ticket, dazu 10/15/25-%-Codes + Brand-Rewards), Tickets nicht mehr im Shop,
// Golden Ticket (= direkt ein T-Shirt) mit vollständiger Drop-Steuerung (Schalter, Pack-Art + Chance, Zeitfenster, Kontingent, Limit je Spieler).
const store={};globalThis.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};globalThis.location={search:''};
const L=await import('../src/core/loot.js');
const{LOOT,DEV,GOLDEN,SLOT_COST,SLOT_OUTCOMES,SLOT_SYMBOLS,BRAND_REWARDS,PACK_TICKET,DAILY,SHOP,CHAR_SHOP,spinSlots,pickOutcome,openPack,goldenStatus,goldenChance,goldenGive,prizeTier,shopCount}=L;
const resetGolden=()=>{Object.assign(GOLDEN,{active:false,editions:{first:0,premium:0},from:'',until:'',maxTotal:0,perPlayer:1,issued:0});LOOT.golden=[]};
const fresh=()=>{Object.assign(LOOT,{packs:0,coins:0,specials:0,tickets:0,codes:[],golden:[],cards:{},items:{}});DEV.slot=null;DEV.packTicket=false;resetGolden()};
const seq=(...v)=>{let k=0;return()=>v[k++%v.length]};
const ALL=SLOT_OUTCOMES.map(o=>o.kind);

// ---- Slotmaschine: 100 Coins pro Spin, keine Tickets als Einsatz ----
fresh();
assert.equal(SLOT_COST,100,'ein Spin kostet 100 Coins');
LOOT.coins=99;LOOT.tickets=50;assert.equal(spinSlots(),null,'99 Coins: kein Spin');assert.equal(LOOT.coins,99,'nichts abgebucht');assert.equal(LOOT.tickets,50,'Tickets werden nie als Einsatz genommen');
DEV.slot='miss';LOOT.coins=100;{const r=spinSlots();assert.equal(r.kind,'miss');assert.equal(LOOT.coins,0,'genau 100 Coins abgebucht');assert.equal(LOOT.tickets,50,'Tickets unberührt');assert.equal(r.cost,100)}
assert.equal(JSON.parse(store['hitisop.loot']).coins,0,'gespeichert');
console.log('  ✓ Slot: 100 Coins pro Spin, zu wenig Coins = nichts passiert, Tickets sind kein Einsatz');

// ---- Ergebnis-Tabelle ----
assert.equal(SLOT_OUTCOMES.reduce((a,o)=>a+o.w,0),1000,'Gewichte ergeben 1000 Promille');
assert.deepEqual(ALL,['ticket','code25','code15','code10','brand','pack','coins','small','miss']);
assert.equal(SLOT_OUTCOMES[0].kind,'ticket');assert.deepEqual(SLOT_OUTCOMES[0].prize,{tickets:1},'Hauptgewinn = normales Ticket');
assert.deepEqual(['code25','code15','code10'].map(k=>SLOT_OUTCOMES.find(o=>o.kind===k).prize.percent),[25,15,10]);
assert.equal(pickOutcome(()=>0).kind,'ticket');assert.equal(pickOutcome(()=>.9999).kind,'miss');
{const N=200000,c={};for(let i=0;i<N;i++){const k=pickOutcome().kind;c[k]=(c[k]||0)+1}
 for(const o of SLOT_OUTCOMES)assert(Math.abs(c[o.kind]/N-o.w/1000)<.006,o.kind+': '+(c[o.kind]/N*100).toFixed(2)+' % statt '+o.w/10+' %')}
// Erwartungswert in Coins klar unter dem Einsatz (Ticket = 500, Booster = 100 Coins Wert, Codes/Brand nicht mitgezählt)
{let ev=0;for(const o of SLOT_OUTCOMES)ev+=o.w/1000*((o.prize.coins||0)+(o.prize.packs||0)*100+(o.prize.tickets||0)*500);assert(ev<SLOT_COST,'Automat zahlt im Schnitt weniger aus, als er kostet: '+ev.toFixed(1))}
console.log('  ✓ Ergebnis-Tabelle: Summe 1000, Häufigkeiten stimmen (200 000 Züge), Hauptgewinn = Ticket');

// ---- jedes Ergebnis: richtiger Gewinn, passende Walzen ----
const grant=kind=>{fresh();DEV.slot=kind;LOOT.coins=100;const r=spinSlots();return{r,coins:LOOT.coins,tickets:LOOT.tickets,packs:LOOT.packs,codes:LOOT.codes.slice()}};
{const g=grant('ticket');assert.deepEqual(g.r.reels,['tiger','tiger','tiger']);assert.equal(g.tickets,1);assert.equal(g.coins,0);assert.equal(g.codes.length,0)}
for(const[k,pc,sym]of[['code25',25,'anubis'],['code15',15,'kitsune'],['code10',10,'st3g0']]){const g=grant(k);assert.deepEqual(g.r.reels,[sym,sym,sym],k);assert.equal(g.tickets,0);assert.equal(g.codes.length,1);
 assert.equal(g.codes[0].percent,pc);assert(new RegExp('^KAWAII'+pc+'-[A-Z2-9]{6}$').test(g.codes[0].code),'Codeformat '+g.codes[0].code);assert.equal(g.r.prize.code,g.codes[0].code,'Ergebnis nennt den Code')}
{const g=grant('brand');assert.deepEqual(g.r.reels,['rabe','rabe','rabe']);assert.equal(g.codes.length,1);const c=g.codes[0],b=BRAND_REWARDS.find(x=>x.id===g.r.prize.brand);
 assert(b,'Brand-Reward aus der Liste');assert.equal(c.kind,'brand');assert.equal(c.percent,0);assert.equal(c.label,b.label);assert(new RegExp('^'+b.prefix+'-[A-Z2-9]{6}$').test(c.code))}
{const g=grant('pack');assert.equal(g.packs,1);assert.equal(g.coins,0)}
{const g=grant('coins');assert.equal(g.coins,150)}
{const g=grant('small');assert.equal(g.coins,50)}
{const g=grant('miss');assert.equal(g.coins,0);assert.equal(g.packs+g.tickets+g.codes.length,0)}
{fresh();const seen=new Set();DEV.slot='brand';for(let i=0;i<200;i++){LOOT.coins=100;seen.add(spinSlots().prize.brand)}assert.deepEqual([...seen].sort(),BRAND_REWARDS.map(b=>b.id).sort(),'beide Brand-Rewards kommen vor')}
{fresh();DEV.slot='code10';const set=new Set();for(let i=0;i<300;i++){LOOT.coins=100;set.add(spinSlots().prize.code)}assert.equal(set.size,300,'Codes sind eindeutig')}
console.log('  ✓ Jedes Ergebnis bucht den richtigen Gewinn (Ticket, 10/15/25-%-Codes, Brand-Rewards, Trostpreise), Codes eindeutig');

// ---- Walzen passen immer zum Ergebnis ----
{fresh();const cnt=a=>{const m={};for(const s of a)m[s]=(m[s]||0)+1;return Math.max(...Object.values(m))};
 for(let i=0;i<4000;i++){LOOT.coins=100;const r=spinSlots(),o=SLOT_OUTCOMES.find(x=>x.kind===r.kind);assert.equal(r.reels.length,3);assert(r.reels.every(s=>SLOT_SYMBOLS.includes(s)));
  if(o.sym)assert.deepEqual(r.reels,[o.sym,o.sym,o.sym],r.kind);
  else if(r.kind==='miss')assert.equal(new Set(r.reels).size,3,'Niete = drei verschiedene');
  else assert.equal(cnt(r.reels),2,r.kind+' zeigt ein Paar')}}
console.log('  ✓ Walzen: Treffer = 3 gleiche, Trostpreis = Paar, Niete = 3 verschiedene (4000 Spins)');

// ---- Tickets nicht mehr im Shop ----
for(const n of['buyTicket','canBuyTicket','TICKET_PRICE'])assert.equal(L[n],undefined,n+' gibt es nicht mehr');
assert.equal(shopCount(),SHOP.length+CHAR_SHOP.length,'keine Ticket-Karte im Shop');
console.log('  ✓ Shop: keine Ticket-Karte, kein Ticket-Kauf');

// ---- Golden Ticket: Standard = aus ----
fresh();
assert.equal(GOLDEN.active,false);assert.equal(GOLDEN.maxTotal,0);assert.equal(goldenChance('first'),0);assert.equal(goldenChance('premium'),0);assert.equal(goldenStatus().open,false);
{LOOT.packs=1;const r=openPack(()=>.5,'first',()=>0);assert(!r.some(x=>x.type==='golden'),'Standard: kein Golden Ticket, auch bei bester Zufallszahl');assert.equal(LOOT.golden.length,0)}
console.log('  ✓ Golden Ticket: standardmäßig aus (Kontingent 0)');

// ---- Steuerung: Schalter, Kontingent, Pack-Art, Chance ----
const on=(o={})=>{resetGolden();Object.assign(GOLDEN,{active:true,editions:{first:1,premium:1},maxTotal:99,perPlayer:0},o)};
on({maxTotal:0});assert.equal(goldenStatus().open,false);assert(/Kontingent leer/.test(goldenStatus().why),'Schalter an, aber Kontingent 0 = nichts');
on();assert.equal(goldenStatus().open,true);assert.equal(goldenChance('first'),1);
{LOOT.packs=1;const r=openPack(()=>.5,'first',()=>0);const g=r.filter(x=>x.type==='golden');assert.equal(r.length,3,'Packgröße bleibt 3');assert.equal(g.length,1);assert(/^GOLD-[A-Z2-9]{6}$/.test(g[0].code));assert.equal(g[0].demo,true,'lokal erzeugt = Demo');
 assert.equal(LOOT.golden.length,1);assert.equal(LOOT.golden[0].code,g[0].code);assert.equal(GOLDEN.issued,1);assert.equal(prizeTier(g[0]),4,'Golden Ticket = höchste Wertigkeit')}
assert.equal(JSON.parse(store['hitisop.loot']).golden.length,1,'Golden Ticket im Spielstand');assert.equal(JSON.parse(store['hitisop.drops']).issued,1,'Zähler gespeichert');
// Pack-Art: nur in den gewählten Packs
on({editions:{first:0,premium:1}});{LOOT.packs=2;LOOT.specials=1;const p=openPack(()=>.5,'premium',()=>0);assert(p.special&&p.some(x=>x.type==='golden'),'Premium-Pack: Golden Ticket');
 const f=openPack(()=>.5,'first',()=>0);assert(!f.some(x=>x.type==='golden'),'normales Pack: keins, wenn nicht freigegeben')}
on({editions:{first:1,premium:0}});{LOOT.packs=2;LOOT.specials=1;const p=openPack(()=>.5,'premium',()=>0);assert(!p.some(x=>x.type==='golden'),'Premium nicht freigegeben');const f=openPack(()=>.5,'first',()=>0);assert(f.some(x=>x.type==='golden'))}
// Chance je Pack
on({editions:{first:.25,premium:0}});{LOOT.packs=2;assert(!openPack(()=>.5,'first',seq(.3)).some(x=>x.type==='golden'),'0,3 >= 25 %: nichts');assert(openPack(()=>.5,'first',seq(.2)).some(x=>x.type==='golden'),'0,2 < 25 %: Golden Ticket')}
// ohne Zufallsquelle (Tests/Simulation) nie Zusatz-Drops
on();{LOOT.packs=1;assert(!openPack(()=>.5,'first').some(x=>x.type==='golden'||x.type==='ticket'))}
console.log('  ✓ Steuerung: Schalter, Pack-Art, Chance je Pack, Packgröße bleibt 3, Wertigkeit 4');

// ---- Steuerung: Kontingent und Limit je Spieler ----
on({maxTotal:2});LOOT.golden=[];{for(let i=0;i<4;i++){LOOT.packs=1;openPack(()=>.5,'first',()=>0)}assert.equal(LOOT.golden.length,2,'Kontingent 2: nach dem zweiten ist Schluss');assert.equal(GOLDEN.issued,2);assert(/Kontingent leer \(2\/2\)/.test(goldenStatus().why))}
on({perPlayer:1});LOOT.golden=[];{for(let i=0;i<3;i++){LOOT.packs=1;openPack(()=>.5,'first',()=>0)}assert.equal(LOOT.golden.length,1,'höchstens 1 je Spieler');assert(/pro Spieler/.test(goldenStatus().why))}
on({perPlayer:0});LOOT.golden=[];{for(let i=0;i<3;i++){LOOT.packs=1;openPack(()=>.5,'first',()=>0)}assert.equal(LOOT.golden.length,3,'0 = unbegrenzt')}
// Kontingent wird zur Laufzeit erhöht -> Drops gehen weiter; Schalter aus -> sofort Schluss
GOLDEN.maxTotal=10;{LOOT.packs=1;assert(openPack(()=>.5,'first',()=>0).some(x=>x.type==='golden'))}GOLDEN.active=false;{LOOT.packs=1;assert(!openPack(()=>.5,'first',()=>0).some(x=>x.type==='golden'),'ausgeschaltet')}
console.log('  ✓ Steuerung: Kontingent, Limit je Spieler, Ausschalten wirkt sofort');

// ---- Steuerung: Zeitfenster (Aktivieren und automatisch wieder Deaktivieren) ----
{const t=s=>new Date(s);on({from:'2026-12-24T18:00',until:'2026-12-26T18:00'});
 assert.equal(goldenStatus(t('2026-12-24T17:59')).open,false);assert(/wartet auf Start/.test(goldenStatus(t('2026-12-24T17:59')).why));
 assert.equal(goldenStatus(t('2026-12-24T18:00')).open,true,'ab "from"');assert.equal(goldenStatus(t('2026-12-25T12:00')).open,true);
 assert.equal(goldenStatus(t('2026-12-26T18:01')).open,false);assert(/Zeitfenster vorbei/.test(goldenStatus(t('2026-12-26T18:01')).why),'nach "until" automatisch aus');
 assert.equal(goldenChance('first',t('2026-12-25T12:00')),1);assert.equal(goldenChance('first',t('2027-01-01T00:00')),0);
 on({from:'2026-12-24T18:00'});assert.equal(goldenStatus(t('2030-01-01')).open,true,'nur Start: danach offen');on({until:'2026-12-26T18:00'});assert.equal(goldenStatus(t('2020-01-01')).open,true,'nur Ende: davor offen')}
console.log('  ✓ Steuerung: Zeitfenster (Start/Ende einzeln oder zusammen)');

// ---- Golden Ticket zerstört nichts Wichtiges ----
on();{let bad=0;for(let i=0;i<400;i++){LOOT.golden=[];GOLDEN.issued=0;LOOT.packs=1;const r=openPack(Math.random,'first',()=>0);if(r.length!==3||r.filter(x=>x.type==='golden').length!==1||!r.some(x=>x.type==='card'))bad++}assert.equal(bad,0,'immer 3 Preise, genau 1 Golden Ticket, mindestens 1 Karte')}
on();{LOOT.golden=[];LOOT.packs=1;LOOT.specials=1;LOOT.coins=0;const r=openPack(()=>.99,'premium',()=>0);assert.equal(r.length,DAILY.slots);assert(r.special);assert.equal(r.filter(x=>x.type==='golden').length,1);assert.equal(LOOT.golden.length,1);
 assert.equal(LOOT.coins,r.filter(x=>x.type==='coins').reduce((a,x)=>a+x.n,0),'Coins nur aus den übrigen Plätzen')}
console.log('  ✓ Golden Ticket ersetzt nur Füllplätze: 3 Preise, mindestens 1 Karte, Spezialpack bleibt Spezialpack');

// ---- normale Tickets in Packs ----
fresh();assert(PACK_TICKET.first>0&&PACK_TICKET.first<=.02,'normale Packs: extrem selten');assert.equal(PACK_TICKET.premium,0,'Spezialpacks haben ihre Tickets über DAILY.ticketChance');assert(DAILY.ticketChance<=.2,'Tickets im Spezialpack nicht mehr häufig');
{LOOT.packs=3;const none=openPack(()=>.5,'first',()=>.5);assert(!none.some(x=>x.type==='ticket')&&LOOT.tickets===0,'meist kein Ticket');
 const hit=openPack(()=>.5,'first',()=>PACK_TICKET.first/2);assert.equal(hit.length,3);assert.equal(hit.filter(x=>x.type==='ticket').length,1);assert.equal(LOOT.tickets,1,'Ticket gutgeschrieben');assert.equal(JSON.parse(store['hitisop.loot']).tickets,1);
 DEV.packTicket=true;const forced=openPack(()=>.5,'first',()=>.99);assert.equal(forced.filter(x=>x.type==='ticket').length,1,'Demo-Schalter: immer ein Ticket');assert.equal(LOOT.tickets,2)}
{DEV.packTicket=true;LOOT.packs=1;LOOT.specials=1;const p=openPack(()=>.99,'premium',()=>.99);assert(!p.some(x=>x.type==='ticket'),'Spezialpacks bekommen den Zusatz nicht (eigene Ticket-Chance)')}
on();DEV.packTicket=true;{LOOT.golden=[];LOOT.packs=1;LOOT.tickets=0;const r=openPack(()=>.5,'first',()=>0);assert.equal(r.filter(x=>x.type==='golden').length,1);assert.equal(r.filter(x=>x.type==='ticket').length,1,'beides zugleich, das Ticket ersetzt das Golden Ticket nie');assert.equal(r.length,3)}
console.log('  ✓ Normale Tickets: extrem selten in normalen Packs, Demo-Schalter, Golden Ticket bleibt erhalten');

// ---- Anzeige ----
{const{prizeFace}=await import('../src/render/lootui.js');const f=prizeFace({type:'golden',code:'GOLD-ABC234',demo:true}),f2=prizeFace({type:'golden',code:'GOLD-ABC234'});
 assert.equal(f.t1,'GOLDEN TICKET');assert.equal(f.t2,'T-SHIRT');assert(/DEMO/.test(f.t3)&&!/DEMO/.test(f2.t3),'Demo-Codes sind gekennzeichnet');assert(/keine Verlosung/.test(f2.t3));assert.equal(prizeFace({type:'ticket',n:1}).t1,'LOS-TICKET')}
console.log('  ✓ Anzeige: Golden-Ticket-Karte (Demo gekennzeichnet)');

// ---- Persistenz + beschädigter Speicher ----
fresh();on({active:true,editions:{first:.4,premium:.1},from:'2026-12-24T18:00',until:'2026-12-26T18:00',maxTotal:7,perPlayer:2,issued:3});L.saveDrops();goldenGive();L.saveLoot();
{const m=await import('../src/core/loot.js?neustart');assert.deepEqual(m.GOLDEN,{...GOLDEN},'Steuerung überlebt den Neustart');assert.equal(m.LOOT.golden.length,1);assert.equal(m.GOLDEN.issued,4)}
store['hitisop.drops']=JSON.stringify({active:'ja',editions:{first:7,premium:-3},from:'quatsch',until:5,maxTotal:-9,perPlayer:1e9,issued:'x'});store['hitisop.loot']=JSON.stringify({golden:[{code:'GOLD-AAAAAA'},'x',null,{code:5}]});
{const m=await import('../src/core/loot.js?kaputt');assert.equal(m.GOLDEN.active,false,'nur echtes true schaltet ein');assert.deepEqual(m.GOLDEN.editions,{first:1,premium:0},'Chancen auf 0..1 begrenzt');assert.equal(m.GOLDEN.from,'');assert.equal(m.GOLDEN.until,'');assert.equal(m.GOLDEN.maxTotal,0);assert.equal(m.GOLDEN.perPlayer,999);assert.equal(m.GOLDEN.issued,0);assert.equal(m.LOOT.golden.length,1,'kaputte Golden-Einträge fallen weg')}
delete store['hitisop.drops'];{const m=await import('../src/core/loot.js?leer');assert.equal(m.GOLDEN.active,false);assert.equal(m.GOLDEN.maxTotal,0)}
console.log('  ✓ Persistenz: Steuerung bleibt erhalten, beschädigter/fehlender Speicher fällt auf "aus"');

// ---- Entwicklerkonsole: Demo unkompliziert testen ----
{const{registerDevCommands}=await import('../src/core/devcmds.js');const cmds={};registerDevCommands({add:(n,d,fn)=>{cmds[n]=fn}},{game:{},arcade:{}});fresh();
 for(const n of['golden','slot','packticket','give'])assert.equal(typeof cmds[n],'function',n);
 assert(/AUS/.test(cmds.golden([])),'status ohne Angabe');
 assert(/AN\./.test(cmds.golden(['on'])));assert(/Kontingent leer/.test(cmds.golden(['status'])),'an, aber Kontingent 0');
 cmds.golden(['max','3']);cmds.golden(['chance','first','100']);assert.equal(GOLDEN.editions.first,1);assert(/DROPT GERADE/.test(cmds.golden(['status'])));
 cmds.golden(['chance','premium','25']);assert.equal(GOLDEN.editions.premium,.25);cmds.golden(['player','2']);assert.equal(GOLDEN.perPlayer,2);
 cmds.golden(['from','2026-12-24T18:00']);assert.equal(GOLDEN.from,'2026-12-24T18:00');cmds.golden(['until','2026-12-26T18:00']);cmds.golden(['from','-']);assert.equal(GOLDEN.from,'');
 assert.throws(()=>cmds.golden(['chance','first','150']),/Benutzung/);assert.throws(()=>cmds.golden(['chance','mega','5']),/Pack-Art/);assert.throws(()=>cmds.golden(['from','quatsch']),/Zeit/);assert.throws(()=>cmds.golden(['max','-4']),/Benutzung/);assert.throws(()=>cmds.golden(['kaboom']),/Benutzung/);
 assert.equal(JSON.parse(store['hitisop.drops']).maxTotal,3,'Konsole speichert die Steuerung');
 cmds.golden(['off']);assert.equal(GOLDEN.active,false);
 cmds.golden(['test']);assert.deepEqual([GOLDEN.active,GOLDEN.editions.first,GOLDEN.editions.premium,GOLDEN.perPlayer],[true,1,1,0]);LOOT.packs=1;assert(openPack(()=>.5,'first',()=>0).some(x=>x.type==='golden'),'test: jedes Pack enthält ein Golden Ticket');
 assert(/Golden Ticket vergeben/.test(cmds.golden(['give']))&&LOOT.golden.length===2);
 cmds.golden(['reset']);assert.deepEqual([GOLDEN.active,GOLDEN.maxTotal,GOLDEN.issued,LOOT.golden.length],[false,0,0,0]);
 assert(/Ergebnisse:/.test(cmds.slot([])));cmds.slot(['ticket']);assert.equal(DEV.slot,'ticket');LOOT.coins=100;assert.equal(spinSlots().kind,'ticket');assert.throws(()=>cmds.slot(['quatsch']),/Unbekannt/);cmds.slot(['zufall']);assert.equal(DEV.slot,null);
 cmds.packticket(['an']);assert.equal(DEV.packTicket,true);cmds.packticket(['aus']);assert.equal(DEV.packTicket,false);assert.throws(()=>cmds.packticket(['vielleicht']),/Benutzung/);
 LOOT.tickets=0;LOOT.specials=0;LOOT.packs=0;cmds.give(['ticket','3']);assert.equal(LOOT.tickets,3);cmds.give(['special','2']);assert.equal(LOOT.specials,2);assert.equal(LOOT.packs,2);cmds.give(['coins','500']);assert.equal(LOOT.coins,500)}
console.log('  ✓ Dev-Konsole: golden (on/off/test/status/chance/max/player/from/until/give/reset), slot, packticket, give ticket|special');
// ---- Demo-Hinweis (keine echten Verlosungen bis zum offiziellen Release) ----
{const{DEMO_MODE}=L;assert.equal(DEMO_MODE,true,'Demo-Hinweis ist an (zum Release in loot.js auf false)');
 const{drawDemoNotice,DEMO_TEXT}=await import('../src/render/demonotice.js');assert.match(DEMO_TEXT,/DEMO/);assert.match(DEMO_TEXT,/KEINE ECHTEN VERLOSUNGEN/);assert.match(DEMO_TEXT,/OFFIZIELLEN RELEASE/);
 const mk=()=>new Proxy(function(){},{get:(t,k)=>k==='canvas'?{width:960,height:540}:k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):()=>{},set:()=>true,apply:()=>undefined});
 const texts=[],hud=new Proxy({},{get:(t,k)=>k==='txt'?(g,s)=>texts.push(s):()=>{}});
 assert.equal(drawDemoNotice(mk(),hud,480,120),true);assert.ok(texts.includes(DEMO_TEXT),'Hinweistext wird gezeichnet');
 const S=await import('../src/render/slotui.js');texts.length=0;LOOT.coins=500;const u={t:1};assert.ok(S.slotBegin(u));S.drawSlots(mk(),hud,u);assert.ok(texts.includes(DEMO_TEXT),'Hinweis erscheint auf der Slotmaschine (auch während des Spins)');
 texts.length=0;S.drawSlots(mk(),hud,{t:2});assert.ok(texts.includes(DEMO_TEXT),'und im Ruhezustand')}
console.log('  ✓ Demo-Hinweis: leuchtende Plakette an der Slotmaschine, zentral abschaltbar (DEMO_MODE)');
// ---- Walzen zeigen am Ende GENAU das Ergebnis (Regression: früher war die Endposition je Walze um i verschoben -> bei "KORVUS x3" erschienen drei verschiedene Figuren) ----
{const S=await import('../src/render/slotui.js');
 for(const id of SLOT_SYMBOLS)assert.equal(S.symbolAt(S.reelTarget(id)),id,'Endposition zeigt '+id);
 for(let i=0;i<3;i++)for(const id of SLOT_SYMBOLS)assert.equal(S.symbolAt(S.reelTarget(id)),id,'Walze '+i+' / '+id+': keine Verschiebung je Walze');
 const run=kind=>{DEV.slot=kind;LOOT.coins=500;const u={t:1};assert.ok(S.slotBegin(u));const centers=[];let alpha=1;
  const g=new Proxy(function(){},{get:(t,k)=>k==='canvas'?{width:960,height:540}:k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):()=>{},set:(t,k,v)=>{if(k==='globalAlpha')alpha=v;return true},apply:()=>undefined});
  const hud=new Proxy({},{get:(t,k)=>k==='txt'?(gg,s,x,y,size)=>{if(size===8&&alpha===1)centers.push({s,x})}:()=>{}});
  const real=performance.now;let off=0;performance.now=()=>real.call(performance)+off;try{S.drawSlots(g,hud,u);off=6000;centers.length=0;S.drawSlots(g,hud,u)}finally{performance.now=real}
  return{r:u.slot.outcome,names:centers.sort((a,b)=>a.x-b.x).map(c=>c.s)}};
 const nameOf={};
 for(const[kind,id]of[['ticket','tiger'],['code25','anubis'],['code15','kitsune'],['code10','st3g0'],['brand','rabe']]){const o=run(kind);assert.equal(o.names.length,3,kind+': drei mittlere Felder gezeichnet');assert.deepEqual(o.r.reels,[id,id,id]);assert.equal(new Set(o.names).size,1,kind+': alle drei Walzen zeigen dasselbe Symbol ('+o.names+')');nameOf[id]=o.names[0]}
 assert.equal(new Set(Object.values(nameOf)).size,5,'fünf verschiedene Symbole');
 for(const kind of['pack','coins','small','miss'])for(let n=0;n<25;n++){const o=run(kind);assert.deepEqual(o.names,o.r.reels.map(id=>nameOf[id]),kind+': die Walzen zeigen genau '+o.r.reels)}
 DEV.slot=null}
console.log('  ✓ Walzen zeigen am Ende exakt das Ergebnis (drei Treffer-Symbole bei Treffern, Paar/Niete passend) – Regression gegen den alten Versatz');
console.log('Win-System-Tests bestanden');
