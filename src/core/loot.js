import{CHARACTERS,ROSTER,unlockChar}from'./characters.js';
import{isItem}from'./items.js';
import{loadUnlocks}from'./unlocks.js';


import{SKINS,skinName}from'../render/skins.js';
// Beute: Booster-Packs (fallen im Story-Modus aus Gegnern), Coins (für einen späteren Shop), Sammelkarten, freischaltbare Skins.
// Alles im Browser gespeichert (localStorage 'hitisop.loot'). Rein logisch -> headless testbar.
export const KEY='hitisop.loot';
export const RARITY=[{n:'GEWÖHNLICH',c:'#b8c0e0'},{n:'SELTEN',c:'#5fd0ff'},{n:'EPISCH',c:'#ffb02e'}];
// r = Seltenheit (Index in RARITY). Neue Karten: hier eintragen.
export const CARDS=[
 {id:'larve',name:'Schwarm-Larve',r:0,txt:'Klein, aber hungrig.'},{id:'spaeher',name:'Mantis-Späher',r:0,txt:'Immer zuerst da.'},
 {id:'krieger',name:'Mantis-Krieger',r:0,txt:'Springt von allen Seiten.'},{id:'drink',s:'DRINK',name:'Energiedrink',r:0,txt:'Heilt 25 % Leben. Story: Taste 1.'},{id:'wirbel',name:'Wirbel-Angriff',r:1,txt:'Trifft auch hinter ihm.'},
 {id:'tiger',name:'H!T',r:1,txt:'Wilder Brawler.'},{id:'st3g0',name:'ST3-G0',r:1,txt:'Panzer-Echse.'},{id:'kitsune',name:'KITSUNE',r:1,txt:'Neunschwanz-Fuchs.'},
 {id:'alpha',name:'Alpha-Mantis',r:2,txt:'Anführer des Schwarms.'},{id:'anubis',name:'ANUBIS',r:2,txt:'Wächter der Unterwelt.'},{id:'koenigin',name:'Schwarm-Königin',r:2,txt:'Niemand hat sie je gesehen.'},
 {id:'sichel',name:'Schattensichel',r:1,txt:'Ein violetter Bogen aus Nacht.'},{id:'schwarm',name:'Rabenschwarm',r:1,txt:'Hyper: Der Schwarm stürmt vor.'},
 {id:'blutrausch',name:'Blutrausch',r:1,txt:'Klauenhagel mit beiden Händen.'},{id:'blitz',name:'Blitz-Kamehameha',r:1,txt:'Hyper: Ein Blitz, ein Strahl.'},
 {id:'korvus',name:'KORVUS',r:2,txt:'Rabenfürst mit Sichel.'},{id:'cyberdemon',name:'A1LIEN',r:2,txt:'Glühende Klauen aus der Tiefe.'},
 {id:'elixir',s:'ELIXIR',name:'Schattenelixier',r:1,txt:'Heilt 70 % Leben. Story: Taste 2.'},{id:'crystal',s:'KRISTALL',name:'Hyper-Kristall',r:1,txt:'+100 Hyper-Meter. Story: Taste 3.'},
 // --- Attacken-, Hyper- und Siegerposen-Karten (Bilder: tools/make-cards.py) ---
 {id:'tigerklaue',name:'Tigerklaue',r:1,txt:'Special: Aufwärtshaken mit Wirbel.'},{id:'flugtritt',name:'Flugtritt',r:0,txt:'Der Tritt kommt aus der Luft.'},
 {id:'siegesbruell',name:'Siegesbrüller',r:1,txt:'H!T brüllt nach dem K.O.'},{id:'blitzladung',name:'Blitz-Ladung',r:1,txt:'Hyper: Die Energie sammelt sich.'},
 {id:'tiger_sieg',name:'H!T: Siegerpose',r:2,txt:'Muskeln raus, Runde vorbei.'},
 {id:'feueratem',name:'Feuer-Atem',r:1,txt:'Special: ST3-G0 speit Feuer.'},{id:'drachenuppercut',name:'Drachen-Uppercut',r:1,txt:'Aufwärtshaken mit Staubwolke.'},
 {id:'klauenhieb',name:'Klauenhieb',r:0,txt:'Schwerer Schlag der Panzer-Echse.'},{id:'drachenfluegel',name:'Drachenflügel',r:2,txt:'ST3-G0: Siegerpose in Jade-Licht.'},
 {id:'fuchsfeuer',name:'Fuchsfeuer',r:1,txt:'Special: Eine Welle aus Fuchsfeuer.'},{id:'neunschwanz',name:'Neunschwanz-Inferno',r:2,txt:'Hyper: Alle neun Schwänze lodern.'},
 {id:'meditation',name:'Meditation der Neun',r:1,txt:'KITSUNE: Siegerpose im Schneidersitz.'},{id:'fuchssprung',name:'Fuchs-Sprungtritt',r:0,txt:'Schnell wie ein Blitz.'},
 {id:'fuchshieb',name:'Fuchshieb',r:0,txt:'Schwerer Schlag mit Schwung.'},
 {id:'seelenwelle',name:'Seelenwelle',r:1,txt:'Special: ANUBIS schickt eine Welle.'},{id:'goldsichel',name:'Goldene Sichel',r:1,txt:'Ein Schwung mit goldener Spur.'},
 {id:'goldtritt',name:'Goldtritt',r:0,txt:'Hoher Tritt mit Goldspur.'},{id:'schakalblock',name:'Schakal-Block',r:0,txt:'Nichts kommt an der Wache vorbei.'},
 {id:'rabendornen',name:'Raben-Dornen',r:1,txt:'Hyper: Dornen aus Nacht am Boden.'},{id:'korvus_sieg',name:'KORVUS: Siegerpose',r:2,txt:'Brüllen und Power-Pose.'},
 {id:'fluegelsprung',name:'Flügelsprung',r:1,txt:'Violette Flügel, weit gespreizt.'},
 {id:'klauenwelle',name:'Klauenwelle',r:1,txt:'Special: Rote Welle aus Klauen.'},{id:'gegenhand',name:'Gegenhand-Hieb',r:1,txt:'Der zweite Hieb sitzt härter.'},
 {id:'daemonenatem',name:'Atem des Kerns',r:0,txt:'Er atmet. Das reicht.'}];
