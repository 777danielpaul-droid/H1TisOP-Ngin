import{Game}from'../src/core/game.js';import{Fighter}from'../src/core/fighter.js';import{InputBuffer}from'../src/core/input.js';import{CHARACTERS}from'../src/core/characters.js';
function run(label,keys,meter=0){const i1=new InputBuffer(),i2=new InputBuffer();
 const p1=new Fighter({char:CHARACTERS.anubis,x:300,facing:1,input:i1}),p2=new Fighter({char:CHARACTERS.wolf,x:900,facing:-1,input:i2});
 const g=new Game(p1,p2);g.stamPref=true;while(g.phase!=='fight'){i1.feed(0,0,[]);i2.feed(0,0,[]);g.step()}
 p1.meter=meter;const t=(pr=[])=>{const fz=g.hitstop>0||g.superFlash>0;i1.feed(0,0,pr,fz);i2.feed(0,0,[],fz);g.step()};
 t(keys);let s=0;while(!g.projectiles.length&&s++<80)t([]);
 const pr=g.projectiles[0];console.log(label.padEnd(18),pr?`w=${pr.w} h=${pr.h} dmg=${pr.def&&pr.def.dmg} look=${pr.def&&pr.def.look} vx=${pr.def&&pr.def.vx} move=${p1.moveName} anim=${p1.anim}`:'(kein Projektil)')}
run('Special neutral',['S']);run('Special J (schnell)',['S','L']);run('Special L (stark)',['S','H']);run('Hyper',['SUP'],100);
const A=CHARACTERS.anubis.mods;console.log('Daten fireball:',JSON.stringify({w:A.fireball.proj.w,h:A.fireball.proj.h,dmg:A.fireball.proj.dmg,keys:Object.keys(A.fireball)}));
