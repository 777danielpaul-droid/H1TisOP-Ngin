// KorVania – Spiellogik (eigene Plattformer-Physik, unabhängig vom Kampfsystem). Kein DOM -> headless testbar (tests/vania.test.js).
// Ablauf: new VaGame({ch:'tiger'|'rabe',store,sfx}) -> start() -> pro Frame step(ctl). ctl = {dx,dy,jump(Flanke),jumpHeld,atk,dash,spec,up(Flanke),any}.
import{VA_TS,VA_ROOMS,VA_ABIL,VA_START}from'./vaniaworld.js';
const T=VA_TS;
export const VA={g:.62,maxFall:14,run:5.2,acc:.7,fric:.8,airAcc:.55,jump:-13.6,cut:.45,coyote:6,buf:7,djump:-12,dashV:14,dashT:10,dashCd:26,slide:2.4,wjV:-12.6,wjVx:6,wjLock:9,climb:2.6,glide:2,hw:16,hh:80,inv:70};
// Spielfiguren: Hit (Tiger) klettert mit den Krallen Wände hoch, Korvus (Rabe) gleitet und schießt Federn. spec = Spezialangriff (kostet 1 Energie)
export const VA_CHARS={
 tiger:{id:'tiger',name:'H!T',desc:'Krallen-Kämpfer · klettert Wände hoch · Schockwelle',spr:'tiger',col:'#3fe0ff',dmg:2,reach:72,cd:15,climb:true,glide:false,spec:'shock',scale:.54},
 rabe:{id:'rabe',name:'KORVUS',desc:'Schattenrabe · Gleitflug · Federsalve',spr:'rabe',col:'#b46bff',dmg:1,reach:62,cd:10,climb:false,glide:true,spec:'feather',scale:.5}};
const vaClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const vaOv=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];   // Rechtecke [l,t,r,b]
export function vaMemStore(){const m={};return{getItem:k=>(k in m?m[k]:null),setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}}
const vaFreshSave=()=>({abil:{},hearts:0,got:{},seen:{},save:{room:VA_START.room,tx:VA_START.tx,ty:VA_START.ty},boss:false,t:0});
export function vaSaveKey(ch){return'hitisop.vania.'+ch}
export function vaPeek(ch,store){try{const s=JSON.parse(store.getItem(vaSaveKey(ch))||'null');return s&&s.save?s:null}catch(e){return null}}
const MOBS={crawler:{hw:24,hh:56,hp:4,dmg:1},flyer:{hw:22,hh:46,hp:3,dmg:1},boss:{hw:40,hh:134,hp:60,dmg:1}};
export class VaGame{
 constructor({ch='tiger',store=null,sfx=()=>{}}={}){this.ch=VA_CHARS[ch]?ch:'tiger';this.cd=VA_CHARS[this.ch];this.store=store;this.sfx=sfx;
  this.S=(store&&vaPeek(this.ch,store))||vaFreshSave();for(const k in vaFreshSave())if(this.S[k]===undefined)this.S[k]=vaFreshSave()[k];
  this.fx=[];this.pops=[];this.shake=0;this.flash=0;this.fade=0;this.cut=null;this.tr=null;this.win=null;this.title=null;this.slow=0;this.frame=0;this.cam={x:0,y:0};this.paused=false;this.mode='play'}
 get abil(){return this.S.abil}
 get maxHp(){return 5+this.S.hearts}
 // ---------- Speichern ----------
 saveNow(){if(!this.store)return;try{this.store.setItem(vaSaveKey(this.ch),JSON.stringify(this.S))}catch(e){}}
 erase(){if(this.store)try{this.store.removeItem(vaSaveKey(this.ch))}catch(e){}this.S=vaFreshSave()}
 // ---------- Start / Raumwechsel ----------
 start(){const s=this.S.save;this.p=this.newPlayer();this.loadRoom(s.room,s.tx,s.ty,1);this.p.hp=this.maxHp;this.p.en=0;this.camSnap();this.fade=1}
 newPlayer(){return{x:0,y:0,vx:0,vy:0,face:1,hp:this.maxHp,en:0,ground:false,coy:0,jb:0,dj:false,dashT:0,dashCd:0,dashDir:1,dashOk:true,cling:0,hang:null,hangCd:0,lock:0,inv:0,hurt:0,atkT:0,atk:null,cmb:0,cmbN:0,sf:0,air:0,gl:false,dead:0,safe:null,anim:'idle',au:0,jumping:false,rest:0,climbT:0}}
 loadRoom(id,tx,ty,face){const r=VA_ROOMS[id];if(!r)return;this.room=r;this.rid=id;this.rw=r.w;this.rh=r.h;this.grid=r.tiles.map(s=>s.split(''));
  this.mobs=[];this.items=[];this.proj=[];this.fx=[];this.boss=null;this.near=null;this.bench=null;this.bossOn=false;
  this.S.seen[id]=1;
  for(const e of r.ents){const px=(e.x+.5)*T,py=(e.y+1)*T;
   if(e.k==='crawler'||e.k==='flyer'){const d=MOBS[e.k];this.mobs.push({t:e.k,x:px,y:py,ax:px,ay:py-60,vx:0,vy:0,hw:d.hw,hh:d.hh,hp:d.hp,max:d.hp,dmg:d.dmg,face:Math.random()<.5?1:-1,fl:0,kb:0,tm:Math.random()*100|0,st:'walk',dead:0})}
   else if(e.k==='boss'){if(!this.S.boss){const d=MOBS.boss,m={t:'boss',x:px,y:py,vx:0,vy:0,hw:d.hw,hh:d.hh,hp:d.hp,max:d.hp,dmg:d.dmg,face:-1,fl:0,kb:0,tm:0,st:'sleep',cd:70,dead:0,sum:false,air:false};this.mobs.push(m);this.boss=m}}
   else if(e.k==='orb'){if(!this.S.got[this.rid+':'+e.id])this.items.push({k:'orb',id:e.id,x:px,y:py-34,t:0})}
   else if(e.k==='heart'){if(!this.S.got[e.id])this.items.push({k:'heart',id:e.id,x:px,y:py-30,t:0})}
   else if(e.k==='save'){this.items.push({k:'save',x:px,y:py-26,t:0})}
   else if(e.k==='sign'){this.items.push({k:'sign',x:px,y:py-40,text:e.text,t:0})}}
  const p=this.p;p.x=(tx+.5)*T;p.y=(ty+1)*T;p.vx=p.vy=0;p.face=face||1;p.hang=null;p.cling=0;p.dashT=0;p.safe={x:p.x,y:p.y,face:p.face};p.safeT=0;p.inv=Math.max(p.inv,20);
  this.title={txt:r.name,t:150};this.camSnap()}
 // ---------- Kacheln & Kollision ----------
 tile(tx,ty){if(ty<0||tx<0||tx>=this.rw||ty>=this.rh)return'#';return this.grid[ty][tx]}
 hitSolid(l,t,r,b){const x0=Math.floor(l/T),x1=Math.floor((r-.001)/T),y0=Math.floor(t/T),y1=Math.floor((b-.001)/T);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(this.tile(i,j)==='#')return true;return false}
 solidAt(x,y){return this.tile(Math.floor(x/T),Math.floor(y/T))==='#'}
 floorAt(x,y){const c=this.tile(Math.floor(x/T),Math.floor(y/T));return c==='#'||c==='='}
 moveX(e,dx){e.x+=dx;const hw=e.hw||VA.hw,hh=e.hh||VA.hh;if(!this.hitSolid(e.x-hw,e.y-hh,e.x+hw,e.y-.01))return false;
  if(dx>0)e.x=Math.floor((e.x+hw)/T)*T-hw-.001;else e.x=(Math.floor((e.x-hw)/T)+1)*T+hw+.001;e.vx=0;return true}
 moveY(e,dy,drop){const hw=e.hw||VA.hw,hh=e.hh||VA.hh,oy=e.y;e.y+=dy;e.ground=false;
  if(dy>=0){const row=Math.floor((e.y-.001)/T);let hit=this.hitSolid(e.x-hw,e.y-hh,e.x+hw,e.y-.001)&&this.hitSolid(e.x-hw,e.y-2,e.x+hw,e.y-.001);
   if(!hit&&!drop&&dy>0){const c0=Math.floor((e.x-hw)/T),c1=Math.floor((e.x+hw-.001)/T);for(let i=c0;i<=c1;i++)if(this.tile(i,row)==='='&&oy<=row*T+.5&&e.y>row*T){hit=true;break}}
   if(hit){e.y=row*T;e.vy=0;e.ground=true;return true}}
  else if(this.hitSolid(e.x-hw,e.y-hh,e.x+hw,e.y-hh+2)||this.hitSolid(e.x-hw,e.y-hh,e.x+hw,e.y-.01)){e.y=(Math.floor((e.y-hh)/T)+1)*T+hh+.001;e.vy=0;return true}
  return false}
 wallSide(e,dir){const hw=e.hw||VA.hw,hh=e.hh||VA.hh;return this.hitSolid(e.x+dir*(hw+2)-1,e.y-hh*.7,e.x+dir*(hw+2)+1,e.y-12)}
 hazard(e){const hw=(e.hw||VA.hw)-5,hh=e.hh||VA.hh,x0=Math.floor((e.x-hw)/T),x1=Math.floor((e.x+hw)/T),y0=Math.floor((e.y-hh+12)/T),y1=Math.floor((e.y-5)/T);
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(this.tile(i,j)==='^'){const top=j*T+14;if(e.y-5>top&&e.x+hw>i*T+6&&e.x-hw<i*T+T-6)return true}return false}
 // ---------- Effekte ----------
 spark(x,y,n,c,sp=5,l=22){for(let i=0;i<n;i++){const a=Math.random()*6.283,s=(.4+Math.random())*sp;this.fx.push({k:'sp',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,l,m:l,c,s:2+Math.random()*3})}}
 ring(x,y,c,r=90){this.fx.push({k:'ring',x,y,l:20,m:20,c,r})}
 pop(x,y,txt,col='#fff'){this.pops.push({x,y,txt,col,t:0})}
 // ---------- Frame ----------
 step(c){if(this.paused||this.mode!=='play'||!this.p)return;this.frame++;this.S.t++;
  if(this.slow>0){this.slow--;if(this.frame%3)return}
  if(this.shake>0)this.shake*=.86;if(this.flash>0)this.flash--;if(this.title&&--this.title.t<=0)this.title=null;
  for(const q of this.pops)q.t++;this.pops=this.pops.filter(q=>q.t<60);
  for(const f of this.fx){f.l--;if(f.k==='sp'){f.x+=f.vx;f.y+=f.vy;f.vy+=.18;f.vx*=.97}}this.fx=this.fx.filter(f=>f.l>0);
  if(this.fade>0)this.fade=Math.max(0,this.fade-.07);
  if(this.cut){this.cut.t++;if(this.cut.t>70&&(c.jump||c.atk||c.dash||c.up)||this.cut.t>420){this.cut=null}this.camUpdate();return}
  if(this.tr){this.tr.t++;this.fade=Math.min(1,this.tr.t/10);if(this.tr.t===10){const t=this.tr;this.loadRoom(t.to,t.tx,t.ty,t.face);this.fade=1}if(this.tr&&this.tr.t>=11)this.tr=null;this.camUpdate();return}
  if(this.p.dead){this.stepDead();this.camUpdate();return}
  this.stepPlayer(c);this.stepMobs();this.stepProj();this.stepItems(c);this.stepDoors();this.camUpdate()}
 stepDead(){const p=this.p;p.dead++;p.vy=Math.min(VA.maxFall,p.vy+VA.g);p.vx*=.9;this.moveX(p,p.vx);this.moveY(p,p.vy);if(p.dead>40)this.fade=Math.max(this.fade,(p.dead-40)/36);
  if(p.dead>78){const s=this.S.save,keep=this.p;this.p=this.newPlayer();this.loadRoom(s.room,s.tx,s.ty,1);this.p.hp=this.maxHp;this.fade=1;this.camSnap()}}
 hurtPlayer(d,fromX,spike){const p=this.p;if(p.inv>0||p.dead)return false;p.hp-=d;p.inv=VA.inv;p.hurt=16;p.hang=null;p.cling=0;p.dashT=0;p.atk=null;
  const s=p.x>=fromX?1:-1;p.vx=s*5.5;p.vy=-6.5;this.shake=11;this.flash=3;this.spark(p.x,p.y-50,14,'#ff5a7a',6);this.sfx('block_guard',{vol:.7});
  if(p.hp<=0){p.hp=0;p.dead=1;p.vx=s*3;p.vy=-9;this.sfx('heavy_hit_impact',{vol:.8});this.ring(p.x,p.y-50,'#ff5a7a',150);return true}
  if(spike&&p.safe){p.x=p.safe.x;p.y=p.safe.y;p.vx=p.vy=0;p.inv=VA.inv}
  return true}
 // ---------- Spieler ----------
 stepPlayer(c){const p=this.p,A=this.S.abil,cd=this.cd;p.sf++;
  for(const k of['inv','hurt','dashCd','atkT','cmb','coy','lock','hangCd'])if(p[k]>0)p[k]--;
  if(c.jump)p.jb=VA.buf;else if(p.jb>0)p.jb--;
  if(p.hang){this.stepHang(c);this.finishPlayer(c);return}
  const stag=p.hurt>8;
  if(p.dashT>0){p.dashT--;p.vx=p.dashDir*VA.dashV;p.vy=0;if(this.moveX(p,p.vx)){p.dashT=0}this.moveY(p,0);p.anim=p.ground?'dash':'airdash';
   if(p.sf%2)this.fx.push({k:'gh',x:p.x,y:p.y,f:p.dashDir,l:10,m:10});if(p.dashT===0)p.vx=p.dashDir*VA.run*.7;this.finishPlayer(c);return}
  // Seitwärts
  const dir=stag?0:c.dx,top=cd.glide&&p.gl?VA.run*1.12:VA.run;
  if(p.lock<=0&&!stag){if(dir){p.vx+=vaClamp(dir*top-p.vx,-(p.ground?VA.acc:VA.airAcc),p.ground?VA.acc:VA.airAcc);p.face=dir}else p.vx*=p.ground?VA.fric:.92;if(Math.abs(p.vx)<.12)p.vx=0}
  // Boden / Coyote
  if(p.ground){p.coy=VA.coyote;p.dj=false;p.dashOk=true;p.air=0;p.gl=false}else p.air++;
  // Wand (Wandgriff): Klammern nur in der Luft, gegen die Wand gedrückt
  const wd=(!p.ground&&A.grip&&p.hangCd<=0&&!stag)?(this.wallSide(p,dir||p.face)&&(dir||0)!==0?dir:0):0;
  // Sprung
  const dropOK=c.dy>0&&c.jump&&p.ground&&this.tile(Math.floor(p.x/T),Math.floor((p.y+2)/T))==='=';if(dropOK){p.jb=0;p.ground=false;p.y+=2}   // Plattform durchfallen: Runter + Sprung
  if(p.jb>0&&!stag){
   if(p.ground||p.coy>0){p.vy=VA.jump;p.jb=0;p.coy=0;p.jumping=true;p.ground=false;this.sfx('whoosh_light',{vol:.35,rate:1.3});this.spark(p.x,p.y,5,'#fff',2,12)}
   else if(p.cling&&A.grip){p.vx=-p.cling*VA.wjVx;p.vy=VA.wjV*(cd.glide?1.04:1);p.face=-p.cling;p.lock=VA.wjLock;p.cling=0;p.jb=0;p.jumping=true;p.dashOk=true;this.sfx('whoosh_light',{vol:.45,rate:1.5});this.spark(p.x-p.face*14,p.y-50,7,cd.col,3,14)}
   else if(A.djump&&!p.dj){p.vy=VA.djump;p.dj=true;p.jb=0;p.jumping=true;p.gl=false;this.sfx('whoosh_light',{vol:.4,rate:1.6});this.ring(p.x,p.y-10,cd.col,50)}}
  if(!c.jumpHeld&&p.vy<0&&p.jumping){p.vy*=VA.cut;p.jumping=false}
  if(p.vy>=0)p.jumping=false;
  // Dash
  if(c.dash&&A.dash&&p.dashCd<=0&&p.dashOk&&!stag){p.dashT=VA.dashT;p.dashDir=c.dx||p.face;p.face=p.dashDir;p.dashCd=VA.dashCd;p.dashOk=false;p.cling=0;p.lock=0;this.sfx('dash',{vol:.7,rate:.9});this.ring(p.x,p.y-40,'#ff7ae6',70)}
  // Schwerkraft, Gleiten, Wandrutschen/-klettern
  p.vy=Math.min(VA.maxFall,p.vy+VA.g);
  p.gl=!!(cd.glide&&!p.ground&&c.jumpHeld&&p.vy>1&&p.air>10&&!p.cling);if(p.gl)p.vy=Math.min(p.vy,VA.glide);
  const wasCling=p.cling;p.cling=0;
  if(wd&&p.vy>-1){p.cling=wd;p.face=wd;
   if(cd.climb){p.vy=c.dy<0?-VA.climb:c.dy>0?VA.climb*1.5:0;}else p.vy=Math.min(p.vy,VA.slide*(wasCling?1:1.4))}
  // Bewegen
  this.moveX(p,p.vx);const g0=p.ground;this.moveY(p,p.vy,dropOK||p.dropT>0);if(dropOK)p.dropT=8;else if(p.dropT>0)p.dropT--;   // kurz weiter durchfallen, bis die Plattform unten ist
  if(p.cling&&p.ground)p.cling=0;
  // Kantengriff
  if(A.grip&&!p.ground&&p.vy>=0&&p.hangCd<=0&&c.dy<=0&&c.dx===p.face&&!stag)this.tryHang(c);   // Kante hat Vorrang vor dem Klammern
  p.anim=this.pickAnim(c);this.finishPlayer(c)}
 tryHang(c){const p=this.p,d=p.face,fx=p.x+d*(VA.hw+3),hy=p.y-VA.hh+8;let top=-1;
  // Kante suchen: erste feste Kachel vor den Händen, über der Luft ist; Hände dürfen bis 30 px über und 18 px unter der Oberkante sein (großzügig, damit knappe Sprünge greifen)
  for(let yy=hy-18;yy<=hy+30;yy+=3){if(this.solidAt(fx,yy)&&!this.solidAt(fx,Math.floor(yy/T)*T-3)){top=Math.floor(yy/T)*T;break}}
  if(top<0||top-hy>30||hy-top>18)return false;
  const ex=d>0?Math.floor(fx/T)*T:(Math.floor(fx/T)+1)*T;
  if(this.hitSolid(ex+d*(VA.hw+4)-VA.hw,top-VA.hh,ex+d*(VA.hw+4)+VA.hw,top-1))return false;
  p.hang={d,top,ex,t:0,up:0};p.x=ex-d*(VA.hw+1);p.y=top+VA.hh-4;p.vx=p.vy=0;p.dj=false;p.dashOk=true;p.cling=0;p.gl=false;this.sfx('block_guard',{vol:.3,rate:1.8});this.spark(ex,top,5,this.cd.col,2,12);return true}
 stepHang(c){const p=this.p,h=p.hang;h.t++;p.anim='hang';p.vx=p.vy=0;
  if(h.up){h.up++;const k=h.up/12;p.x=h.sx+(h.tx-h.sx)*k;p.y=h.sy+(h.ty-h.sy)*k-Math.sin(k*3.14)*14;if(h.up>=12){p.hang=null;p.x=h.tx;p.y=h.ty;p.hangCd=14;p.ground=true;p.vy=0}return}
  if(c.jump||c.dy<0){h.up=1;h.sx=p.x;h.sy=p.y;h.tx=h.ex+h.d*(VA.hw+3);h.ty=h.top;p.jb=0;this.sfx('whoosh_light',{vol:.35,rate:1.4});return}
  if(c.dy>0||c.dx*h.d<0){p.hang=null;p.hangCd=18;p.vy=1}}
 pickAnim(c){const p=this.p;if(p.hurt>8)return'hit';if(p.atk)return p.atk.anim;if(p.cling)return'cling';
  if(!p.ground)return p.gl?'glide':'air';if(Math.abs(p.vx)>.6)return'walk';return c.dy>0?'crouch':'idle'}
 finishPlayer(c){const p=this.p;
  // Angriff
  if(c.atk&&p.atkT<=0&&!p.hang&&p.hurt<=8&&p.dashT<=0)this.startAttack(c);
  if(c.spec&&!p.hang&&p.hurt<=8&&p.dashT<=0&&p.en>=1)this.special();
  if(p.atk)this.stepAttack();
  // Gefahren
  if(this.hazard(p)&&!p.dead){if(p.inv>0){if(p.safe){p.x=p.safe.x;p.y=p.safe.y;p.vx=p.vy=0}}else this.hurtPlayer(1,p.x,true)}
  // Sicherer Boden
  if(p.ground&&!p.dead){const l=this.floorAt(p.x-VA.hw*.8,p.y+2),r=this.floorAt(p.x+VA.hw*.8,p.y+2);if(l&&r&&!this.hazard({x:p.x,y:p.y+8,hw:VA.hw,hh:VA.hh})){if(++p.safeT>8)p.safe={x:p.x,y:p.y,face:p.face}}else p.safeT=0}
  // Energie wächst langsam im Stand nicht – nur durch Treffer
  p.sf%=100000}
 startAttack(c){const p=this.p,cd=this.cd,type=c.dy<0?'up':(c.dy>0&&!p.ground)?'down':'side';
  p.cmbN=p.cmb>0?(p.cmbN+1)%3:0;p.cmb=26;p.atkT=cd.cd+(cd.climb&&p.cmbN===2?8:0);
  p.atk={type,t:0,life:10,done:new Set(),n:p.cmbN,anim:type==='up'?'upper':type==='down'?'jkick':p.ground?(p.cmbN===1?'kick':'punch'):'jpunch'};
  this.sfx('whoosh_light',{vol:.4,rate:1.1+p.cmbN*.12})}
 atkRect(a){const p=this.p,r=this.cd.reach*(a.n===2&&this.cd.climb?1.25:1),f=p.face;
  if(a.type==='up')return[p.x-34,p.y-VA.hh-r,p.x+34,p.y-VA.hh+16];
  if(a.type==='down')return[p.x-30,p.y-14,p.x+30,p.y+r*.7];
  return f>0?[p.x+4,p.y-VA.hh+6,p.x+VA.hw+r,p.y-8]:[p.x-VA.hw-r,p.y-VA.hh+6,p.x-4,p.y-8]}
 stepAttack(){const p=this.p,a=p.atk;a.t++;if(a.t>a.life){p.atk=null;return}
  if(a.t<2||a.t>7)return;const rc=this.atkRect(a);let bounced=false;
  for(const m of this.mobs){if(m.dead||a.done.has(m))continue;if(vaOv(rc,[m.x-m.hw,m.y-m.hh,m.x+m.hw,m.y])){a.done.add(m);
    const big=this.cd.climb&&a.n===2,dmg=this.cd.dmg+(big?1:0);this.hitMob(m,dmg,p.face,big?1.6:1);p.en=Math.min(3,p.en+.34);if(a.type==='down')bounced=true}}
  if(a.type==='down'&&!bounced){const x0=Math.floor(rc[0]/T),x1=Math.floor(rc[2]/T),y=Math.floor((rc[3])/T);for(let i=x0;i<=x1;i++)if(this.tile(i,y)==='^'||(this.tile(i,y)==='#'&&false))bounced=true}
  if(bounced&&!a.pogo){a.pogo=true;p.vy=-11;p.jumping=false;p.dj=false;p.dashOk=true;p.gl=false;this.sfx('heavy_hit_impact',{vol:.4,rate:1.4});this.spark(p.x,p.y,6,'#fff',4,12)}}
 special(){const p=this.p,cd=this.cd;p.en-=1;p.atkT=18;this.sfx('fw_finale',{vol:.45,rate:1.3});
  if(cd.spec==='shock'){this.ring(p.x,p.y-50,cd.col,150);this.ring(p.x,p.y-50,'#fff',100);this.shake=Math.max(this.shake,8);
   for(const m of this.mobs)if(!m.dead&&Math.hypot(m.x-p.x,(m.y-m.hh/2)-(p.y-50))<170)this.hitMob(m,3,m.x>=p.x?1:-1,1.8);
   for(const q of this.proj)if(!q.fr&&Math.hypot(q.x-p.x,q.y-(p.y-50))<150)q.l=0}
  else{for(let i=-1;i<=1;i++)this.proj.push({fr:true,k:'feather',x:p.x+p.face*30,y:p.y-52,vx:p.face*13,vy:i*1.7,w:30,h:14,dmg:2,l:50})}}
 hitMob(m,dmg,dir,kb=1){if(m.dead||m.inv>0)return;m.hp-=dmg;m.fl=7;this.sfx('heavy_hit_impact',{vol:.5,rate:1.1});this.spark(m.x,m.y-m.hh*.6,9,'#fff',5,16);this.shake=Math.max(this.shake,4);
  if(m.t!=='boss'){m.kb=10;m.vx=dir*7*kb;if(m.t==='flyer')m.vy=-2}else m.vx+=dir*1.2;
  if(m.hp<=0)this.killMob(m)}
 killMob(m){m.dead=1;this.ring(m.x,m.y-m.hh/2,m.t==='boss'?'#ffb347':'#7dff9a',m.t==='boss'?260:90);this.spark(m.x,m.y-m.hh/2,m.t==='boss'?60:16,m.t==='boss'?'#ffb347':'#7dff9a',7,28);this.sfx('fw_finale',{vol:.5,rate:1.4});
  if(m.t==='boss'){this.slow=60;this.shake=18;this.flash=10;this.S.boss=true;this.win={t:0};this.boss=null;this.bossOn=false;this.setDoor(false);for(const o of this.mobs)if(o!==m&&!o.dead){o.dead=1;this.spark(o.x,o.y-30,10,'#ffb347',6,22)}this.saveNow();return}
  if(Math.random()<(m.t==='crawler'?.3:.22))this.items.push({k:'hp',x:m.x,y:m.y-18,t:0})}
 setDoor(closed){for(const d of this.room.doors){if(d.x===0&&d.w===1)for(let j=0;j<d.h;j++)this.grid[d.y+j][d.x]=closed?'#':'.'}}
 // ---------- Gegner ----------
 stepMobs(){const p=this.p;
  for(const m of this.mobs){if(m.dead){m.dead++;continue}m.tm++;if(m.fl>0)m.fl--;
   if(m.kb>0){m.kb--;m.vx*=.88}
   if(m.t==='crawler')this.aiCrawler(m);else if(m.t==='flyer')this.aiFlyer(m);else this.aiBoss(m);
   if(!p.dead&&p.inv<=0&&m.st!=='sleep'&&vaOv([p.x-VA.hw+4,p.y-VA.hh+8,p.x+VA.hw-4,p.y-4],[m.x-m.hw+6,m.y-m.hh+6,m.x+m.hw-6,m.y-4]))this.hurtPlayer(m.dmg,m.x)}
  this.mobs=this.mobs.filter(m=>!(m.dead&&m.dead>40));
  if(this.win){this.win.t++;if(this.win.t===120){this.mode='win';this.saveNow()}}}
 aiCrawler(m){const p=this.p,dx=p.x-m.x,near=Math.abs(dx)<320&&Math.abs(p.y-m.y)<110&&!p.dead;
  if(m.kb<=0){const sp=near?2.5:1.1;if(near)m.face=dx>0?1:-1;m.vx=m.face*sp;
   const ahead=this.floorAt(m.x+m.face*(m.hw+8),m.y+6);if(!ahead&&m.ground)m.face*=-1,m.vx=0}
  m.vy=Math.min(VA.maxFall,m.vy+VA.g);if(this.moveX(m,m.vx)&&m.kb<=0)m.face*=-1;this.moveY(m,m.vy);}
 aiFlyer(m){const p=this.p,dx=p.x-m.x,dy=(p.y-50)-(m.y-m.hh/2),d=Math.hypot(dx,dy),near=d<420&&!p.dead;
  if(m.kb<=0){const tx=near?p.x:m.ax+Math.sin(m.tm*.03)*90,ty=near?p.y-60+Math.sin(m.tm*.07)*26:m.ay+Math.sin(m.tm*.05)*22,sp=near?1.9:.9,ex=tx-m.x,ey=ty-(m.y-m.hh/2),dd=Math.hypot(ex,ey)||1;
   m.vx+=((ex/dd)*sp-m.vx)*.06;m.vy+=((ey/dd)*sp-m.vy)*.06;m.face=m.vx>=0?1:-1}else m.vy*=.9;
  this.moveX(m,m.vx);this.moveY(m,m.vy,true)}
 aiBoss(m){const p=this.p,dx=p.x-m.x,ad=Math.abs(dx),ph=m.hp<m.max*.5?2:1;
  if(m.st==='sleep'){if(p.x>6*T){m.st='idle';this.bossOn=true;this.setDoor(true);this.title={txt:'ALPHA-MANTIS',t:150};this.shake=8;this.sfx('heavy_hit_impact',{vol:.8})}return}
  if(p.dead){m.vx*=.8;m.vy=Math.min(VA.maxFall,m.vy+VA.g);this.moveX(m,m.vx);this.moveY(m,m.vy);return}
  if(!m.sum&&ph===2){m.sum=true;this.flash=6;this.shake=12;this.ring(m.x,m.y-100,'#ff7a3a',200);for(const [ox,oy] of[[-200,5],[220,5]]){const d=MOBS.flyer;this.mobs.push({t:'flyer',x:m.x+ox,y:T*3,ax:m.x+ox,ay:T*3,vx:0,vy:0,hw:d.hw,hh:d.hh,hp:d.hp,max:d.hp,dmg:d.dmg,face:1,fl:0,kb:0,tm:0,st:'walk',dead:0})}}
  m.vy=Math.min(VA.maxFall,m.vy+VA.g);
  if(m.st==='idle'){m.face=dx>0?1:-1;m.vx*=.8;if(m.ground&&ad>150&&m.tm%2===0)m.vx=m.face*1.6;
   if(--m.cd<=0){m.next=ad>280?'lunge':(Math.random()<.5?'leap':'lunge');m.st='tele';m.tm=0}}
  else if(m.st==='tele'){m.vx=0;m.face=dx>0?1:-1;if(m.tm>=(ph===2?20:32)){m.st=m.next;m.tm=0;if(m.st==='lunge')m.vx=m.face*(ph===2?15:13);else{m.vy=-17.5;m.vx=vaClamp(dx/36,-9,9);m.ground=false}this.sfx('whoosh_heavy',{vol:.6})}}
  else if(m.st==='lunge'){if(m.tm>=(ph===2?26:22)||this.wallSide(m,m.face)){m.vx=0;m.st='rec';m.tm=0}}
  else if(m.st==='leap'){if(m.ground&&m.tm>6){m.vx=0;this.shake=14;this.sfx('heavy_hit_impact',{vol:.8});this.ring(m.x,m.y,'#ffb347',130);
    for(const s of[-1,1])this.proj.push({fr:false,k:'wave',x:m.x+s*40,y:m.y-18,vx:s*5.6,vy:0,w:44,h:36,dmg:1,l:110});m.st='rec';m.tm=0}}
  else if(m.st==='rec'){m.vx*=.8;if(m.tm>(ph===2?24:40)){m.st='idle';m.cd=ph===2?28:56}}
  if(m.kb<=0||m.st!=='idle')this.moveX(m,m.vx);this.moveY(m,m.vy)}
 stepProj(){const p=this.p;for(const q of this.proj){q.l--;q.x+=q.vx;q.y+=q.vy;if(this.solidAt(q.x,q.y)){q.l=0;this.spark(q.x,q.y,4,q.fr?'#d9b3ff':'#ffb347',3,10);continue}
   if(q.fr){for(const m of this.mobs)if(!m.dead&&vaOv([q.x-q.w/2,q.y-q.h/2,q.x+q.w/2,q.y+q.h/2],[m.x-m.hw,m.y-m.hh,m.x+m.hw,m.y])){this.hitMob(m,q.dmg,q.vx>0?1:-1);q.l=0;p.en=Math.min(3,p.en+.2);break}}
   else if(!p.dead&&vaOv([q.x-q.w/2,q.y-q.h/2,q.x+q.w/2,q.y+q.h/2],[p.x-VA.hw+4,p.y-VA.hh+8,p.x+VA.hw-4,p.y-4])){this.hurtPlayer(q.dmg,q.x-q.vx);}
   if(!q.fr&&q.k==='wave'&&this.frame%3===0)this.fx.push({k:'sp',x:q.x,y:q.y+8,vx:0,vy:-1.4,l:14,m:14,c:'#ffb347',s:3})}
  this.proj=this.proj.filter(q=>q.l>0)}
 // ---------- Gegenstände, Türen ----------
 stepItems(c){const p=this.p;this.near=null;this.bench=null;
  for(const it of this.items){it.t++;const near=Math.abs(p.x-it.x)<(it.k==='sign'?80:44)&&Math.abs((p.y-40)-it.y)<(it.k==='sign'?90:70);if(it.dead)continue;
   if(it.k==='sign'&&near)this.near=it;
   else if(it.k==='save'&&near){this.bench=it;if(c.up&&p.ground&&!p.dead&&p.hurt<=0)this.rest(it)}
   else if(it.k==='hp'&&near&&p.hp<this.maxHp){it.dead=1;p.hp=Math.min(this.maxHp,p.hp+1);this.pop(p.x,p.y-110,'+1','#7dff9a');this.sfx('ui_round_start',{vol:.4,rate:1.7});this.ring(p.x,p.y-50,'#7dff9a',60)}
   else if(it.k==='heart'&&near){it.dead=1;this.S.got[it.id]=1;this.S.hearts++;p.hp=this.maxHp;this.pop(p.x,p.y-120,'+1 LEBEN','#ff6a8a');this.flash=6;this.sfx('fw_finale',{vol:.6});this.ring(p.x,p.y-50,'#ff6a8a',160);this.saveNow()}
   else if(it.k==='orb'&&near){it.dead=1;this.S.got[this.rid+':'+it.id]=1;this.S.abil[it.id]=1;this.cut={kind:'abil',id:it.id,t:0};this.flash=10;this.shake=10;this.sfx('fw_finale',{vol:.8});this.ring(p.x,p.y-50,VA_ABIL[it.id].col,220);p.hp=this.maxHp;this.saveNow()}}
  this.items=this.items.filter(i=>!i.dead)}
 rest(it){const p=this.p;if(p.rest>0)return;p.rest=40;p.hp=this.maxHp;p.en=Math.max(p.en,1.5);this.S.save={room:this.rid,tx:Math.floor(it.x/T),ty:Math.floor((it.y+26)/T)-1};this.saveNow();
  this.pop(it.x,it.y-70,'GESPEICHERT','#5dffe0');this.ring(it.x,it.y,'#5dffe0',120);this.sfx('ui_round_start',{vol:.6,rate:1.2})}
 stepDoors(){const p=this.p;if(p.rest>0)p.rest--;if(p.dead||this.tr)return;
  for(const d of this.room.doors){if(d.x===0&&d.w===1&&this.bossOn)continue;
   if(vaOv([p.x-4,p.y-VA.hh*.6,p.x+4,p.y-VA.hh*.4],[d.x*T,d.y*T,(d.x+d.w)*T,(d.y+d.h)*T])){this.tr={to:d.to,tx:d.tx,ty:d.ty,face:d.face,t:0};this.saveNow();return}}}
 // ---------- Kamera ----------
 camTarget(){const W=960,H=540,tw=this.rw*T,th=this.rh*T,p=this.p;let tx=p.x-W/2+p.face*46,ty=p.y-H*.58;
  tx=tw<=W?(tw-W)/2:vaClamp(tx,0,tw-W);ty=th<=H?(th-H)/2:vaClamp(ty,0,th-H);return[tx,ty]}
 camSnap(){if(!this.p||!this.room)return;const[x,y]=this.camTarget();this.cam.x=x;this.cam.y=y}
 camUpdate(){const[x,y]=this.camTarget();this.cam.x+=(x-this.cam.x)*.14;this.cam.y+=(y-this.cam.y)*.11}
 // Anzahl gefundener Fähigkeiten (Menü / Karte)
 progress(){return Object.keys(this.S.abil).length}
}