// Reihenfolge im Reward Vault (Sammlung + Tausch-Modus): nach Figur gruppiert. Je Figur zuerst die Charakterkarte, dann Normals, Specials, Hypers, Siegerpose
// (Figur = Sprite-Ordner der Karte in tools/make-cards.py). Danach Karten ohne Eintrag, ganz hinten die Sonderitems. Neue Karte: id hier an der passenden Stelle eintragen.
export const CARD_ORDER=[
 'tiger','wirbel','flugtritt','tigerklaue','blitz','blitzladung','siegesbruell','tiger_sieg',                         // H!T
 'st3g0','klauenhieb','drachenuppercut','feueratem','drachenfluegel',                                                 // ST3-G0
 'kitsune','fuchshieb','fuchssprung','fuchsfeuer','neunschwanz','meditation',                                         // KITSUNE
 'anubis','goldtritt','schakalblock','goldsichel','seelenwelle',                                                      // ANUBIS
 'korvus','fluegelsprung','sichel','schwarm','rabendornen','korvus_sieg',                                             // KORVUS
 'cyberdemon','gegenhand','blutrausch','klauenwelle','daemonenatem',                                                  // A1LIEN
 'larve','spaeher','krieger','alpha','koenigin'];                                                                     // Mantis-Schwarm
{const rank=c=>{const i=CARD_ORDER.indexOf(c.id);return i>=0?i:isItem(c.id)?2e6:1e6};CARDS.sort((a,b)=>rank(a)-rank(b))}   // stabil: Karten mit gleichem Rang behalten ihre Reihenfolge; Sammlung speichert nach id, die Sortierung ändert keinen Spielstand
export const SKIN_POOL=[];for(const id of['tiger','st3g0','kitsune','leon'])for(const k of[1,2,3])SKIN_POOL.push([id,k]);   // Zu Beginn hat jede Figur nur Farbe 0; alle weiteren Farben kommen nur aus Boostern
export const STAGE_NAMES=['NEON CITY','CRIMSON TEMPLE','TOXIC DOCKS','LABYRINTH','START'];   // Reihenfolge wie THEMES in render/stage.js; Stage 0 ist frei, alle weiteren kommen nur aus Boostern
export const STAGE_POOL=[1,2,3];
export const LOOT={packs:0,coins:0,cards:{},skins:{},stages:[],items:{},specials:0,tickets:0,codes:[],golden:[],chatDay:'',abilities:{}};   // abilities = im Story-Modus freigeschaltete Fähigkeiten (id -> true, siehe ABILITIES)   // items = benutzbare Sonderitems im Beutel (Anzahl je id, siehe core/items.js); codes = Rabattmarken für kawaii clothes
try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&typeof d==='object'){Object.assign(LOOT,{packs:d.packs|0,coins:d.coins|0,cards:d.cards||{},skins:d.skins||{},stages:Array.isArray(d.stages)?d.stages:[],specials:Math.min(d.specials|0,d.packs|0),tickets:d.tickets|0,codes:Array.isArray(d.codes)?d.codes:[],golden:Array.isArray(d.golden)?d.golden.filter(x=>x&&typeof x.code==='string').slice(0,50):[],chatDay:typeof d.chatDay==='string'?d.chatDay:'',abilities:d.abilities&&typeof d.abilities==='object'?d.abilities:{}});
 if(d.items&&typeof d.items==='object')LOOT.items=d.items;else for(const id of Object.keys(LOOT.cards))if(isItem(id))LOOT.items[id]=LOOT.cards[id]|0}}catch(e){}   // alter Spielstand ohne Beutel: schon gesammelte Item-Karten werden zu benutzbaren Items
