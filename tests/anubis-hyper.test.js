// ANUBIS-Hyper „Urteil der Maat“ + Seelenwelle: node tests/anubis-hyper.test.js
// Seelenwelle (normaler Energie-Special) bleibt auf ihren Originalwerten. Der Hyper behält sein Original-Design (Energiekugel, baut sich erst voll auf, dann Explosion) – in GOLD,
// ist aber doppelt so groß, macht mehr Schaden und trifft auch am Boden liegende Gegner.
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

// 1) Seelenwelle: Originalwerte (nicht mitverändert)
{const{p1}=setup(),F=p1.moves.fireball;
 assert.deepEqual([F.su,F.rc,F.proj.w,F.proj.h,F.proj.dmg,F.proj.vx,F.proj.look],[9,16,100,66,50,10,'fire'],'Seelenwelle neutral');
 assert.deepEqual([F.v.L.proj.w,F.v.L.proj.h,F.v.L.proj.dmg],[84,54,40],'Seelenwelle schnell');assert.deepEqual([F.v.H.proj.w,F.v.H.proj.h,F.v.H.proj.dmg],[132,84,76],'Seelenwelle stark');
 assert.ok(!F.proj.hitsDown&&!F.fx,'Seelenwelle ohne Hyper-Sonderfunktionen');ok('Seelenwelle unverändert: 100×66, 50 Schaden, golden (fire)')}

// 2) Hyper: Original-Design, nur größer
{const{p1}=setup(),S=p1.moves.super,F=p1.moves.fireball;
 assert.equal(S.fx,'orbcharge','Kugel baut sich auf');assert.equal(S.proj.look,'orb','Original-Form (Kugel mit Aufbau)');assert.deepEqual(S.proj.pal,F.proj.pal,'GOLD: gleiche Palette wie die Seelenwelle');assert.equal(S.proj.pal[1],'#ffe066','goldener Farbton');
 assert.equal(S.su,20);assert.equal(S.proj.frame,20,'Kugel erscheint erst nach vollem Aufbau');assert.equal(S.anim,'special','Animation der Seelenwelle');
 assert.ok(S.proj.w>=300&&S.proj.h>=300,'doppelt so groß: '+S.proj.w+'x'+S.proj.h+' (vorher 150x160)');assert.ok(S.proj.dmg>=450,'Schaden '+S.proj.dmg);assert.ok(S.proj.hitsDown,'trifft Liegende');
 ok('Hyper: Original-Form in Gold + Aufbau (su '+S.su+'), '+S.proj.w+'x'+S.proj.h+', '+S.proj.dmg+' Schaden, hitsDown')}

// 3) Ablauf: Kugel erscheint erst nach dem Aufbau (Frame 20) und fliegt dann los
{const{g,p1,p2,t}=setup();p1.meter=100;t(['SUP']);assert.equal(p1.moveName,'super');let early=0,s=0;
 while(!g.projectiles.length&&s++<80){t([]);if(!g.projectiles.length&&p1.mf<20)early++}
 assert.ok(early>=15,'bis zum Aufbau-Ende keine Kugel ('+early+' Frames)');assert.equal(g.projectiles.length,1);assert.ok(p1.mf>=20&&p1.mf<=22,'Spawn bei Frame '+p1.mf);ok('Kugel baut sich ~20 Frames auf, spawnt dann (Frame '+p1.mf+')')}

// 4) Liegender Gegner: Hyper trifft, normale Seelenwelle nicht (Taste „S“ = Special)
{const run=(hyper)=>{const{g,p1,p2,t}=setup(300);p2.setState('knockdown');p2.stun=9999;p2.vx=0;const hp0=p2.hp;
  if(hyper){p1.meter=100;t(['SUP'])}else t(['S']);let spawned=false,s=0;
  while(s++<500){p2.setState('knockdown');p2.stun=9999;p2.vx=0;t([]);if(g.projectiles.length)spawned=true;if(p2.hp<hp0||(spawned&&!g.projectiles.length))break}   // Liegender wird jedes Frame im Knockdown gehalten (er steht sonst von selbst auf)
  return{dmg:hp0-p2.hp,spawned,state:p2.state}};
 const h=run(true),f=run(false);assert.ok(f.spawned,'Seelenwelle wurde tatsächlich abgefeuert');assert.equal(f.dmg,0,'Seelenwelle trifft Liegende nicht');
 assert.ok(h.dmg>=400,'Hyper trifft den Liegenden: '+Math.round(h.dmg));
 ok('Hyper trifft Liegende ('+Math.round(h.dmg)+' Schaden), echte Seelenwelle nicht')}

// 5) Stehender Gegner: richtig Schaden; Seelenwelle weiter 50
{const{g,p1,p2,t}=setup(360);const hp0=p2.hp;p1.meter=100;t(['SUP']);let s=0;while(s++<500&&p2.hp===hp0)t([]);assert.ok(hp0-p2.hp>=350,'Standtreffer '+Math.round(hp0-p2.hp));
 const q=setup(360);const h1=q.p2.hp;q.t(['S']);s=0;while(s++<300&&q.p2.hp===h1)q.t([]);const d=h1-q.p2.hp;assert.ok(d>=30&&d<=70,'Seelenwelle macht normalen Schaden ('+Math.round(d)+')');ok('Hyper '+Math.round(hp0-p2.hp)+' Schaden, Seelenwelle weiter '+Math.round(d))}
console.log('Anubis-Hyper-Tests bestanden ('+n+')');
