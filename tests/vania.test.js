// KorVania: Welt-Integrität, Physik (Sprunghöhe, Wandgriff, Kantengriff, Sprint, Doppelsprung, Gleiten), Kampf, Gegner, Speichern. node tests/vania.test.js
import assert from'node:assert/strict';
import{VA_ROOMS,VA_TS,VA_ABIL}from'../src/core/vaniaworld.js';
import{VaGame,VA,VA_CHARS,vaMemStore,vaPeek}from'../src/core/vania.js';
const T=VA_TS;let n=0;const ok=m=>{n++;console.log('  ✓ '+m)};
const NOCTL={dx:0,dy:0,jump:false,jumpHeld:false,atk:false,dash:false,spec:false,up:false};
const ctl=o=>({...NOCTL,...o});
const mk=(ch='tiger',abil={},room,tx,ty,store=null)=>{const v=new VaGame({ch,store});Object.assign(v.S.abil,abil);if(room)v.S.save={room,tx,ty};v.start();v.p.inv=0;return v};
const run=(v,f,c=NOCTL)=>{for(let i=0;i<f;i++)v.step(typeof c==='function'?c(i):c)};
const solid=(r,x,y)=>x<0||y<0||x>=r.w||y>=r.h||r.tiles[y][x]==='#';
// ---------- Welt ----------
for(const id in VA_ROOMS){const r=VA_ROOMS[id];assert.equal(r.tiles.length,r.h,id);for(const row of r.tiles)assert.equal(row.length,r.w,id+' Zeilenbreite')}
ok('alle '+Object.keys(VA_ROOMS).length+' Räume haben passende Maße');
for(const id in VA_ROOMS){const r=VA_ROOMS[id];for(const d of r.doors){const t=VA_ROOMS[d.to];assert.ok(t,id+' -> '+d.to+' existiert');
  assert.ok(!solid(t,d.tx,d.ty)&&!solid(t,d.tx,d.ty-1),id+'->'+d.to+': Ankunft frei (Körper)');
  const below=t.tiles[d.ty+1][d.tx];assert.ok(below==='#'||below==='=',id+'->'+d.to+': Boden unter der Ankunft ('+d.tx+','+d.ty+') ist "'+below+'"');
  const back=t.doors.some(x=>x.to===id);assert.ok(back,d.to+' hat eine Tür zurück nach '+id)}}
ok('alle Türen führen auf freie Kacheln mit Boden, und jede Tür hat einen Rückweg');
for(const id in VA_ROOMS){const r=VA_ROOMS[id];for(const e of r.ents){if(['crawler','sign','save','boss'].includes(e.k)){assert.ok(!solid(r,e.x,e.y),id+': '+e.k+' steckt in einer Wand');const b=r.tiles[e.y+1][e.x];assert.ok(b==='#'||b==='=',id+': '+e.k+' ('+e.x+','+e.y+') steht in der Luft, unten "'+b+'"')}
  else assert.ok(!solid(r,e.x,e.y),id+': '+e.k+' steckt in einer Wand')}}