export const saveLoot=()=>{try{localStorage.setItem(KEY,JSON.stringify(LOOT))}catch(e){}};
export const ownsSkin=(id,k)=>k<1||(LOOT.skins[id]||[]).includes(k);   // nur Skin 0 ist frei
export const FREE_STAGES=[0,4];   // NEON CITY und START (Bild vom Startbildschirm) sind von Anfang an frei, die übrigen (STAGE_POOL) kommen aus Boostern
export const ownsStage=i=>FREE_STAGES.includes(i)||LOOT.stages.includes(i);
export const ownedStages=n=>{const a=[];for(let i=0;i<n;i++)if(ownsStage(i))a.push(i);return a.length?a:[0]};
export const unlockAll=()=>{for(const[id,k]of SKIN_POOL)if(!ownsSkin(id,k))(LOOT.skins[id]=LOOT.skins[id]||[]).push(k);for(const i of STAGE_POOL)if(!ownsStage(i))LOOT.stages.push(i);saveLoot()};   // Test/Debug
export const itemCount=id=>LOOT.items[id]|0;
export const addItem=(id,n=1)=>{if(!isItem(id))return false;LOOT.items[id]=itemCount(id)+n;saveLoot();return true};
export const takeItem=id=>{if(itemCount(id)<1)return false;LOOT.items[id]--;saveLoot();return true};   // genau ein Stück verbrauchen; leer -> false, nichts passiert
export const addPack=(n=1)=>{LOOT.packs+=n;saveLoot()};
// ---- Tickets (Special Events & Verlosungen): NICHT mehr im Shop kaufbar. Quellen: Slotmaschine (Hauptgewinn), Bosse, Spezial-Booster, extrem selten normale Booster ----
export const BOSS_TICKET_CHANCE=.5;   // Story-Boss besiegt: Wahrscheinlichkeit auf 1 Ticket
export const addTicket=(n=1)=>{LOOT.tickets+=n;saveLoot()};
export const addSpecialPack=(n=1)=>{LOOT.packs+=n;LOOT.specials+=n;saveLoot()};   // Spezialbooster = wie Korvus' Tagespack (wird zuerst geöffnet)
// ---- Fähigkeiten (Story-Modus, Metroidvania): werden durch Aufgaben freigeschaltet und bleiben im Spielstand. icon = Datei in assets/tiles (window.__TILES__) ----
export const ABILITIES={doublejump:{id:'doublejump',name:'DOPPELSPRUNG',txt:'Ein zusätzlicher Luftsprung',icon:'icon_doublejump',bonusAJ:1},dash:{id:'dash',name:'DASH',icon:'icon_dash'},wallclimb:{id:'wallclimb',name:'WANDKLETTERN',icon:'icon_wallclimb'},slam:{id:'slam',name:'BODEN-SLAM',icon:'icon_slam'}};
export const hasAbility=id=>!!LOOT.abilities[id];
export const unlockAbility=id=>{if(!ABILITIES[id]||hasAbility(id))return false;LOOT.abilities[id]=true;saveLoot();return true};   // true = gerade neu freigeschaltet
export const abilityBonusAJ=()=>hasAbility('doublejump')?ABILITIES.doublejump.bonusAJ:0;
// ---- KORVUS-Spezialpack (Story: Plaudern mit dem Schwarzmarkthändler) ----
// Einmal pro Kalendertag (lokale Zeit) würfelt Korvus beim ersten Plaudern: mit Wahrscheinlichkeit DAILY.chance schenkt er ein Spezialpack. Der Tag ist danach verbraucht, auch ohne Treffer.
// Das Spezialpack liegt wie jeder Booster in LOOT.packs (Zähler, Anzeigen und „Booster öffnen“ bleiben gleich); LOOT.specials zählt, wie viele davon Spezialpacks sind (Teilmenge von packs) – diese werden zuerst geöffnet.
// Inhalt: DAILY.slots Preise, jeder entweder eine große Menge Coins (coinMin..coinMax) oder ein Los-Ticket für Verlosungen (Wahrscheinlichkeit ticketChance). Tickets liegen in LOOT.tickets (gespeichert).
// >>> WERTE HIER ÄNDERN <<< (zum Vergleich: ein normaler Booster bringt ca. 35-40 Coins und kostet 100)
export const DAILY={chance:.5,slots:3,ticketChance:.1,coinMin:60,coinMax:140};
export const DEV={noLimit:false,force:null,slot:null,packTicket:false};   // nur Entwicklerkonsole (Befehl daily), gilt bis zum Neuladen: noLimit = Tageslimit aus · force = 'win' | 'miss' erzwingt das Ergebnis · slot = Slot-Ergebnis erzwingen (kind aus SLOT_OUTCOMES) · packTicket = normale Booster enthalten ein Ticket
export const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const dailyAvailable=(now=new Date())=>DEV.noLimit||LOOT.chatDay!==dayKey(now);
// Tageswurf: 'already' = heute schon gewürfelt (nichts passiert) · 'won' = Spezialpack erhalten · 'miss' = heute kein Glück. Sofort gespeichert.
export function rollDailyChat(rnd=Math.random,now=new Date()){if(!dailyAvailable(now))return'already';LOOT.chatDay=dayKey(now);
 const won=DEV.force==='win'?true:DEV.force==='miss'?false:rnd()<DAILY.chance;if(won){LOOT.packs++;LOOT.specials++}saveLoot();return won?'won':'miss'}
// Würfel-Animation beim Plaudern (render/storyhud.js drawDie): ein W20. Die obersten Zahlen gewinnen (Anzahl = Chance x 20, mindestens 1); die gezeigte Zahl passt immer zum schon gewürfelten Ergebnis.
export const DIE=20;
export const dieWins=()=>Math.max(1,Math.min(DIE-1,Math.round(DAILY.chance*DIE)));
export const dieValue=(won,rnd=Math.random)=>{const w=dieWins(),lo=DIE-w+1;return won?lo+Math.floor(rnd()*w):1+Math.floor(rnd()*(lo-1))};
export const spendTickets=(n=1)=>{if(!(n>=1)||LOOT.tickets<n)return false;LOOT.tickets-=n;saveLoot();return true};   // für Slotmaschine und Verlosungen: Tickets abgeben (false = nicht genug, nichts passiert)

