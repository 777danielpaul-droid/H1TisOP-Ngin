// KORVANIA? Nein – das gemeinsame CANVAS-MENÜ für H!TisOP.
// M-Menü (Optionen) und Editor benutzen exakt dieselben uikit-Bausteine wie die Charakterwahl.
// Keine DOM-Overlays mehr -> kein backdrop-filter, kein INP-Problem, 100 % identisches Design.
import{W,H}from'../core/config.js';
import{F_TECH,NEON_MINT,NEON_MINT_GLOW}from'./fonts.js';
import{uiConsole,uiCut,uiGlass,uiLiquid,uiButton,uiHeading,uiHalo}from'./uikit.js';

const CMR={x:68,y:46,w:824,h:452};
const CMT={x:CMR.x+18,y:CMR.y+24,h:24,gap:5};
const CMCONT={x:CMR.x+22,y:CMR.y+66,w:CMR.w-44,h:CMR.h-132};
const CMROW_H=38;
const CMFOOT={x:W/2-90,y:CMR.y+CMR.h-32,w:180,h:26};

const cmFmt=(s,v)=>s==null?'':String(s).replace(/\s+/g,' ').trim();

export class CanvasMenu{
 constructor(hud){
  this.hud=hud;this.open=false;this.sections=[];this.section=0;this.sel=-1;this.scroll=0;
  this.hover=null;this.rects=[];this.tabRects=[];this.footRect=null;this.t=0;this.title='MENÜ';this.extraDraw=null;
 }
 setSections(sections,title){this.sections=sections||[];this.title=title||'MENÜ';this.section=Math.min(this.section,this.sections.length-1);this.sel=-1;this.scroll=0;this.rects=[]}
 show(on){this.open=!!on;if(on){this.sel=-1;this.scroll=0}}

 // ---------- Navigation ----------
 // Eine Zeile belegt standardmäßig 1 Platz; Bild-Leisten (type:'strip') mehrere (r.slots)
 slots(r){return r&&r.slots||1}
 yOf(i){let y=0;const R=this.rows;for(let k=0;k<i&&k<R.length;k++)y+=this.slots(R[k])*CMROW_H;return y}
 get total(){let y=0;for(const r of this.rows)y+=this.slots(r)*CMROW_H;return y}
 sectionChanged(){if(this.onSection){const s=this.sections[this.section];this.onSection(s&&s.name)}}
 get rows(){const s=this.sections[this.section];return s&&s.rows||[]}
 move(d){
  if(!this.open)return;
  const n=this.rows.length;if(!n)return;
  for(let k=0;k<n;k++){
   this.sel=this.sel<0?(d>0?0:n-1):((this.sel+d)%n+n)%n;
   const r=this.rows[this.sel];if(r&&!r.title)break;
  }
  this.ensureVisible();
 }
 tab(d){const n=this.sections.length;if(!n)return;let k=this.section;for(let q=0;q<n;q++){k=(k+d+n)%n;if(!this.sections[k].action)break}this.section=k;this.sel=-1;this.scroll=0;this.rects=[];this.sectionChanged()}
 horiz(d){
  if(!this.open)return;
  if(this.sel<0){this.tab(d);return}
  const r=this.rows[this.sel];if(!r||r.title)return;
  if(r.type==='strip'){if(r.step)r.step(d)}
  else if(r.type==='range'){
   const v=Math.max(r.min,Math.min(r.max,(r.get()+d*(r.step||1))));
   r.set(Math.round(v*100)/100);
  }else if(r.type==='select'||r.type==='toggle'){
   if(r.options){const i=r.options.findIndex(o=>o.v===r.get());r.set(r.options[(i+d+r.options.length)%r.options.length].v)}
   else r.set(!r.get());
  }
 }
 activate(){
  if(!this.open)return;
  if(this.sel<0){this.tab(1);return}
  const r=this.rows[this.sel];if(!r||r.title)return;
  if(r.type==='select'||r.type==='toggle')this.horiz(1);
  else if(r.type==='action'&&r.fn)r.fn();
  else if(r.type==='text'&&r.fn)r.fn();
  else if(r.type==='strip'&&r.enter)r.enter();
 }
 ensureVisible(){
  const i=this.sel;if(i<0)return;const top=this.yOf(i),h=this.slots(this.rows[i])*CMROW_H,y=CMCONT.y+top-this.scroll;
  if(y<CMCONT.y+4)this.scroll=Math.max(0,top);
  else if(y+h>CMCONT.y+CMCONT.h-4)this.scroll=top+h-CMCONT.h;
 }
 hit(lx,ly){
  if(this.footRect&&lx>=this.footRect.x&&lx<=this.footRect.x+this.footRect.w&&ly>=this.footRect.y&&ly<=this.footRect.y+this.footRect.h)return{foot:1};
  for(let i=0;i<this.tabRects.length;i++){const r=this.tabRects[i];if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return{tab:i}}
  for(const q of this.rects)if(lx>=q.x&&lx<=q.x+q.w&&ly>=q.y&&ly<=q.y+q.h)return{row:q.i};
  return null;
 }
 get hoverRect(){const h=this.hover;if(!h)return null;if(h.tab!==undefined)return this.tabRects[h.tab];if(h.foot)return this.footRect;if(h.row!==undefined){const q=this.rects.find(q=>q.i===h.row);return q&&q.ctl}return null}
 clickAt(lx,ly){const h=this.hit(lx,ly);if(!h)return false;
  if(h.tab!==undefined){const ts=this.sections[h.tab];if(ts&&ts.action){ts.action();return true}this.section=h.tab;this.sel=-1;this.scroll=0;this.sectionChanged();return true}
  if(h.foot){this.show(false);if(this.onClose)this.onClose();return true}
  if(h.row!==undefined){this.sel=h.row;const r=this.rows[h.row];
   if(r&&r.type==='strip'){const q=this.rects.find(z=>z.i===h.row);if(r.pick&&q)r.pick(lx,ly,q)}else this.activate();return true}return false}
 wheel(d){this.scroll=Math.max(0,Math.min(Math.max(0,this.total-CMCONT.h),this.scroll+d*CMROW_H*.4))}