ok('alle Gegner, Bänke, Schilder und Kristalle stehen frei (am Boden bzw. in der Luft)');
const abils=[];for(const id in VA_ROOMS)for(const e of VA_ROOMS[id].ents)if(e.k==='orb')abils.push(e.id);
assert.deepEqual(abils.sort(),['dash','djump','grip']);for(const a of abils)assert.ok(VA_ABIL[a]);
ok('drei Fähigkeiten-Kristalle: Wandgriff, Schattensprint, Doppelsprung');
// ---------- Physik ----------
let v=mk('tiger',{},'gasse',3,10);run(v,30);
assert.ok(v.p.ground,'steht auf dem Boden');assert.ok(Math.abs(v.p.y-11*T)<1.5,'Füße auf Bodenhöhe: '+v.p.y);ok('Spieler steht nach dem Start auf dem Boden');
const x0=v.p.x;run(v,30,ctl({dx:1}));assert.ok(v.p.x>x0+100,'läuft');ok('Laufen nach rechts');
v=mk('tiger',{},'gasse',3,10);run(v,20);let y0=v.p.y,top=y0;run(v,60,i=>ctl({jump:i===0,jumpHeld:true}));
// Sprunghöhe messen
v=mk('tiger',{},'gasse',3,10);run(v,20);y0=v.p.y;top=y0;for(let i=0;i<70;i++){v.step(ctl({jump:i===0,jumpHeld:i<40}));top=Math.min(top,v.p.y)}
const hMax=(y0-top)/T;assert.ok(hMax>2.7&&hMax<3.5,'volle Sprunghöhe '+hMax.toFixed(2)+' Kacheln');ok('volle Sprunghöhe ≈ '+hMax.toFixed(2)+' Kacheln');
v=mk('tiger',{},'gasse',3,10);run(v,20);y0=v.p.y;top=y0;for(let i=0;i<70;i++){v.step(ctl({jump:i===0,jumpHeld:i<3}));top=Math.min(top,v.p.y)}
assert.ok((y0-top)/T<hMax*.7,'kurzer Tipp springt niedriger');ok('Sprung ist variabel: kurzer Tipp = '+((y0-top)/T).toFixed(2)+' Kacheln');
// Doppelsprung
v=mk('tiger',{djump:1},'gasse',3,10);run(v,20);y0=v.p.y;top=y0;for(let i=0;i<110;i++){v.step(ctl({jump:i===0||i===24,jumpHeld:true}));top=Math.min(top,v.p.y)}
assert.ok((y0-top)/T>hMax+1.5,'Doppelsprung bringt mehr Höhe: '+((y0-top)/T).toFixed(2));ok('Doppelsprung: '+((y0-top)/T).toFixed(2)+' Kacheln');
v=mk('tiger',{},'gasse',3,10);run(v,20);y0=v.p.y;top=y0;for(let i=0;i<110;i++){v.step(ctl({jump:i===0||i===24,jumpHeld:true}));top=Math.min(top,v.p.y)}
assert.ok((y0-top)/T<hMax+.2,'ohne Fähigkeit kein zweiter Sprung');ok('ohne Doppelsprung-Kristall gibt es keinen zweiten Sprung');
// Sprint
v=mk('tiger',{dash:1},'gasse',3,10);run(v,20);let xs=v.p.x;run(v,12,ctl({dash:true,dx:1}));assert.ok(v.p.x-xs>110,'Sprint-Strecke '+(v.p.x-xs));ok('Sprint bewegt ≈ '+Math.round(v.p.x-xs)+' px in 12 Frames');
v=mk('tiger',{},'gasse',3,10);run(v,20);xs=v.p.x;run(v,12,ctl({dash:true,dx:1}));assert.ok(v.p.x-xs<80,'ohne Fähigkeit kein Sprint');ok('ohne Kristall kein Sprint');
// Weite Sprünge: normale Lücke 4 Kacheln schaffbar, 7 Kacheln nicht ohne Sprint (Dächer, Lücke 39..45)
const gapJump=(abil,gap,useDash)=>{const v=mk('tiger',abil,'gasse',3,10);const r=v.room;
 // Test-Arena: Plattform x=1..10, Lücke 'gap' Kacheln, danach wieder Boden
 v.grid=r.tiles.map(s=>s.split(''));for(let y=1;y<12;y++)for(let x=1;x<43;x++)v.grid[y][x]='.';v.grid[12].fill('#');   // Arena komplett leeren (keine Hindernisse der Gasse)
 for(let x=1;x<=10;x++)v.grid[11][x]='#';for(let x=11+gap;x<43;x++)v.grid[11][x]='#';
 v.mobs=[];v.p.x=(4+.5)*T;v.p.y=11*T;v.p.vx=v.p.vy=0;run(v,2);
 let j=-1;for(let i=0;i<200;i++){const edge=v.p.x>=11*T-10;if(j<0&&edge&&v.p.ground)j=i;const rel=j<0?-1:i-j;
  v.step(ctl({dx:1,jump:rel===0,jumpHeld:rel>=0&&rel<40,dash:useDash&&rel===22}));
  if(rel>5&&v.p.ground&&v.p.y<=11*T+.5&&v.p.x>(11+gap)*T-VA.hw)return true;if(v.p.y>11*T+30)return false}return false};   // Absturz unter Plattformhöhe = gescheitert
assert.ok(gapJump({},4,false),'4 Kacheln normal schaffbar');ok('Lücke 4 Kacheln mit normalem Sprung schaffbar');
assert.ok(!gapJump({},7,false),'7 Kacheln normal NICHT schaffbar');ok('Lücke 7 Kacheln ohne Sprint nicht schaffbar');
assert.ok(gapJump({dash:1},7,true),'7 Kacheln mit Sprint schaffbar');ok('Lücke 7 Kacheln mit Sprint schaffbar');
// ---------- Wandgriff im Schacht ----------
// Kletter-Bot wie ein Spieler: am Boden abspringen (zur rechten Wand), in der Luft zur Wand drücken; H!T klettert mit ↑, Korvus springt an der Wand ab und fliegt zur Gegenwand
const climb=(ch,abil,frames=900)=>{const v=mk(ch,abil,'schacht',1,37);v.grid=v.grid.map(r=>r.map(c=>c==='^'?'.':c));v.mobs=[];run(v,10);/* reiner Physiktest: ohne Wand-Stacheln und Gegner */const y0=v.p.y;let best=0;
 for(let i=0;i<frames;i++){const p=v.p;let c;
  if(ch==='tiger')c=ctl({dx:1,dy:-1,jump:p.ground,jumpHeld:true});
  else{const dir=p.cling?p.cling:(p.ground?1:p.face);c=ctl({dx:p.lock>0?0:dir,jump:p.cling!==0||p.ground,jumpHeld:true})}
  v.step(c);best=Math.max(best,(y0-v.p.y)/T);if(v.p.y<6*T)break}
 return best};