// ---- Slotmaschine (Reward Vault): 100 Coins pro Spin, keine Tickets mehr als Einsatz. Kämpferbilder als Symbole ----
// Das Ergebnis wird ZUERST aus SLOT_OUTCOMES gezogen (w = Gewicht in Promille, Summe 1000), die Walzen zeigen es danach passend an (Treffer = 3 gleiche, Trostpreis = Paar, Niete = 3 verschiedene).
// Hauptgewinn: normales Ticket (Special Events & Verlosungen). Weitere Gewinne: 10 / 15 / 25 %-Rabattcodes und Brand-Rewards; dazu kleine Trostpreise (Booster, Coins).
// >>> WERTE HIER ÄNDERN <<< (Server: reward_config 'slot_outcomes' / 'slot_cost' / 'brand_rewards' – tests/sql-rewards.test.mjs gleicht beides ab)
export const SLOT_SYMBOLS=['tiger','st3g0','kitsune','anubis','rabe'];   // rabe = KORVUS
export const SLOT_COST=100;   // Coins pro Spin
export const DEMO_MODE=true;   // Demo-Hinweis „keine echten Verlosungen bis zum offiziellen Release“ (leuchtet an der Slotmaschine). Zum Release auf false stellen.
export const SLOT_OUTCOMES=[
 {kind:'ticket',w:20,sym:'tiger',prize:{tickets:1}},      // H!T x3 = Hauptgewinn (2,0 %)
 {kind:'code25',w:5,sym:'anubis',prize:{percent:25}},     // 0,5 %
 {kind:'code15',w:15,sym:'kitsune',prize:{percent:15}},   // 1,5 %
 {kind:'code10',w:40,sym:'st3g0',prize:{percent:10}},     // 4,0 %
 {kind:'brand',w:30,sym:'rabe',prize:{brand:1}},          // 3,0 % Brand-Reward (zufällig aus BRAND_REWARDS)
 {kind:'pack',w:100,prize:{packs:1}},                     // 10 % Trostpreis: 1 Booster
 {kind:'coins',w:60,prize:{coins:150}},                   // 6 % Trostpreis: 150 Coins
 {kind:'small',w:150,prize:{coins:50}},                   // 15 % Trostpreis: 50 Coins
 {kind:'miss',w:580,prize:{}}];                           // 58 % Niete
// Brand-Rewards = Gewinne der Marke (Code für den kawaii-clothes-Shop). Neuen Eintrag ergänzen: id, Anzeigetext, Code-Präfix (3-12 Großbuchstaben, nicht GOLD/KAWAII – das prüft auch der Server).
export const BRAND_REWARDS=[{id:'ship',label:'GRATIS-VERSAND',prefix:'SHIP'},{id:'sticker',label:'STICKER-SET',prefix:'STICKER'}];
export const SLOT_BONUS=[   // KORVUS-Bonusspiel (aktuell von keinem Ergebnis ausgelöst, Oberfläche bleibt erhalten)
 {label:'5 BOOSTER',packs:5,coins:0,percent:0},
 {label:'400 COINS',packs:0,coins:400,percent:0},
 {label:'20 % RABATT',packs:1,coins:100,percent:20},
];
const CODE_ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rand6=(rnd=Math.random)=>{let c='';for(let i=0;i<6;i++)c+=CODE_ALPHA[Math.floor(rnd()*CODE_ALPHA.length)];return c};
export const slotCode=(percent,prefix)=>(prefix||'KAWAII'+percent)+'-'+rand6();
const slotGrant=(r)=>{if(!r)return;if(r.packs)addPack(r.packs);if(r.coins)LOOT.coins+=r.coins;if(r.tickets)LOOT.tickets+=r.tickets;
 if(r.percent){r.code=slotCode(r.percent);LOOT.codes.push({code:r.code,percent:r.percent,at:Date.now()})}
 else if(r.brand&&r.prefix){r.code=slotCode(0,r.prefix);LOOT.codes.push({code:r.code,percent:0,kind:'brand',label:r.label,at:Date.now()})}
 saveLoot()};
export function pickOutcome(rnd=Math.random){const tot=SLOT_OUTCOMES.reduce((a,o)=>a+o.w,0);let x=Math.floor(rnd()*tot);for(const o of SLOT_OUTCOMES){if(x<o.w)return o;x-=o.w}return SLOT_OUTCOMES[SLOT_OUTCOMES.length-1]}
const pickOf=(a,rnd)=>a[Math.floor(rnd()*a.length)];
export function slotReelsFor(o,rnd=Math.random){
 if(o.sym)return[o.sym,o.sym,o.sym];
 if(o.kind==='miss'){const a=SLOT_SYMBOLS.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,3)}   // drei verschiedene
 const s=pickOf(SLOT_SYMBOLS.filter(x=>x!=='tiger'),rnd),t=pickOf(SLOT_SYMBOLS.filter(x=>x!==s),rnd),r=[s,s,s];r[Math.floor(rnd()*3)]=t;return r}   // Paar: zwei gleiche + ein anderes