 // ---------- Zeichnen ----------
 draw(g,t){
  if(!this.open)return;this.t=t;const hud=this.hud;this.rects=[];this.tabRects=[];
  g.save();g.fillStyle='rgba(3,2,12,.82)';g.fillRect(0,0,W,H);
  uiConsole(g,hud,CMR,false,false);
  // Kopfzeile / Titel im Stil der Auswahl
  hud.lab(g,'XENOS COMBAT SYSTEM  /  '+cmFmt(this.title).toUpperCase(),CMR.x+20,CMR.y+18,8,'#78d8e7','left',2,null,'700');
  hud.lab(g,'MENÜ',CMR.x+CMR.w-20,CMR.y+18,8,'#7be5ee','right',1,null,'700');
  // Reiter = Modus-Leiste der Charakterwahl
  let tx=CMT.x;
  this.sections.forEach((s,i)=>{
   const w=this.tabW(s.name),r={x:tx,y:CMT.y,w,h:CMT.h};tx+=w+CMT.gap;
   this.tabRects.push(r);
   uiButton(g,hud,r.x,r.y,r.w,r.h,cmFmt(s.name).toUpperCase(),{col:s.action?'#7dff9a':'#7fe8ff',on:i===this.section&&!s.action,hot:this.hover&&this.hover.tab===i,size:11,t});
  });
  // Trennschiene
  g.save();const rg=g.createLinearGradient(CMR.x+14,0,CMR.x+CMR.w-14,0);
  rg.addColorStop(0,'rgba(127,232,255,0)');rg.addColorStop(.18,'rgba(127,232,255,.42)');
  rg.addColorStop(.5,'rgba(225,245,255,.72)');rg.addColorStop(.82,'rgba(166,137,255,.42)');rg.addColorStop(1,'rgba(166,137,255,0)');
  g.strokeStyle=rg;g.lineWidth=1;g.beginPath();g.moveTo(CMR.x+14,CMT.y+CMT.h+7);g.lineTo(CMR.x+CMR.w-14,CMT.y+CMT.h+7);g.stroke();g.restore();
  // Inhalt (geclippt, scrollbar)
  g.save();uiCut(g,CMCONT.x-4,CMCONT.y-6,CMCONT.w+8,CMCONT.h+12,10);g.clip();
  const sec=this.sections[this.section];let acc=0;
  if(sec){for(const r of sec.rows)if(r.type==='strip')r.lastBox=null;   // nur sichtbare Leisten setzen ihre Box (Vorschau im Move-Editor richtet sich danach)
  sec.rows.forEach((r,i)=>{
   const hh=this.slots(r)*CMROW_H,ry=CMCONT.y+acc-this.scroll;acc+=hh;
   if(ry+hh<CMCONT.y-4||ry>CMCONT.y+CMCONT.h+4)return;
   if(r.title){this.drawGroup(g,hud,r.title,ry+20);return}
   const box={x:CMCONT.x+2,y:ry+2,w:CMCONT.w-4,h:hh-5},ctl={x:box.x+box.w-118,y:box.y+3,w:116,h:box.h-6};this.rects.push({...box,i,ctl});
   const active=i===this.sel,hover=this.hover&&this.hover.row===i;
   if(active||hover){   // statischer Glaskasten statt backdropBlur (der Blur kostet pro Frame sehr viel Zeit)
    g.save();hud.kChamfer(g,box.x,box.y,box.w,box.h,8);
    g.fillStyle=active?'rgba(127,232,255,.14)':'rgba(127,232,255,.06)';g.fill();
    g.strokeStyle=active?'rgba(127,232,255,.55)':'rgba(255,255,255,.14)';g.lineWidth=1;g.stroke();g.restore()}
   if(r.type==='strip'){r.draw(g,hud,box,active,t);return}
   if(active)uiButton(g,hud,ctl.x,ctl.y,ctl.w,ctl.h,'',{col:'#7fe8ff',on:true,hot:active||hover,t});
   hud.lab(g,cmFmt(r.label),CMCONT.x+14,ry+CMROW_H*.63,12,active?'#eaf6ff':'#b9c4ff','left',1,null,'700');
   this.drawControl(g,hud,r,box,active,t);
  })}
  g.restore();
  if(this.extraDraw)this.extraDraw(g,t,CMR);   // z. B. Editor-Vorschau
  // Scrollbalken
  const max=Math.max(0,this.total-CMCONT.h);
  if(max>0){const th=Math.max(24,CMCONT.h*CMCONT.h/this.total),ty=CMCONT.y+(CMCONT.h-th)*this.scroll/max;
   g.fillStyle='rgba(127,232,255,.16)';g.fillRect(CMR.x+CMR.w-8,CMCONT.y,4,CMCONT.h);
   g.fillStyle='rgba(127,232,255,.75)';g.fillRect(CMR.x+CMR.w-8,ty,4,th)}
  // Fußzeile
  this.footRect={...CMFOOT};
  uiButton(g,hud,CMFOOT.x,CMFOOT.y,CMFOOT.w,CMFOOT.h,'WEITER  ·  M',{col:'#b98bff',on:true,hot:this.hover&&!!this.hover.foot,t,size:11});
  hud.lab(g,'↑ ↓ Auswahl  ·  ← → Wert  ·  ENTER Bestätigen  ·  TAB Reiter  ·  ESC Schließen',W/2,CMR.y+CMR.h-10,9,'#8fa5c4','center',1);
  g.restore();
 }
 tabW(name){const s=cmFmt(name).length;return Math.max(66,Math.min(150,42+s*8))}
 drawGroup(g,hud,title,y){
  hud.lab(g,cmFmt(title).toUpperCase(),CMCONT.x+12,y,10,NEON_MINT,'left',2,NEON_MINT_GLOW,'700');
  g.save();const gr=g.createLinearGradient(CMCONT.x+12,0,CMCONT.x+CMCONT.w-12,0);
  gr.addColorStop(0,'rgba(127,232,255,.55)');gr.addColorStop(.5,'rgba(166,137,255,.5)');gr.addColorStop(1,'rgba(127,232,255,0)');
  g.strokeStyle=gr;g.lineWidth=1;g.beginPath();g.moveTo(CMCONT.x+12,y+7);g.lineTo(CMCONT.x+CMCONT.w-12,y+7);g.stroke();g.restore();
 }
 drawControl(g,hud,r,box,active,t){
  const x=box.x+box.w-116,y=box.y+3,w=114,h=box.h-6;
  if(r.type==='range'){
   const v=(r.get()-r.min)/(r.max-r.min),cx=x+6,cy=y+h/2,cw=w-34,ch=6;
   g.fillStyle='rgba(2,4,16,.9)';g.fillRect(cx-2,cy-ch/2-2,cw+4,ch+4);
   g.strokeStyle='rgba(127,232,255,.4)';g.lineWidth=1;g.strokeRect(cx-1.5,cy-ch/2-1.5,cw+3,ch+3);
   const gr=g.createLinearGradient(cx,0,cx+cw*v,0);gr.addColorStop(0,'#2f7fff');gr.addColorStop(.6,'#7fe8ff');gr.addColorStop(1,'#eaffff');
   g.fillStyle=gr;g.fillRect(cx,cy-ch/2,cw*v,ch);
   g.fillStyle='#ffffff';g.shadowColor='#7fe8ff';g.shadowBlur=active?14:7;g.fillRect(cx+cw*v-2,cy-ch/2-3,4,ch+6);g.shadowBlur=0;
   hud.lab(g,cmFmt(r.text?r.text(r.get()):r.get()),x+w-20,cy+4,11,active?'#eaf6ff':'#c9d8ee','right',1);
  }else if(r.type==='select'){
   const cur=r.options&&r.options.find(o=>o.v===r.get());
   uiButton(g,hud,x,y,w,h,cmFmt(cur?cur.n:r.get()).toUpperCase(),{col:active?'#7fe8ff':'#9aa4e8',on:active,size:11,t});
   hud.lab(g,'◀',x-10,y+h*.7,11,'#7fe8ff','center');hud.lab(g,'▶',x+w+10,y+h*.7,11,'#7fe8ff','center');
  }else if(r.type==='toggle'){
   const on=!!r.get();
   uiButton(g,hud,x,y,w,h,on?(r.onText||'AN'):(r.offText||'AUS'),{col:on?'#7dffd0':'#9aa4e8',on:on||active,hot:active,size:11,t});
  }else if(r.type==='action'){
   uiButton(g,hud,x,y,w,h,cmFmt(r.button||'OK').toUpperCase(),{col:r.col||'#7fe8ff',on:active,size:11,t});
  }else if(r.type==='text'){
   uiButton(g,hud,x,y,w,h,cmFmt(r.get()).slice(0,18).toUpperCase(),{col:active?'#7fe8ff':'#9aa4e8',on:active,hot:active,size:10,t});
  }else if(r.type==='info'){
   hud.lab(g,cmFmt(r.text),box.x+box.w-14,box.y+box.h*.65,11,'#c9d8ee','right',1);
  }
 }
}