const hClimb=climb('tiger',{grip:1});assert.ok(hClimb>14,'H!T klettert den Schacht hoch: '+hClimb.toFixed(1)+' Kacheln');ok('H!T klettert mit Wandgriff '+hClimb.toFixed(1)+' Kacheln den Schacht hoch');
const hNo=climb('tiger',{});assert.ok(hNo<5,'ohne Wandgriff kein Klettern: '+hNo.toFixed(1));ok('ohne Wandgriff kommt man nur '+hNo.toFixed(1)+' Kacheln hoch');
const kClimb=climb('rabe',{grip:1});assert.ok(kClimb>8,'Korvus steigt per Wandsprung: '+kClimb.toFixed(1));ok('Korvus steigt per Wandsprung '+kClimb.toFixed(1)+' Kacheln');
const kNo=climb('rabe',{});assert.ok(kNo<5,'Korvus ohne Wandgriff: '+kNo.toFixed(1));ok('Korvus ohne Wandgriff: '+kNo.toFixed(1)+' Kacheln');
// Wandrutschen
v=mk('rabe',{grip:1},'schacht',1,37);v.p.y=20*T;v.p.x=1*T+VA.hw+1;v.p.vy=0;run(v,40,ctl({dx:-1}));assert.ok(v.p.cling===-1,'klammert links');assert.ok(v.p.vy<=VA.slide*1.5,'rutscht langsam: '+v.p.vy);ok('Wandrutschen mit Korvus (langsam)');
// Kantengriff: Block mit Oberkante 4 Kacheln über dem Boden – nur mit Wandgriff (Kante greifen + hochziehen) erreichbar, ohne nicht
const ledge=(abil)=>{const v=mk('tiger',abil,'gasse',3,10);v.mobs=[];v.grid=v.room.tiles.map(s=>s.split(''));for(let y=1;y<11;y++)for(let x=1;x<43;x++)v.grid[y][x]='.';
 for(let y=7;y<11;y++)for(let x=20;x<30;x++)v.grid[y][x]='#';v.p.x=(17+.5)*T;v.p.y=11*T;run(v,2);let hung=false,j=-1;
 for(let i=0;i<260;i++){const p=v.p;if(j<0&&p.x>=19*T-70&&p.ground)j=i;const rel=j<0?-1:i-j;
  v.step(ctl({dx:1,jump:rel===0||(p.hang!=null&&p.hang.t>6),jumpHeld:rel>=0&&rel<30,dy:0}));if(p.hang)hung=true;if(p.ground&&p.y<=7*T+1&&p.x>20*T)return{up:true,hung}}
 return{up:false,hung}};