// Ein Spin kostet SLOT_COST Coins. Gibt {reels,kind,prize,bonus,cost} zurück; null = zu wenig Coins (nichts wird abgebucht). Gewinne werden sofort gutgeschrieben.
// Hinweis: Tickets/Codes sind Gewinne mit Außenwert – im Online-Betrieb vergibt sie der Server (spin_slots); dieser lokale Weg ist für Demo/Offline.
export function spinSlots(rnd=Math.random){if(LOOT.coins<SLOT_COST)return null;LOOT.coins-=SLOT_COST;
 const o=(DEV.slot&&SLOT_OUTCOMES.find(x=>x.kind===DEV.slot))||pickOutcome(rnd),reels=slotReelsFor(o,rnd),prize={...o.prize};
 if(prize.brand){const b=pickOf(BRAND_REWARDS,rnd);prize.brand=b.id;prize.label=b.label;prize.prefix=b.prefix}
 slotGrant(prize);saveLoot();return{reels,kind:o.kind,prize,bonus:false,cost:SLOT_COST}}
// KORVUS-Bonusspiel: eine der drei Karten wählen, Gewinn sofort gutschreiben.
export function slotClaimBonus(i,rnd=Math.random){const p=SLOT_BONUS[i|0];if(!p)return null;const q={...p};slotGrant(q);saveLoot();return q}

// ---- Zusatz-Drops in Boostern: normales Ticket + GOLDEN TICKET ----
// Normales Ticket: Spezial-Booster enthalten es über DAILY.ticketChance je Platz, normale Booster nur extrem selten (PACK_TICKET.first = Chance je geöffnetem Pack).
// Golden Ticket = direkt ein T-Shirt, ohne Verlosung. Die Drops steuerst NUR DU über GOLDEN (Standard: alles aus, Kontingent 0):
//   active    Hauptschalter (an/aus)
//   editions  in welchen Packs er erscheinen kann + Chance je Pack (0..1): first = normale Packs, premium = Spezial-/Premium-Packs
//   from/until  optionales Zeitfenster (ISO-Zeit, z. B. '2026-12-24T18:00'): vor "from" und nach "until" fällt nichts, leer = ohne Grenze
//   maxTotal  Kontingent: höchstens so viele Golden Tickets werden überhaupt vergeben (0 = keins); issued = schon vergeben
//   perPlayer höchstens so viele je Spieler (0 = unbegrenzt)
// Gespeichert in 'hitisop.drops' (nur Demo/Offline). Im Online-Betrieb gilt dieselbe Form als reward_config 'golden' auf dem Server (admin_set_config) – nur der Server vergibt dann echte Golden Tickets.
export const PACK_TICKET={first:.005,premium:0};
export const GOLDEN={active:false,editions:{first:0,premium:0},from:'',until:'',maxTotal:0,perPlayer:1,issued:0};
export const DROPS_KEY='hitisop.drops';
const clamp01=v=>Math.max(0,Math.min(1,+v||0)),natN=(v,m)=>Math.max(0,Math.min(m,Math.floor(+v)||0)),isoOk=v=>typeof v==='string'&&v&&!isNaN(Date.parse(v))?v.slice(0,40):'';
try{const d=JSON.parse(localStorage.getItem(DROPS_KEY)||'null');if(d&&typeof d==='object'){const e=d.editions||{};Object.assign(GOLDEN,{active:d.active===true,editions:{first:clamp01(e.first),premium:clamp01(e.premium)},from:isoOk(d.from),until:isoOk(d.until),maxTotal:natN(d.maxTotal,99999),perPlayer:natN(d.perPlayer,999),issued:natN(d.issued,99999)})}}catch(e){}
export const saveDrops=()=>{try{localStorage.setItem(DROPS_KEY,JSON.stringify(GOLDEN))}catch(e){}};
// Status für Anzeige/Konsole: open = darf gerade droppen; why = Grund, wenn nicht
export function goldenStatus(now=new Date()){const t=+now;
 if(!GOLDEN.active)return{open:false,why:'AUS'};
 if(GOLDEN.from&&t<Date.parse(GOLDEN.from))return{open:false,why:'wartet auf Start ('+GOLDEN.from+')'};
 if(GOLDEN.until&&t>Date.parse(GOLDEN.until))return{open:false,why:'Zeitfenster vorbei ('+GOLDEN.until+')'};
 if(GOLDEN.issued>=GOLDEN.maxTotal)return{open:false,why:'Kontingent leer ('+GOLDEN.issued+'/'+GOLDEN.maxTotal+')'};
 if(GOLDEN.perPlayer>0&&LOOT.golden.length>=GOLDEN.perPlayer)return{open:false,why:'Limit pro Spieler erreicht ('+GOLDEN.perPlayer+')'};
 return{open:true,why:''}}
export const goldenChance=(ed,now=new Date())=>goldenStatus(now).open?clamp01((GOLDEN.editions||{})[ed]):0;
// Belohnung hinzufügen: ersetzt bevorzugt einen Coin-Platz (dann ein Ticket, dann eine doppelte Karte) – seltene Funde und die einzige Karte bleiben erhalten; die Packgröße bleibt 3
function dropInto(out,r){const cards=()=>out.filter(x=>x.type==='card').length;let i=-1;
 for(let k=out.length-1;k>=0&&i<0;k--)if(out[k].type==='coins')i=k;
 for(let k=out.length-1;k>=0&&i<0;k--)if(out[k].type==='ticket')i=k;
 for(let k=out.length-1;k>=0&&i<0;k--)if(out[k].type==='card'&&!out[k].isNew&&cards()>1)i=k;
 for(let k=out.length-1;k>=0&&i<0;k--)if(out[k].type!=='golden'&&!(out[k].type==='card'&&cards()<2))i=k;
 if(i>=0)out[i]=r;return i>=0}
