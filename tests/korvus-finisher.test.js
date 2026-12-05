// KORVUS-Finisher „Rabensturz“ (10er-Combo, Taste „I“): node tests/korvus-finisher.test.js
// Pendant zu H!Ts Blitz-Kamehameha, aber ohne Blitz und OHNE Launcher (Hochschleudern bleibt H!T vorbehalten).
import assert from'node:assert/strict';
import{Game}from'../src/core/game.js';
import{Fighter}from'../src/core/fighter.js';
import{InputBuffer}from'../src/core/input.js';
import{CHARACTERS}from'../src/core/characters.js';
let n=0;const ok=m=>{n++;console.log('  ✓ '+m)};
function setup(id1='rabe',id2='wolf',gap=130){const i1=new InputBuffer(),i2=new InputBuffer();
 const p1=new Fighter({char:CHARACTERS[id1],x:300,facing:1,input:i1}),p2=new Fighter({char:CHARACTERS[id2],x:300+gap,facing:-1,input:i2});
 const g=new Game(p1,p2);g.stamPref=true;while(g.phase!=='fight'){i1.feed(0,0,[]);i2.feed(0,0,[]);g.step()}
 const t=(pr=[],k=1)=>{for(let j=0;j<k;j++){const fz=g.hitstop>0||g.superFlash>0;i1.feed(0,0,j===0?pr:[],fz);i2.feed(0,0,[],fz);g.step()}};
 const combo=h=>{p2.comboHits=h;p2.setState('hit');p2.stun=30};
 return{g,p1,p2,i1,i2,t,combo}}

// 1) Start: eigener Korvus-Finisher (Schwarm), keine Blitze, kein Launcher in den Move-Daten
{const{g,p1,p2,t,combo}=setup();p1.meter=0;combo(10);t(['SUP']);
 assert.equal(p1.moveName,'finisher');assert.equal(p1.move.fx,'finswarm','Rabenschwarm-Effekt');assert.ok(/RABEN/.test(g.superName),'Titel: '+g.superName);
 assert.ok(p1.move.skyBolt&&p1.move.skyBolt.swarm,'Schwarm-Sturz statt Blitz');assert.ok(!p1.move.launch,'kein Launcher');assert.ok(p1.move.unblockable&&p1.move.cfin&&p1.move.super);
 assert.notEqual(p1.move.fx,'finbolt','keine Blitze');ok('Korvus-Finisher: fx finswarm, kein Launcher, kein Blitz')}

// 2) Ablauf: Schwarm-Treffer -> Gegner schwebt -> Sturz im festgelegten Frame -> harter Boden-Prall (Knockdown), kein Hochschleudern
{const{g,p1,p2,t,combo}=setup();p1.meter=0;combo(10);const hp0=p2.hp;t(['SUP']);
 let strikeMf=-1,steps=0,vyAfter=[],hold=0,stateAtStrike='';
 while(g.fin&&steps++<700){t([]);p2.comboHits=Math.max(p2.comboHits,10);
  if(p1._skyBolt&&strikeMf<0){strikeMf=p1.mf;stateAtStrike=p2.state}
  if(p1._skyBolt)vyAfter.push(p2.vy);
  if(strikeMf<0&&p1.mf>=p1.move.su+p1.move.ac&&(p2.state==='airhit'||p2.state==='hit'))hold++}
 assert.equal(strikeMf,p1.moves.finisher.skyBolt.strikeAt,'Sturz im Frame strikeAt');assert.ok(hold>=40,'Gegner bleibt bis zum Sturz getroffen/schwebend ('+hold+')');
 assert.ok(!g.fin,'Finisher endet von selbst ('+steps+' Schritte)');
 const early=vyAfter.slice(0,6);assert.ok(Math.min(...early)>=-2,'kein Hochschleudern nach dem Sturz (vy '+Math.min(...early).toFixed(1)+')');
 assert.ok(p2.hp<hp0-450,'richtig Schaden: '+Math.round(hp0-p2.hp));ok('Sturz bei Frame '+strikeMf+', Schwebe '+hold+' Frames, kein Hochschleudern, '+Math.round(hp0-p2.hp)+' Schaden')}

// 3) Gegner liegt danach am Boden (Knockdown), nicht in der Luft
{const{g,p1,p2,t,combo}=setup();p1.meter=0;combo(10);t(['SUP']);let s=0;while(g.fin&&s++<700){t([]);p2.comboHits=Math.max(p2.comboHits,10)}
 for(let k=0;k<60;k++)t([]);assert.ok(p2.grounded||p2.y>=p2.floor-2,'Gegner ist gelandet');assert.ok(['knockdown','wakeup','idle','ko','hit'].includes(p2.state),'Zustand nach Prall: '+p2.state);ok('Gegner landet am Boden ('+p2.state+')')}

// 4) H!Ts Finisher bleibt unverändert (Blitz + Launcher)
{const{p1,p2,t,combo}=setup('tiger','wolf');p1.meter=0;combo(10);t(['SUP']);assert.equal(p1.move.fx,'finbolt');assert.ok(p1.move.launch&&p1.move.launch.vy<0&&!p1.move.skyBolt.swarm,'H!T: Blitz + Hochschleudern');ok('H!T: weiter Blitz-Kamehameha mit Launcher (exklusiv)')}

// 5) Deterministisch
{const run=()=>{const{g,p1,p2,t,combo}=setup();p1.meter=0;combo(10);const h=p2.hp;t(['SUP']);let s=0;while(g.fin&&s++<700){t([]);p2.comboHits=Math.max(p2.comboHits,10);p2.finDone=true}return[Math.round(h-p2.hp),s,g.frame]};assert.deepEqual(run(),run());ok('deterministisch')}
console.log('Korvus-Finisher-Tests bestanden ('+n+')');
