import assert from'node:assert/strict';
import{Game}from'../src/core/game.js';import{Fighter}from'../src/core/fighter.js';import{AIController}from'../src/core/ai.js';
import{Arcade}from'../src/core/arcade.js';import{CHARACTERS}from'../src/core/characters.js';import{CHAPTERS}from'../src/core/story.js';
import{LOOT,hasAbility,unlockAbility,ABILITIES}from'../src/core/loot.js';
// Kapitel-1-Aufgabe (Metroidvania): Tor vor LEON bleibt zu, bis der Schalter berührt wurde; Belohnung = Fähigkeit Doppelsprung (gespeichert). Headless, kein DOM.
LOOT.abilities={};
const bot=new AIController(0),dummy=new AIController(0);
const p1=new Fighter({char:CHARACTERS.tiger,x:340,facing:1,input:bot}),p2=new Fighter({char:CHARACTERS.tiger,x:620,facing:-1,input:dummy});
const game=new Game(p1,p2),arc=new Arcade(game,p1,p2,dummy);arc.setMode('story');arc.start('tiger');
const s=game.story,q=s.quest,cfg=CHAPTERS[0].quest;
assert(q&&cfg,'Kapitel 1 hat eine Aufgabe');assert(CHAPTERS.slice(1).every(c=>!c.quest),'nur Kapitel 1 ist Prototyp');
assert(q.sw.x<q.gate.x&&q.gate.x<CHAPTERS[0].enc[CHAPTERS[0].enc.length-1].x,'Schalter vor dem Tor, Tor vor LEON');
const tick=n=>{for(let i=0;i<n;i++){game.step();arc.update()}};
for(let i=0;i<600&&game.phase!=='fight';i++)tick(1);assert.equal(game.phase,'fight');
const baseAJ=CHARACTERS.tiger.airJumps;
assert.equal(p1.maxAJ,baseAJ,'am Anfang kein Bonus-Sprung');assert(!hasAbility('doublejump'));
// 1) Tor zu: Spieler läuft bis zum Tor, kommt nicht durch, LEON erscheint nicht
s.enc=5;s.cp=5;s.state='walk';p1.x=1500;p1.y=0>1?0:p1.y;
for(let i=0;i<240;i++){bot.feed(1,0,[]);tick(1)}
assert(p1.x<=q.gate.x-34+1,'Tor blockiert: x='+Math.round(p1.x));assert.equal(s.state,'walk','Boss nicht ausgelöst');assert(!s.mobs.some(m=>m.char.id==='leonBoss'),'LEON nicht da');assert(!q.done);
console.log('  ✓ Tor zu: kein Weg zu LEON');
// 2) Schalter berühren -> Tor offen, Fähigkeit, Effekte
p1.x=q.sw.x;tick(2);
assert(q.done&&q.fresh,'Schalter erledigt');assert(hasAbility('doublejump'),'Fähigkeit freigeschaltet');assert.equal(p1.bonusAJ,1);assert.equal(p1.maxAJ,baseAJ+1,'zusätzlicher Luftsprung');
assert(s.abil&&s.abil.id==='doublejump','Einblendung NEUE FÄHIGKEIT gesetzt');assert(game.shake>=10,'Screenshake');
tick(90);assert.equal(q.open,1,'Tor öffnet sich vollständig');
console.log('  ✓ Schalter: Tor offen, Doppelsprung freigeschaltet, Effekte ausgelöst');
// 3) Offenes Tor: Weg zu LEON frei
p1.x=q.gate.x-60;for(let i=0;i<400&&s.state==='walk';i++){bot.feed(1,0,[]);tick(1)}
assert.equal(s.state,'fight','Boss-Begegnung startet, Tor lässt durch');
console.log('  ✓ Offenes Tor: Weg zu LEON frei');
// 4) Spielstand: zweiter Aufruf schaltet nicht erneut frei; Bonus wirkt nach Neustart am Checkpoint
assert.equal(unlockAbility('doublejump'),false,'nur einmal neu');assert.equal(unlockAbility('gibtsnicht'),false);assert(ABILITIES.doublejump.icon==='icon_doublejump');
s.begin();assert.equal(p1.bonusAJ,1,'Bonus nach Neustart aktiv');assert(q.done&&q.open===1,'Checkpoint behält offenes Tor');
// 5) Bonus leckt nicht in andere Modi
p1.reset();assert.equal(p1.bonusAJ,0,'reset() entfernt den Bonus');
console.log('Kapitel-1-Aufgabe OK');