// xr = Zufallsquelle für Zusatz-Drops; ohne Angabe keine (Tests/Simulation). ed = 'first' | 'premium'.
function packExtras(out,ed,xr){if(typeof xr!=='function')return out;
 const gc=goldenChance(ed);if(gc>0&&xr()<gc)dropInto(out,{type:'golden',code:'GOLD-'+rand6(xr),demo:true});
 const tc=ed==='premium'?(PACK_TICKET.premium||0):DEV.packTicket?1:(PACK_TICKET[ed]||0);if(tc>0&&xr()<tc)dropInto(out,{type:'ticket',n:1});   // Demo-Schalter packTicket gilt nur für normale Packs
 return out}
// Gewinn gutschreiben (Golden Ticket: T-Shirt-Gutschein im Spielstand + Kontingent hochzählen)
function creditExtra(r){if(r.type==='ticket')LOOT.tickets+=r.n;else if(r.type==='golden'){LOOT.golden.push({code:r.code,at:Date.now(),demo:!!r.demo});GOLDEN.issued++;saveDrops()}}
export const goldenGive=(rnd=Math.random)=>{const r={type:'golden',code:'GOLD-'+rand6(rnd),demo:true};creditExtra(r);saveLoot();return r};   // Test/Demo: ein Golden Ticket direkt vergeben
function openSpecial(rnd,xr){const out=[];for(let i=0;i<DAILY.slots;i++)out.push(rnd()<DAILY.ticketChance?{type:'ticket',n:1}:{type:'coins',n:DAILY.coinMin+Math.floor(rnd()*(DAILY.coinMax-DAILY.coinMin+1)),big:true});
 packExtras(out,'premium',xr);
 for(const r of out){if(r.type==='coins')LOOT.coins+=r.n;else creditExtra(r)}out.special=true;saveLoot();return out}
// Shop: Booster für Coins. Preise hier anpassen (Coins gibt es nur aus Boostern: ca. 35-40 pro Pack, daher kostet 1 Booster 100).
export const SHOP=[{n:1,price:100},{n:3,price:270},{n:5,price:425}];
// Kämpfer im Shop (Karte hinter den Boostern): EIN dauerhafter Kauf je Figur, danach in der Charakterwahl spielbar (Freischaltung in unlocks.js, Münzen in LOOT.coins).
// >>> PREIS HIER ÄNDERN <<< (Testpreis 10 Coins; später einfach die Zahl erhöhen – Shop-Karte, Händler-Dialog und Kauflogik lesen ausschließlich diesen Wert).
export const CHAR_PRICE={rabe:10,cyberdemon:150,st3g0:150,leon:150,anubis:200,bear:250};   // ST3-G0 gibt es alternativ gratis nach 3 Durchläufen, ANUBIS nach 4, URSUS (Bär) nach 5 Durchläufen (CLEAR_UNLOCKS in characters.js), LEON nach 1x Story durchspielen (Kapitel 5)
// Voraussetzung, damit ein Kämpfer im Shop gekauft werden darf (Flag in 'hitisop.unlocks'). A1LIEN (cyberdemon): erst nach dem Ende von Kapitel 5 = Finale (Flag 'storydone5', gesetzt in arcade.js). Zum Testen: Seite mit ?unlock=storydone3 öffnen.
export const CHAR_REQ={cyberdemon:{flag:'storydone5',txt:'Schließe Kapitel 5 ab'}};
export const charReqMet=id=>!CHAR_REQ[id]||loadUnlocks().includes(CHAR_REQ[id].flag);
export const CHAR_SHOP=Object.keys(CHAR_PRICE).map(id=>({id,price:CHAR_PRICE[id]}));
export const shopCount=()=>SHOP.length+CHAR_SHOP.length;   // Karten im Shop: erst die Booster (Index 0..SHOP.length-1), dann die Kämpfer
export const charPrice=id=>CHAR_PRICE[id]|0;
export const ownsChar=id=>ROSTER.includes(id);   // spielbar = freigeschaltet (Browser-Speicher 'hitisop.unlocks')
export const canBuyChar=id=>charPrice(id)>0&&!!CHARACTERS[id]&&!ownsChar(id)&&charReqMet(id)&&LOOT.coins>=charPrice(id);
// Kämpfer kaufen: erst freischalten + speichern, dann Münzen abbuchen (so wird nie bezahlt, ohne freizuschalten). Doppelkauf unmöglich: schon besessen -> false, keine Abbuchung. Voraussetzung (CHAR_REQ) nicht erfüllt -> false.
export function buyChar(id){if(!charPrice(id)||!CHARACTERS[id]||ownsChar(id)||!charReqMet(id)||LOOT.coins<charPrice(id))return false;
 unlockChar(id);if(!ownsChar(id))return false;LOOT.coins-=charPrice(id);saveLoot();return true}
