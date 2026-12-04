// KorVania – Welt: Räume, Fähigkeiten, Farbthemen. Reine Daten (kein DOM) -> headless testbar.
// Koordinaten in KACHELN (VA_TS = 48 px), y von OBEN. Jeder Raum hat automatisch eine Rand-Mauer; Durchgänge entstehen mit door().
// Kachel-Zeichen: '#' fest · '=' Plattform (von unten durchspringbar) · '^' Stacheln · '.' leer.
// Entities (ent): crawler/flyer (Gegner) · orb (Fähigkeit: id) · heart (Herz-Container) · save (Rastbank) · sign (Hinweis) · boss.
// Fähigkeits-Reihenfolge: WANDGRIFF (Kanal) -> SCHATTENSPRINT (Dächer, nur mit Wandgriff erreichbar) -> DOPPELSPRUNG (Kran, braucht Sprint) -> Boss.
export const VA_TS=48;
export const VA_ABIL={
 grip:{name:'WANDGRIFF',col:'#5dffe0',text:['Du hältst dich jetzt an Wänden fest, rutschst langsam und springst ab.','Kanten greifst du und ziehst dich hoch. H!T klettert sogar hinauf (↑ ↓).']},
 dash:{name:'SCHATTENSPRINT',col:'#ff7ae6',text:['Ein Blitz-Sprint am Boden und in der Luft (O / Umschalt).','Er trägt dich über Lücken, die ein Sprung nie schafft – einmal pro Luftphase.']},
 djump:{name:'DOPPELSPRUNG',col:'#ffd45a',text:['Ein zweiter Sprung mitten in der Luft.','Jetzt erreichst du die hohen Kanten, die vorher unerreichbar waren.']}};
export const VA_THEMES={
 gasse:{bg:['#0b0d24','#1b1043'],tile:'#13112f',edge:'#7a63ff',acc:'#5dffe0',fog:'122,99,255',name:'Neon-Gasse'},
 kanal:{bg:['#05141b','#0a2b2d'],tile:'#0c2026',edge:'#3fe0c0',acc:'#7affd9',fog:'63,224,192',name:'Kanal'},
 schacht:{bg:['#090a1d','#15153c'],tile:'#12142e',edge:'#8fa0ff',acc:'#bcc6ff',fog:'143,160,255',name:'Schacht'},
 daecher:{bg:['#130829','#401452'],tile:'#1a0e33',edge:'#ff7ae6',acc:'#ffb0f0',fog:'255,122,230',name:'Dächer'},
 kran:{bg:['#0b1424','#1d2c48'],tile:'#10192b',edge:'#ffb347',acc:'#ffd699',fog:'255,179,71',name:'Kran'},
 vorhof:{bg:['#160a1b','#2c1032'],tile:'#1e0f26',edge:'#ffd45a',acc:'#fff0a8',fog:'255,212,90',name:'Vorhof'},
 thron:{bg:['#1a0610','#3d0c22'],tile:'#24101a',edge:'#ff4a5e',acc:'#ff9aa6',fog:'255,74,94',name:'Thronsaal'}};
