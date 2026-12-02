import{ITEMS,ITEM_METER_MAX,itemOf}from'./items.js';
import{DEV,GOLDEN,LOOT,SLOT_OUTCOMES,addItem,addPack,addSpecialPack,goldenGive,goldenStatus,itemCount,saveDrops,saveLoot,unlockAll}from'./loot.js';
import{CHAPTERS}from'./story.js';

// Befehle der Entwicklerkonsole (render/devconsole.js) zum schnellen Testen, v. a. im Story-Modus. Rein logisch (kein DOM) -> testbar.
// Jeder Befehl liefert den Ausgabetext; ein Wurf (Error) erscheint als Fehlermeldung in der Konsole.
export function registerDevCommands(con,{game,arcade}){
 const story=()=>{const s=game.story;if(!s||arcade.mode!=='story'||arcade.state!=='fight')throw new Error('Nur in einem laufenden Story-Level.');return s};
 const num=(v,d=1,max=999)=>{const n=parseInt(v,10);return Number.isFinite(n)?Math.max(1,Math.min(max,n)):d};
 // alle lebenden Gegner sofort besiegen (leise: ohne Wackeln/Drops/Boss-Belohnung) und Nachschub der Welle streichen -> die Welle gilt als geschafft
 const killAll=s=>{const p=game.p1,al=s.alive();for(const m of al)s.mobDown(m,p,true);s.queue=[];return al.length};
 con.add('killall','Tötet alle Gegner (die Welle ist damit geschafft)',()=>{const n=killAll(story());return n?n+' Gegner besiegt.':'Keine Gegner da.'});
 con.add('wave','Überspringt die aktuelle bzw. nächste Welle',()=>{const s=story();if(s.state==='done')throw new Error('Das Level ist schon geschafft.');
  if(s.state==='walk'){const e=s.encs[s.enc];if(!e)throw new Error('Keine Welle mehr übrig.');s.engage(e)}
  const w=Math.min(s.enc+1,s.total);killAll(s);return`Welle ${w}/${s.total} übersprungen.`});
 con.add('skip','Schließt das Level sofort ab (Sieg, Folgekapitel wird frei)',()=>{const s=story();if(s.state==='done')throw new Error('Das Level ist schon geschafft.');
  s.cine=null;killAll(s);s.enc=s.total-1;s.clear();s.doneT=200;return'Level geschafft. Mit Enter geht es zum nächsten Kapitel.'});
 con.add('chapter','Startet Kapitel n neu (auch gesperrte)',a=>{if(arcade.mode!=='story'||!arcade.player||!game.story)throw new Error('Erst den Story-Modus starten.');
  const c=parseInt(a[0],10);if(!(c>=1&&c<=CHAPTERS.length))throw new Error('Kapitel 1 bis '+CHAPTERS.length+' möglich.');arcade.startStory(arcade.player,c);return'Kapitel '+c+': '+CHAPTERS[c-1].name},'<1-'+CHAPTERS.length+'>');
 con.add('god','Unverwundbarkeit an/aus (Spieler 1)',()=>{game.god=!game.god;if(game.god)game.p1.hp=game.p1.maxHp;return'Unverwundbar: '+(game.god?'AN':'AUS')});
 con.add('heal','Leben und Hyper-Meter voll',()=>{const p=game.p1;p.hp=p.maxHp;p.meter=ITEM_METER_MAX;return'Leben und Meter aufgefüllt.'});
 con.add('give','Gibt dir Booster, Münzen oder Items',a=>{const what=String(a[0]||'').toLowerCase(),ids=['pack','special','ticket','coins',...ITEMS.map(i=>i.id)];
  if(!ids.includes(what))throw new Error('Benutzung: give <'+ids.join('|')+'> [Anzahl]');const n=num(a[1]);
  if(what==='pack'){addPack(n);return`+${n} Booster (jetzt ${LOOT.packs}).`}
  if(what==='special'){addSpecialPack(n);return`+${n} Spezial-Booster (jetzt ${LOOT.specials}).`}
  if(what==='ticket'){LOOT.tickets=Math.min(999999,(+LOOT.tickets||0)+n);saveLoot();return`+${n} Ticket(s) (jetzt ${LOOT.tickets}).`}
  if(what==='coins'){LOOT.coins=Math.min(999999,(+LOOT.coins||0)+n);saveLoot();return`+${n} Münzen (jetzt ${LOOT.coins}).`}
  addItem(what,n);return`+${n} ${itemOf(what).name} (jetzt ${itemCount(what)}).`},'<pack|special|ticket|coins|item> [n]');

 // ---- Win-System testen (Demo): Slot-Ergebnis erzwingen, Ticket in normalen Boostern, Golden-Ticket-Drops steuern ----
 con.add('slot','Slotmaschine: Ergebnis erzwingen (ohne Angabe: Liste)',a=>{const k=String(a[0]||'').toLowerCase(),kinds=SLOT_OUTCOMES.map(o=>o.kind);
  if(!k)return'Ergebnisse: '+kinds.join(' · ')+' · zufall (aktuell: '+(DEV.slot||'zufall')+'). Ein Spin kostet weiterhin Coins (give coins 500).';
  if(k==='zufall'){DEV.slot=null;return'Slot: wieder Zufall.'}
  if(!kinds.includes(k))throw new Error('Unbekannt. Möglich: '+kinds.join(', ')+', zufall');DEV.slot=k;return'Slot: jeder Spin endet als "'+k+'" (slot zufall hebt das auf).'},'[ergebnis|zufall]');
 con.add('packticket','Normale Booster enthalten ein Ticket (an/aus, bis zum Neuladen)',a=>{const w=String(a[0]||'').toLowerCase();DEV.packTicket=w==='aus'?false:w==='an'||w===''?true:(()=>{throw new Error('Benutzung: packticket [an|aus]')})();return'Ticket in normalen Boostern: '+(DEV.packTicket?'IMMER':'normal (extrem selten)')},'[an|aus]');
 con.add('golden','Golden-Ticket-Drops steuern: on|off|test|status|chance|max|player|from|until|give|reset',a=>{const w=String(a[0]||'status').toLowerCase(),ed=x=>{x=String(x||'').toLowerCase();if(x!=='first'&&x!=='premium')throw new Error('Pack-Art: first (normal) oder premium (Spezial)');return x};
  const st=()=>{const s=goldenStatus();return'GOLDEN TICKET: '+(s.open?'DROPT GERADE':'kein Drop – '+s.why)+' · Schalter '+(GOLDEN.active?'AN':'AUS')+' · first '+Math.round(GOLDEN.editions.first*100)+' % · premium '+Math.round(GOLDEN.editions.premium*100)+' % · Fenster '+(GOLDEN.from||'∞')+' bis '+(GOLDEN.until||'∞')+' · vergeben '+GOLDEN.issued+'/'+GOLDEN.maxTotal+' · je Spieler '+(GOLDEN.perPlayer||'∞')+' · du hast '+LOOT.golden.length};
  const done=m=>{saveDrops();return m+'\n'+st()};
  if(w==='status')return st();
  if(w==='on'){GOLDEN.active=true;return done('Golden-Ticket-Drops AN.')}
  if(w==='off'){GOLDEN.active=false;return done('Golden-Ticket-Drops AUS.')}
  if(w==='test'){Object.assign(GOLDEN,{active:true,editions:{first:1,premium:1},from:'',until:'',maxTotal:99,perPlayer:0});return done('Testmodus: jedes geöffnete Pack enthält ein Golden Ticket (Demo-Code, kein echter Gewinn).')}
  if(w==='chance'){const e=ed(a[1]),p=parseFloat(a[2]);if(!(p>=0&&p<=100))throw new Error('Benutzung: golden chance <first|premium> <0-100>');GOLDEN.editions[e]=p/100;return done('Chance '+e+': '+p+' %.')}
  if(w==='max'){const n=parseInt(a[1],10);if(!(n>=0&&n<=99999))throw new Error('Benutzung: golden max <0-99999>');GOLDEN.maxTotal=n;return done('Kontingent: '+n+'.')}
  if(w==='player'){const n=parseInt(a[1],10);if(!(n>=0&&n<=999))throw new Error('Benutzung: golden player <0-999> (0 = unbegrenzt)');GOLDEN.perPlayer=n;return done('Limit je Spieler: '+(n||'unbegrenzt')+'.')}
  if(w==='from'||w==='until'){const v=String(a[1]||'-');if(v==='-'){GOLDEN[w]='';return done(w+' entfernt.')}if(isNaN(Date.parse(v)))throw new Error('Zeit wie 2026-12-24T18:00 oder - (entfernen)');GOLDEN[w]=v;return done(w+': '+v+'.')}
  if(w==='give'){const r=goldenGive();return done('Golden Ticket vergeben: '+r.code+' (Demo).')}
  if(w==='reset'){Object.assign(GOLDEN,{active:false,editions:{first:0,premium:0},from:'',until:'',maxTotal:0,perPlayer:1,issued:0});LOOT.golden=[];saveLoot();return done('Golden-Ticket-Steuerung zurückgesetzt (alles aus, Kontingent 0, deine Golden Tickets gelöscht).')}
  throw new Error('Benutzung: golden [on|off|test|status|chance <first|premium> <%>|max <n>|player <n>|from <zeit|->|until <zeit|->|give|reset]')},'[on|off|test|status|chance|max|player|from|until|give|reset]');
 con.add('daily','Korvus-Tageswurf testen: Limit zurücksetzen/aus/an, Ergebnis erzwingen',a=>{const w=String(a[0]||'reset').toLowerCase();   // Schalter gelten bis zum Neuladen der Seite
  if(w==='reset'){LOOT.chatDay='';saveLoot();return'Tageswurf zurückgesetzt: beim nächsten Plaudern wird einmal gewürfelt.'}
  if(w==='aus'){DEV.noLimit=true;return'Tageslimit AUS: du kannst beliebig oft würfeln (bis zum Neuladen).'}
  if(w==='an'){DEV.noLimit=false;return'Tageslimit wieder AN.'}
  if(w==='win'||w==='miss'){DEV.force=w;return'Ergebnis erzwungen: '+(w==='win'?'immer Treffer':'immer Niete')+' (daily zufall hebt das auf).'}
  if(w==='zufall'){DEV.force=null;return'Ergebnis wieder zufällig.'}
  throw new Error('Benutzung: daily [reset|aus|an|win|miss|zufall]')},'[reset|aus|an|win|miss|zufall]');
 con.add('unlock','Schaltet alle Farben, Arenen und Kapitel frei',()=>{unlockAll();for(let c=2;c<=CHAPTERS.length;c++)arcade.unlockChapter(c);return'Alle Farben, Arenen und Kapitel freigeschaltet.'});
}