export const canBuy=i=>!!SHOP[i]&&LOOT.coins>=SHOP[i].price;
export function buyPack(i){const o=SHOP[i];if(!o||LOOT.coins<o.price)return false;LOOT.coins-=o.price;LOOT.packs+=o.n;saveLoot();return true}
// Karten gegen Coins tauschen (Modus 'sell' im Booster-Overlay): je Karte ein Mindestbetrag nach Seltenheit + ein Zufallsbonus 0..SELL_BONUS.
// >>> WERTE HIER ÄNDERN <<< (Index = Seltenheit: gewöhnlich, selten, episch). Zum Vergleich: 1 Booster kostet 100 Coins und bringt ca. 35-40.
// Verkaufbar sind nur Doppelte (SELL_KEEP Stück bleiben immer in der Sammlung) und Sonderitems im Beutel (LOOT.items); die Sammlung selbst (LOOT.cards) bleibt bei Items unangetastet.
export const SELL_MIN=[3,10,30],SELL_BONUS=[4,10,25],SELL_KEEP=1;
export const cardOf=id=>CARDS.find(c=>c.id===id)||null;
export const sellable=id=>{const c=cardOf(id);if(!c)return 0;return isItem(id)?Math.max(0,itemCount(id)):Math.max(0,(LOOT.cards[id]|0)-SELL_KEEP)};
// Auswahl {id:anzahl}: Anzahl der Karte um d ändern, begrenzt auf 0..sellable; gibt die neue Anzahl zurück
export function sellAdjust(sel,id,d){const n=Math.max(0,Math.min(sellable(id),(sel[id]|0)+d));if(n)sel[id]=n;else delete sel[id];return n}
// „Alle Doppelten“: jede Nicht-Item-Karte mit Überschuss komplett wählen (Sonderitems aus dem Beutel bleiben bewusst draußen)
export function sellSelectDupes(sel){for(const k of Object.keys(sel))delete sel[k];for(const c of CARDS)if(!isItem(c.id)&&sellable(c.id)>0)sel[c.id]=sellable(c.id);return sel}
// Vorschau: Anzahl Karten, Mindestbetrag und größtmöglicher Bonus der aktuellen Auswahl
export function sellPreview(sel){let n=0,min=0,bonus=0;for(const id of Object.keys(sel||{})){const c=cardOf(id),k=c?Math.min(sel[id]|0,sellable(id)):0;if(k<1)continue;n+=k;min+=SELL_MIN[c.r]*k;bonus+=SELL_BONUS[c.r]*k}return{n,min,bonus}}
// Verkaufen: zieht die Karten ab, schreibt Mindestbetrag + Zufallsbonus gut und speichert. Nichts Verkaufbares gewählt -> null (nichts passiert).
export function sellCards(sel,rnd=Math.random){const take=[];for(const id of Object.keys(sel||{})){const c=cardOf(id),k=c?Math.min(sel[id]|0,sellable(id)):0;if(k>0)take.push([c,k])}
 let n=0,base=0,bonus=0,maxBonus=0;
 for(const[c,k]of take){for(let i=0;i<k;i++){base+=SELL_MIN[c.r];maxBonus+=SELL_BONUS[c.r];bonus+=Math.floor(rnd()*(SELL_BONUS[c.r]+1))}n+=k;
  if(isItem(c.id))LOOT.items[c.id]=itemCount(c.id)-k;else LOOT.cards[c.id]=(LOOT.cards[c.id]|0)-k}
 if(!n)return null;LOOT.coins+=base+bonus;saveLoot();return{n,base,bonus,maxBonus,total:base+bonus}}
// Wertigkeit eines Preises 0..4 (steuert Aufdeck-Spannung und Feuerwerk in render/packopen.js):
// 0 wenig Coins · 1 viele Coins / gewöhnliche Karte · 2 seltene Karte · 3 neue Farbe oder Stage · 4 epische Karte (JACKPOT)
export const prizeTier=r=>!r?0:r.type==='coins'?(r.n>=100?2:r.n>=35?1:0):r.type==='golden'?4:r.type==='card'?[1,2,4][r.r]||1:3;
export const cardsOwned=()=>CARDS.filter(c=>LOOT.cards[c.id]>0).length;
export const pick=(a,rnd)=>a[Math.floor(rnd()*a.length)];
// Pro Booster höchstens EINE gute Belohnung (Tier >= 2: seltene/epische Karte, neue Farbe, neue Stage). Der Rest sind Coins und ab und zu ein gewöhnliches Sammelbild.
// Feinjustierung: GOOD_CHANCE = Wahrscheinlichkeit, dass ein Booster überhaupt etwas Gutes enthält; GOOD_MIX = Verteilung darunter; FILLER_COIN = Anteil Coins bei den übrigen Plätzen.
// >>> TESTMODUS (14.11.2026): Drops absichtlich hochgeschraubt, damit Karten/Booster schnell geprüft werden können. <<<
// Originalwerte fürs fertige Spiel: GOOD_CHANCE=.22, GOOD_MIX={epic:.15,rare:.40}, FILLER_COIN=.78
export const ITEM_FILLER=.3,ITEM_GOOD=.35;   // Anteil Sonderitems an den Karten-Füllplätzen (Rest: gewöhnliche Karten)
export const GOOD_CHANCE=.9,GOOD_MIX={epic:.4,rare:.5},FILLER_COIN=.45;   // GOOD_MIX: Rest (~45 %) = neue Farbe/Stage, solange es noch welche gibt
export const isGood=r=>prizeTier(r)>=2;
const mkCard=(c,rnd)=>({type:'card',id:c.id,name:c.name,r:c.r,isNew:!(LOOT.cards[c.id]>0),item:isItem(c.id)});   // item: Karte ist zugleich ein benutzbares Story-Item
// Füllplatz: meist wenig Coins (6-26), selten ein dicker Coin-Treffer (35-50), sonst eine gewöhnliche Karte
export function rollFiller(rnd){
 if(rnd()<FILLER_COIN)return{type:'coins',n:rnd()<.08?35+Math.floor(rnd()*16):6+Math.floor(rnd()*21)};
 if(rnd()<ITEM_FILLER)return mkCard(pick(CARDS.filter(c=>c.r===0&&isItem(c.id)),rnd),rnd);   // gewöhnliches Sonderitem (Energydrink) – benutzbar im Story-Modus
 return mkCard(pick(CARDS.filter(c=>c.r===0&&!isItem(c.id)),rnd),rnd)}