export const VA_ROOMS={};
function room(id,name,w,h,theme,map,fn){
 const t=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>(x===0||y===0||x===w-1||y===h-1)?'#':'.'));
 const r={id,name,w,h,theme,map,doors:[],ents:[]},set=(x,y,c)=>{if(x>=0&&y>=0&&x<w&&y<h)t[y][x]=c};
 const B={w,h,
  rect(c,x,y,rw,rh){for(let j=0;j<rh;j++)for(let i=0;i<rw;i++)set(x+i,y+j,c)},
  solid(x,y,rw,rh){this.rect('#',x,y,rw,rh)},clear(x,y,rw,rh){this.rect('.',x,y,rw,rh)},
  plat(x,y,n){this.rect('=',x,y,n,1)},spikes(x,y,n){this.rect('^',x,y,n,1)},
  floor(y){this.solid(1,y,w-2,h-1-y)},   // fester Boden ab Reihe y bis zur unteren Mauer
  door(side,pos,len,to,tx,ty,face=1){let z;   // Durchgang in der Rand-Mauer; (tx,ty) = Ankunftskachel im Zielraum (Füße am Unterrand der Kachel)
   if(side==='L'){this.clear(0,pos,1,len);z={x:0,y:pos,w:1,h:len}}else if(side==='R'){this.clear(w-1,pos,1,len);z={x:w-1,y:pos,w:1,h:len}}
   else if(side==='T'){this.clear(pos,0,len,1);z={x:pos,y:0,w:len,h:1}}else{this.clear(pos,h-1,len,1);z={x:pos,y:h-1,w:len,h:1}}
   r.doors.push({...z,to,tx,ty,face})},
  ent(k,x,y,o){r.ents.push({k,x,y,...o})}};
 fn(B);r.tiles=t.map(a=>a.join(''));VA_ROOMS[id]=r}

// 1 · NEON-GASSE – Start, Bank, die ersten Gegner, Bedienungshinweise
room('gasse','NEON-GASSE',44,13,'gasse',{x:0,y:5,w:9,h:3},B=>{
 B.floor(11);B.solid(15,10,2,1);B.solid(22,9,3,2);B.plat(26,7,4);B.solid(32,10,2,1);
 B.door('R',8,3,'kanal',2,12,1);
 B.ent('save',5,10);
 B.ent('sign',2,10,{text:'A / D oder ← → = Laufen  ·  LEERTASTE oder K = Springen (länger halten = höher)  ·  J = Angriff'});
 B.ent('sign',12,10,{text:'In der Luft ↓ (S) halten + J = Pogo-Stoß auf Gegnern und Stacheln. U = Spezialangriff (braucht Energie).'});
 B.ent('sign',40,10,{text:'Weiter nach rechts – dort liegt der Kanal. Setz dich auf Bänken mit ↑ (Heilung + Speicherpunkt).'});
 B.ent('crawler',19,10);B.ent('crawler',29,10);B.ent('flyer',37,6)});

// 2 · KANAL – Stachelgruben, WANDGRIFF-Kristall, Herz-Versteck (braucht später den Doppelsprung)
room('kanal','KANAL',56,15,'kanal',{x:9,y:5,w:11,h:3},B=>{
 B.floor(13);B.clear(10,13,4,1);B.spikes(10,13,4);B.clear(22,13,4,1);B.spikes(22,13,4);
 B.solid(28,11,6,2);B.plat(30,9,3);B.plat(35,7,3);B.plat(40,5,3);B.solid(44,5,5,1);B.ent('orb',46,4,{id:'grip'});
 B.plat(7,11,3);B.plat(3,9,3);B.solid(1,3,6,1);B.ent('heart',3,2,{id:'heart_kanal'});   // 6 Reihen über der obersten Plattform: nur mit Doppelsprung
 B.door('L',10,3,'gasse',41,10,-1);B.door('R',10,3,'schacht',1,37,1);
 B.ent('save',52,12);B.ent('crawler',17,12);B.ent('crawler',31,10);B.ent('crawler',46,12);B.ent('flyer',24,7);B.ent('flyer',40,9);
 B.ent('sign',48,12,{text:'Der Schacht dahinter ist glatt und hoch – ohne Griff kommst du nicht hinauf.'})});

// 3 · SCHACHT – 5 Kacheln breit, 38 hoch: nur mit WANDGRIFF zu erklimmen (Wandsprung oder bei H!T klettern); Stacheln an den Wänden
room('schacht','SCHACHT',7,40,'schacht',{x:20,y:0,w:2,h:8},B=>{
 B.floor(38);B.door('L',35,3,'kanal',53,12,-1);
 B.solid(1,22,2,1);B.ent('save',2,21);B.spikes(5,28,2);B.spikes(1,15,2);
 B.solid(3,4,3,1);B.door('R',1,3,'daecher',2,10,1);
 B.ent('flyer',3,31);B.ent('flyer',3,18);B.ent('flyer',4,9)});