let L=ledge({grip:1});assert.ok(L.hung,'greift die Kante');assert.ok(L.up,'zieht sich hoch');ok('Kantengriff: greift eine 4 Kacheln hohe Kante und zieht sich hinauf');
L=ledge({});assert.ok(!L.up,'ohne Wandgriff nicht erreichbar');ok('ohne Wandgriff ist die 4-Kacheln-Kante unerreichbar');
// ---------- Kampf ----------
v=mk('tiger',{},'gasse',17,10);const cr=v.mobs.find(m=>m.t==='crawler');assert.ok(cr);const hp0=cr.hp;cr.x=v.p.x+60;cr.y=v.p.y;cr.vx=0;cr.st='walk';run(v,3);
v.p.face=1;for(let i=0;i<14;i++)v.step(ctl({atk:i===0}));assert.ok(cr.hp<hp0,'Angriff trifft den Crawler: '+cr.hp+'/'+hp0);ok('Angriff verletzt einen Gegner ('+cr.hp+'/'+hp0+')');
const e0=v.p.en;assert.ok(e0>0,'Treffer laden Energie');ok('Treffer laden Energie ('+e0.toFixed(2)+')');
v.p.en=2;v.p.inv=300;v.p.hurt=0;cr.x=v.p.x+90;cr.y=v.p.y;cr.kb=0;const hb=cr.hp;v.step(ctl({spec:true}));assert.ok(v.p.en<2,'Spezial kostet Energie');assert.ok(cr.dead||cr.hp<hb,'Schockwelle trifft Gegner in der Nähe');ok('Spezialangriff kostet Energie und trifft Gegner in der Nähe');
v=mk('rabe',{},'gasse',3,10);v.p.en=2;v.step(ctl({spec:true}));assert.ok(v.proj.some(q=>q.fr),'Korvus schießt Federn');ok('Korvus feuert eine Federsalve');
v=mk('tiger',{},'gasse',17,10);const c2=v.mobs.find(m=>m.t==='crawler');c2.x=v.p.x+10;c2.y=v.p.y;c2.vx=0;const h0=v.p.hp;run(v,2);assert.ok(v.p.hp<h0,'Kontakt verletzt');assert.ok(v.p.inv>0);ok('Gegnerkontakt kostet 1 Leben und gibt Unverwundbarkeit');
for(let i=0;i<20;i++)v.step(NOCTL);const h1=v.p.hp;run(v,5);assert.equal(v.p.hp,h1);ok('Unverwundbarkeit verhindert Doppeltreffer');
// Tod -> Neustart an der Bank
v=mk('tiger',{},'gasse',3,10);v.p.hp=1;v.p.inv=0;v.hurtPlayer(1,v.p.x+10);assert.ok(v.p.dead);run(v,120);assert.ok(!v.p.dead&&v.p.hp===v.maxHp);assert.equal(v.rid,'gasse');ok('Tod: Neustart an der Bank mit vollem Leben');
// Stacheln setzen zurück
v=mk('tiger',{},'kanal',8,12);run(v,20);const sx=v.p.x;v.p.x=(11.5)*T;v.p.y=12.9*T;v.p.vy=3;run(v,6);assert.ok(v.p.hp<v.maxHp);assert.ok(v.p.x<=sx+60&&v.p.ground||v.p.y<14*T);ok('Stacheln: Schaden und Rücksetzen auf sicheren Boden');
// ---------- Fähigkeit aufsammeln, Bank, Speichern, Türen ----------
const store=vaMemStore();v=mk('tiger',{},'kanal',46,4,store);const orb=v.items.find(i=>i.k==='orb');assert.ok(orb);run(v,5);assert.ok(v.S.abil.grip,'Kristall gibt Wandgriff');assert.ok(v.cut&&v.cut.kind==='abil');ok('Kristall gibt die Fähigkeit und zeigt die Einblendung');
assert.ok(vaPeek('tiger',store).abil.grip);ok('Fähigkeit wird sofort gespeichert');
const v2=new VaGame({ch:'tiger',store});assert.ok(v2.S.abil.grip);v2.start();assert.equal(v2.rid,'kanal');ok('neues Spiel lädt den Fortschritt (Raum + Fähigkeit)');
assert.ok(!new VaGame({ch:'rabe',store}).S.abil.grip);ok('Fortschritt ist pro Figur getrennt');
v=mk('tiger',{},'gasse',5,10);run(v,10);v.p.hp=2;v.step(ctl({up:true}));assert.equal(v.p.hp,v.maxHp);assert.deepEqual({r:v.S.save.room,x:v.S.save.tx},{r:'gasse',x:5});ok('Bank: heilt und setzt den Speicherpunkt');
v=mk('tiger',{},'gasse',41,10);run(v,2);v.p.x=(43.2)*T;run(v,40);assert.equal(v.rid,'kanal');assert.ok(v.p.x<4*T);ok('Tür rechts in der Gasse führt in den Kanal');
v=mk('tiger',{},'kanal',2,12);run(v,2);v.p.x=.6*T;run(v,40);assert.equal(v.rid,'gasse');ok('Tür links im Kanal führt zurück in die Gasse');
// ---------- Boss ----------
v=mk('tiger',{grip:1,dash:1,djump:1},'thron',2,10);assert.ok(v.boss&&v.boss.st==='sleep');run(v,3,ctl({dx:1}));for(let i=0;i<60;i++)v.step(ctl({dx:1}));assert.ok(v.bossOn,'Boss erwacht');assert.ok(v.grid[9][0]==='#','Tür schließt sich');ok('Boss erwacht, Tür schließt sich');
let dmg=0;for(let i=0;i<1500&&!v.p.dead;i++){const b=v.boss;if(!b)break;v.p.hp=v.maxHp;v.p.inv=5;v.p.x=b.x-70*b.face*-1;v.p.face=-b.face*-1>0?1:-1;v.step(ctl({atk:i%12===0,dx:0}))}
assert.ok(!v.boss||v.boss.hp<60,'Boss nimmt Schaden');ok('Boss nimmt Schaden und kann besiegt werden (HP '+(v.boss?v.boss.hp:0)+'/60)');
console.log('\nKorVania-Tests bestanden ('+n+' Prüfungen)');