// Der seltene gute Platz: epische Karte, seltene Karte oder etwas Freischaltbares (Farben + Stages)
export function rollGood(rnd){const x=rnd(),card=r=>{let pool=CARDS.filter(c=>c.r===r);if(r===1){const it=pool.filter(c=>isItem(c.id)),rest=pool.filter(c=>!isItem(c.id));if(it.length&&rest.length)pool=rnd()<ITEM_GOOD?it:rest}return mkCard(pick(pool,rnd),rnd)};   // seltene Karte: zu ITEM_GOOD ein Sonderitem (Elixier, Hyper-Kristall)
 if(x<GOOD_MIX.epic)return card(2);if(x<GOOD_MIX.epic+GOOD_MIX.rare)return card(1);
 const free=[...SKIN_POOL.filter(([id,k])=>!ownsSkin(id,k)).map(([id,k])=>['skin',id,k]),...STAGE_POOL.filter(i=>!ownsStage(i)).map(i=>['stage',i])];
 if(!free.length)return card(1);   // alles freigeschaltet -> seltene Karte
 const f=pick(free,rnd);if(f[0]==='stage')return{type:'stage',idx:f[1],name:STAGE_NAMES[f[1]],isNew:true};
 const[,id,k]=f;return{type:'skin',char:id,idx:k,name:skinName(id,k),col:SKINS[id][k].col,isNew:true}}
// Booster öffnen: 3 Belohnungen (meist Coins, ab und zu eine gewöhnliche Karte, selten EIN guter Treffer). null, wenn kein Booster da ist.
// GUARANTEED_CARD: jeder Booster enthält mindestens EINE Sammelkarte (Testmodus; fürs fertige Spiel auf false stellen).
export const GUARANTEED_CARD=true;
// Booster-Editionen (Reihenfolge = Reihenfolge in der Auswahl). id 'first' = normale Packs, 'premium' = KORVUS-Spezialpacks. Vorrat: LOOT.packs = ALLE versiegelten Packs, LOOT.specials = davon Premium.
// Neue Edition ergänzen: 1) Eintrag hier (k = Art-Schlüssel in assets/packs/art, siehe tools/make-pack-full.py + import-pack-sheets.py), 2) Zähler in packCount, 3) Zweig in openPack, 4) Speicherfeld in saveLoot/loadLoot.
export const PACK_EDITIONS=[{id:'first',k:'first',name:'FIRST EDITION',sub:'ULTIMATE PACK'},{id:'premium',k:'premium',name:'FIRST EDITION',sub:'PREMIUM PACK',special:true}];
export const packCount=id=>{const all=Math.max(0,LOOT.packs|0),sp=Math.min(Math.max(0,LOOT.specials|0),all);return id==='premium'?sp:id==='first'?all-sp:0};
export const availablePacks=()=>PACK_EDITIONS.filter(e=>packCount(e.id)>0);
// ed = gewählte Edition ('first' | 'premium'); ohne Angabe wie bisher (Spezialpacks zuerst).
export function openPack(rnd=Math.random,ed=null,xr=null){if(LOOT.packs<1)return null;LOOT.specials=Math.min(LOOT.specials|0,LOOT.packs);if(ed&&packCount(ed)<1)return null;LOOT.packs--;
 if(ed?ed==='premium':LOOT.specials>0){LOOT.specials--;const sp=openSpecial(rnd,xr);saveLoot();return sp}   // Premium-/Spezialpack (Ergebnis hat .special=true)
 const good=rnd()<GOOD_CHANCE,slot=Math.floor(rnd()*3);   // der gute Treffer (falls vorhanden) landet auf einem zufälligen Platz
 const out=[];for(let i=0;i<3;i++)out.push(good&&i===slot?rollGood(rnd):rollFiller(rnd));
 if(GUARANTEED_CARD&&!out.some(r=>r.type==='card')){   // keine Karte dabei -> einen Coin-Platz zur Karte machen (höchstens EINE gute Belohnung bleibt erhalten)
  const k=out.findIndex(r=>!isGood(r)),at=k<0?slot:k,hasGood=out.some((r,i)=>i!==at&&isGood(r));
  if(!hasGood){const x=rnd(),c=pick(CARDS.filter(c=>c.r===(x<GOOD_MIX.epic/(GOOD_MIX.epic+GOOD_MIX.rare)?2:1)),rnd);out[at]=mkCard(c,rnd)}
  else out[at]=mkCard(pick(CARDS.filter(c=>c.r===0),rnd),rnd)}
 packExtras(out,'first',xr);   // extrem seltenes Ticket / Golden Ticket (nur wenn die Zufallsquelle xr übergeben wird)
 for(const r of out){if(r.type==='coins')LOOT.coins+=r.n;else if(r.type==='ticket'||r.type==='golden')creditExtra(r);else if(r.type==='card'){LOOT.cards[r.id]=(LOOT.cards[r.id]|0)+1;if(r.item)LOOT.items[r.id]=itemCount(r.id)+1}else if(r.type==='stage')LOOT.stages.push(r.idx);else(LOOT.skins[r.char]=LOOT.skins[r.char]||[]).push(r.idx)}
 saveLoot();return out}
