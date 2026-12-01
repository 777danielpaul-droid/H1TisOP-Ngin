// Booster-Auswahl: Vorrat je Edition, gezieltes Öffnen (First = normal, Premium = Spezialpack), Treffer-Test der Auswahl-Ansicht. node tests/packpick.test.js
import assert from'node:assert/strict';
import{LOOT,openPack,availablePacks,packCount,PACK_EDITIONS}from'../src/core/loot.js';
import{packPickBox,hitPackPick}from'../src/render/lootui.js';
import{W}from'../src/core/config.js';
const ok=n=>console.log('  ✓',n);
const rnd=()=>.5;
{LOOT.packs=5;LOOT.specials=2;
 assert.deepEqual(PACK_EDITIONS.map(e=>e.id),['first','premium']);
 assert.equal(packCount('first'),3);assert.equal(packCount('premium'),2);assert.equal(packCount('gibtsnicht'),0);
 assert.deepEqual(availablePacks().map(e=>e.id),['first','premium']);
 ok('Vorrat je Edition: 5 Packs, davon 2 Premium -> first 3 / premium 2')}
{LOOT.packs=5;LOOT.specials=2;const a=openPack(rnd,'premium');
 assert.ok(a&&a.special===true,'Premium gewählt -> Spezialpack');assert.equal(LOOT.packs,4);assert.equal(LOOT.specials,1);
 const b=openPack(rnd,'first');assert.ok(b&&!b.special,'First gewählt -> normales Pack, obwohl noch ein Premium da ist');assert.equal(LOOT.packs,3);assert.equal(LOOT.specials,1);
 ok('gezieltes Öffnen: Premium zieht ein Premium ab, First lässt die Premium-Packs liegen')}
{LOOT.packs=1;LOOT.specials=1;assert.equal(openPack(rnd,'first'),null);assert.equal(LOOT.packs,1);assert.equal(LOOT.specials,1);
 assert.deepEqual(availablePacks().map(e=>e.id),['premium']);
 LOOT.packs=2;LOOT.specials=0;assert.equal(openPack(rnd,'premium'),null);assert.equal(LOOT.packs,2);
 ok('Edition ohne Vorrat öffnet nichts und verbraucht nichts')}
{LOOT.packs=3;LOOT.specials=1;const a=openPack(rnd);assert.ok(a.special,'ohne Auswahl wie bisher: Spezialpack zuerst');assert.equal(LOOT.packs,2);assert.equal(LOOT.specials,0);
 LOOT.packs=0;LOOT.specials=0;assert.equal(openPack(rnd,'first'),null);ok('ohne Edition = altes Verhalten; ohne Packs null')}
{LOOT.packs=4;LOOT.specials=2;const u={pi:0},c=packPickBox(0),r=packPickBox(1),l=packPickBox(-1);
 assert.ok(Math.abs(c.cx-W/2)<.5&&c.h>r.h&&r.x>c.x,'gewähltes Pack mittig und größer, das nächste rechts daneben');assert.ok(l.x<c.x);
 assert.equal(hitPackPick(c.cx,c.y+c.h/2,u),0);assert.equal(hitPackPick(r.cx,r.y+r.h/2,u),1);assert.equal(hitPackPick(5,5,u),-1);
 u.pi=1;assert.equal(hitPackPick(packPickBox(0).cx,PACKY(),u),1);
 ok('Treffer-Test der Auswahl: Mitte = gewählt, Nachbar anklickbar')}
function PACKY(){return packPickBox(0).y+packPickBox(0).h/2}
console.log('Booster-Auswahl-Tests bestanden');
