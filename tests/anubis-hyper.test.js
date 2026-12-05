// ANUBIS-Hyper „Urteil der Maat“: node tests/anubis-hyper.test.js
// Gleiche Animation wie die Seelenwelle (anim 'special'), aber riesige goldene Flammenkugel, mehr Schaden, trifft auch am Boden liegende Gegner.
import assert from'node:assert/strict';
import{Game}from'../src/core/game.js';
import{Fighter}from'../src/core/fighter.js';
import{InputBuffer}from'../src/core/input.js';
import{CHARACTERS}from'../src/core/characters.js';
let n=0;const ok=m=>{n++;console.log('  ✓ '+m)};
function setup(gap=420){const i1=new InputBuffer(),i2=new InputBuffer();
 const p1=new Fighter({char:CHARACTERS.anubis,x:300,facing:1,input:i1}),p2=new Fighter({char:CHARACTERS.wolf,x:300+gap,facing:-1,input:i2});
 const g=new Game(p1,p2);g.stamPref=true;while(g.phase!=='fight'){i1.feed(0,0,[]);i2.feed(0,0,[]);g.step()}
 const t=(pr=[],k=1)=>{for(let j=0;j<k;j++){const fz=g.hitstop>0||g.superFlash>0;i1.feed(0,0,j===0?pr:[],fz);i2.feed(0,0,[],fz);g.step()}};
 return{g,p1,p2,t}}

// 1) Daten: gleiche Animation und Timing wie die Seelenwelle, riesige Kugel im goldenen Flammen-Look, mehr Schaden, hitsDown, kein Charge-Effekt
{const{p1}=setup(),S=p1.moves.super,F=p1.moves.fireball;
 assert.equal(S.anim,'special');assert.equal(S.anim,F.anim||'special','gleiche Animation wie die normale Energieattacke');
 assert.equal(S.su,F.su,'gleicher Startup wie die Seelenwelle');assert.ok(S.proj.w>=F.proj.w*2.5&&S.proj.h>=F.proj.h*2.5,'Kugel viel größer: '+S.proj.w+'x'+S.proj.h+' statt '+F.proj.w+'x'+F.proj.h);
 assert.equal(S.proj.look,F.proj.look,'gleicher Flammen-Look wie die Seelenwelle');assert.deepEqual(S.proj.pal,F.proj.pal,'gleiche goldene Palette');
 assert.ok(S.proj.dmg>=450&&S.proj.dmg>F.proj.dmg*5,'Schaden '+S.proj.dmg);assert.ok(S.proj.hitsDown,'trifft auch Liegende');assert.ok(!S.fx,'kein Sonder-Charge-Effekt (spielt wie die normale Attacke)');
 ok('Hyper: anim '+S.anim+', su '+S.su+', Kugel '+S.proj.w+'x'+S.proj.h+', '+S.proj.dmg+' Schaden, Look '+S.proj.look+', hitsDown')}

// 2) Ablauf: Hyper auslösen, Kugel entsteht und fliegt
{const{g,p1,p2,t}=setup();p1.meter=100;t(['SUP']);assert.equal(p1.moveName,'super');let s=0;while(!g.projectiles.length&&s++<60)t([]);
 assert.equal(g.projectiles.length,1,'Kugel gespawnt');const pr=g.projectiles[0];assert.ok(pr.w>=280,'Kugel breit '+pr.w);assert.ok(p1.meter<100,'Balken verbraucht');ok('Hyper löst aus, Kugel '+pr.w+'x'+pr.h)}

// 3) Trifft auch den am Boden liegenden Gegner – die normale Seelenwelle nicht
{const run=(hyper)=>{const{g,p1,p2,t}=setup(300);p2.setState('knockdown');p2.stun=9999;p2.vx=0;
  const hp0=p2.hp;if(hyper){p1.meter=100;t(['SUP'])}else t(['SPECIAL']);
  let s=0;while(s++<400){t([]);p2.state==='knockdown'&&(p2.stun=9999);if(p2.hp<hp0||(!g.projectiles.length&&s>60))break}
  return{dmg:hp0-p2.hp,state:p2.state}};
 const h=run(true),f=run(false);assert.ok(h.dmg>=400,'Hyper trifft den Liegenden: '+Math.round(h.dmg));assert.ok(h.state!=='knockdown','Liegender wird erfasst ('+h.state+')');
 assert.equal(f.dmg,0,'normale Seelenwelle trifft Liegende nicht (Schaden '+f.dmg+')');ok('Hyper trifft Liegende ('+Math.round(h.dmg)+' Schaden), normale Seelenwelle nicht')}

// 4) Gegner im Stand: richtig Schaden
{const{g,p1,p2,t}=setup(360);const hp0=p2.hp;p1.meter=100;t(['SUP']);let s=0;while(s++<400&&p2.hp===hp0)t([]);assert.ok(hp0-p2.hp>=350,'Standtreffer '+Math.round(hp0-p2.hp));ok('Treffer im Stand: '+Math.round(hp0-p2.hp)+' Schaden')}
console.log('Anubis-Hyper-Tests bestanden ('+n+')');