// 4 · DÄCHER – Lücken über Stacheln; SCHATTENSPRINT-Kristall auf der Säule (Wandsprung-Schacht); die breite Lücke braucht den Sprint
room('daecher','DÄCHER',66,18,'daecher',{x:22,y:0,w:13,h:4},B=>{
 B.solid(1,11,12,5);B.spikes(13,16,4);
 B.solid(17,11,10,5);B.solid(19,5,1,4);B.solid(23,5,2,6);B.ent('orb',23,4,{id:'dash'});   // Doppel-Wand: Eingang rechts unten (Reihen 9-10)
 B.spikes(27,16,4);B.solid(31,12,8,4);
 B.spikes(39,16,7);                                  // 7 Kacheln breit: nur mit Sprint
 B.solid(46,12,10,4);B.spikes(56,16,4);B.solid(60,11,5,5);
 B.door('L',8,3,'schacht',5,3,-1);B.door('R',8,3,'kran',2,26,1);
 B.ent('crawler',25,10);B.ent('crawler',34,11);B.ent('crawler',50,11);B.ent('save',62,10);
 B.ent('flyer',15,8);B.ent('flyer',29,9);B.ent('flyer',42,8);
 B.ent('sign',3,10,{text:'Vorsicht: Stacheln unten. Auf der Säule links des Turms glimmt etwas …'})});

// 5 · KRAN – unten Halle, links Schacht, oben ein Deck mit 7-Kacheln-Lücke (Sprint) zum DOPPELSPRUNG-Kristall
room('kran','KRAN',40,30,'kran',{x:35,y:0,w:8,h:6},B=>{
 B.floor(27);B.solid(6,6,1,18);B.solid(6,5,12,1);B.solid(25,5,14,1);B.plat(14,20,5);B.plat(26,16,6);
 B.door('L',24,3,'daecher',63,10,-1);B.door('R',2,3,'vorhof',2,12,1);
 B.ent('orb',28,4,{id:'djump'});B.ent('save',9,26);
 B.ent('crawler',15,26);B.ent('crawler',28,26);B.ent('crawler',34,26);B.ent('flyer',20,12);B.ent('flyer',30,9);B.ent('flyer',3,18);B.ent('flyer',3,9)});

// 6 · VORHOF – Bank, Gegner, zweites Herz (6 Reihen über der Plattform: Doppelsprung), Tür zum Boss
room('vorhof','VORHOF DES THRONS',36,16,'vorhof',{x:43,y:0,w:7,h:3},B=>{
 B.floor(13);B.solid(10,11,2,2);B.solid(18,11,2,2);B.plat(20,11,3);B.plat(25,9,3);B.solid(28,3,6,1);B.ent('heart',30,2,{id:'heart_vorhof'});
 B.door('L',10,3,'kran',37,4,-1);B.door('R',10,3,'thron',2,10,1);
 B.ent('save',4,12);B.ent('crawler',14,12);B.ent('crawler',24,12);B.ent('flyer',18,6);B.ent('flyer',30,8);
 B.ent('sign',32,12,{text:'Hinter dieser Tür wartet der Alpha. Ruh dich auf der Bank aus – danach gibt es kein Zurück, bis er fällt.'})});

// 7 · THRONSAAL – Bosskampf gegen den ALPHA-MANTIS (die Tür links schließt sich)
room('thron','THRONSAAL',32,13,'thron',{x:50,y:0,w:6,h:3},B=>{
 B.floor(11);B.door('L',8,3,'vorhof',33,12,-1);B.ent('boss',22,10)});

export const VA_START={room:'gasse',tx:3,ty:10};
