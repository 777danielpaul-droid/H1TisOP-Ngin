// CANVAS-EDITOR – völlig neu strukturiert: Monitor immer in der Mitte,
// alle Funktionen in zwei kompakten Spalten darum herum. Einerlei Design wie
// die Charakterwahl (uikit). Kleine Knöpfe, kleine klare Schrift.
import{W,H}from'../core/config.js';
import{F_TECH,NEON_MINT,NEON_MINT_GLOW}from'./fonts.js';
import{uiConsole,uiCut,uiGlass,uiButton}from'./uikit.js';

const EP={x:36,y:34,w:888,h:472};
const PREV={w:240,h:210,x:Math.round(W/2-120),y:140};   // exakt auf der X-Mitte, passt ohne Überlappung zwischen die Spalten
const COLS=[{x:EP.x+18,w:302,idx:[0,1,2]},{x:W-EP.x-18-302,w:302,idx:[3,4]}];
const ROW_H=19;
const FOOTY=EP.y+EP.h-30;

const ft=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();
const selOpts=r=>r._sel?[...r._sel.options].map(o=>({v:o.value,n:ft(o.text)||o.value})):(r.options||[]);

export class CanvasEditor{
 constructor(hud,sections,actions={}){
  this.hud=hud;this.sections=sections||[];this.actions=actions;this.open=true;
  this.col=0;this.sel=-1;this.scroll=[0,0];this.hover=null;this.rects=[];this.footRects=[];
  this.preview=null;
 }
 get rows(){const c=COLS[this.col];if(!c)return[];return c.idx.flatMap(i=>this.sections[i]&&this.sections[i].rows||[])}
 move(d){
  const n=this.rows.length;if(!n)return;
  for(let k=0;k<n;k++){
   this.sel=this.sel<0?(d>0?0:n-1):((this.sel+d)%n+n)%n;
   const r=this.rows[this.sel];if(r&&!r.title)break;
  }
  this.ensure();
 }
 tab(d){this.col=(this.col+d+COLS.length)%COLS.length;this.sel=-1}
 horiz(d){
  if(this.sel<0){this.tab(d);return}
  const r=this.rows[this.sel];if(!r||r.title)return;
  if(r.type==='group'){r._gs=((r._gs||0)+d+(r.items?r.items.length:1))%(r.items?r.items.length:1);return}
  if(r.type==='range'){const v=Math.max(r.min,Math.min(r.max,r.get()+d*(r.step||1)));r.set(Math.round(v*100)/100)}
  else if(r.type==='select'||r.type==='toggle'){
   const os=selOpts(r);if(os.length){const i=os.findIndex(o=>o.v===r.get());r.set(os[(i+d+os.length)%os.length].v)}
   else r.set(!r.get());
  }
 }
 activate(){
  if(this.sel>=0){const r=this.rows[this.sel];if(r&&!r.title){
   if(r.type==='group'){const it=r.items&&r.items[r._gs||0];if(it&&it.fn)it.fn()}
   if(r.type==='select'||r.type==='toggle')this.horiz(1);
   else if((r.type==='action'||r.type==='text')&&r.fn)r.fn();
  }}
 }
 ensure(){if(this.sel<0)return;const y=EP.y+62+this.sel*ROW_H-this.scroll[this.col];
  if(y<EP.y+60)this.scroll[this.col]=Math.max(0,this.sel*ROW_H);
  else if(y+ROW_H>FOOTY-12)this.scroll[this.col]=this.sel*ROW_H+ROW_H-(FOOTY-EP.y-74)}
 wheel(d){const max=Math.max(0,this.rows.length*ROW_H-(FOOTY-EP.y-74));this.scroll[this.col]=Math.max(0,Math.min(max,this.scroll[this.col]+d*ROW_H*.5))}
 get hoverRect(){const h=this.hover;if(!h)return null;
  if(h.foot!==undefined)return this.footRects[h.foot];
  if(h.row!==undefined){const q=this.rects.find(q=>q.i===h.row&&(h.col===undefined||q.col===h.col));if(!q)return null;const subs=q.ctl&&q.ctl.subs;if(h.sub!==undefined&&subs)return subs[h.sub];return q.ctl}return null}
 hit(lx,ly){
  for(let i=0;i<this.footRects.length;i++){const r=this.footRects[i];if(lx>=r.x&&lx<=r.x+r.w&&ly>=r.y&&ly<=r.y+r.h)return{foot:i}}
  for(const c of COLS){const x=c.x;for(const q of this.rects)if(q.col===COLS.indexOf(c)&&lx>=x&&lx<=x+c.w&&q.y<=ly&&ly<=q.y+q.h){
   const subs=q.ctl&&q.ctl.subs;if(subs){for(let k=0;k<subs.length;k++){const sr=subs[k];if(lx>=sr.x&&lx<=sr.x+sr.w)return{row:q.i,col:q.col,sub:k}}}
   return{row:q.i,col:q.col}}}
  return null}
 clickAt(lx,ly){const h=this.hit(lx,ly);if(!h)return false;
  if(h.foot!==undefined){const a=this.actions.list[h.foot];if(a&&a.fn)a.fn();return true}
  if(h.row!==undefined){if(h.col!==undefined&&h.col!==this.col)this.col=h.col;this.sel=h.row;const r=this.rows[h.row];if(h.sub!==undefined&&r&&r.type==='group'){r._gs=h.sub;r.items[h.sub].fn()}else this.activate();return true}return false}
 close(){this.open=false;if(this.onClose)this.onClose()}

 draw(g,t){
  if(!this.open)return;const hud=this.hud;this.rects=[];this.footRects=[];
  g.save();g.fillStyle='rgba(3,2,12,.84)';g.fillRect(0,0,W,H);
  uiConsole(g,hud,EP,false,false);
  hud.lab(g,'XENOS COMBAT SYSTEM  /  CHARAKTER-EDITOR',EP.x+16,EP.y+16,8,'#78d8e7','left',2,null,'700');
  hud.lab(g,'H!TISOP  ·  FIGUR ERSTELLEN',EP.x+EP.w-16,EP.y+16,8,'#7be5ee','right',1,null,'700');
  // Monitor IMMER zentriert
  uiGlass(g,hud,PREV,'#7fe8ff',.95,12,false,false,true,false,.85);
  g.save();uiCut(g,PREV.x+4,PREV.y+4,PREV.w-8,PREV.h-8,9);g.clip();
  if(this.preview&&this.preview.width){const k=Math.min((PREV.w-10)/this.preview.width,(PREV.h-10)/this.preview.height);
   g.drawImage(this.preview,PREV.x+(PREV.w-this.preview.width*k)/2,PREV.y+(PREV.h-this.preview.height*k)/2,this.preview.width*k,this.preview.height*k)}
  else hud.lab(g,'VORSCHAU ERSCHEINT NACH DEM ERSTEN SHEET',W/2,PREV.y+PREV.h/2,9,'#7d8aa5','center',1);
  g.restore();
  hud.lab(g,'VORSCHAU',W/2,PREV.y+PREV.h-10,8,NEON_MINT,'center',2,NEON_MINT_GLOW,'700');
  // Zwei Spalten links/rechts um den Monitor
  COLS.forEach((c,ci)=>{
   const top=EP.y+50,selTop=EP.y+62,maxH=FOOTY-selTop-10;
   g.save();uiCut(g,c.x-4,top-8,c.w+8,maxH+14,9);g.clip();
   let y=selTop-this.scroll[ci];
   for(const si of c.idx){const sec=this.sections[si];if(!sec)continue;
    if(y>top-6&&y<FOOTY-10){hud.lab(g,ft(sec.name).toUpperCase(),c.x+8,y+10,9,NEON_MINT,'left',2,NEON_MINT_GLOW,'700');
     g.strokeStyle='rgba(127,232,255,.25)';g.lineWidth=1;g.beginPath();g.moveTo(c.x+8,y+15);g.lineTo(c.x+c.w-8,y+15);g.stroke();}
    y+=20;
    for(const r of sec.rows){
     const ry=y;
     if(ry+ROW_H>top-6&&ry<FOOTY-10){
      const active=ci===this.col&&this.sel===this.rects.filter(q=>q.col===ci).length+(r.title?0:0);
      const idx=this.rects.filter(q=>q.col===ci).length;
      const isAct=ci===this.col&&this.sel===idx&&!r.title;
      const hov=this.hover&&this.hover.row===idx&&this.hover.col===ci;
      if(!r.title){
       g.fillStyle=isAct?'rgba(127,232,255,.14)':'rgba(127,232,255,.05)';g.fillRect(c.x,ry,c.w,ROW_H);
       // Knöpfe stehen INNERHALB der Spalte direkt neben dem Monitor; die rechte Spalte
       // wird gespiegelt, damit links/rechts symmetrisch zueinander stehen.
       const mgap=12,cx=ci===0?c.x+c.w-150-mgap:c.x+mgap,ctl={x:cx,y:ry+1,w:146,h:ROW_H-2};
       this.rects.push({i:idx,col:ci,y:ry,h:ROW_H,ctl});
       const lx=ci===0?c.x+8:c.x+c.w-8,al=ci===0?'left':'right';
       hud.lab(g,ft(r.label).slice(0,22),lx,ry+13,9,isAct?'#eaf6ff':'#b9c4ff',al,1,null,'700');
       this.control(g,hud,r,ctl,isAct,hov,t,ci===1);
      }else{
       hud.lab(g,ft(r.title).toUpperCase(),c.x+8,ry+12,8,'#9aa4e8','left',2);
       this.rects.push({i:idx,col:ci,y:ry,h:ROW_H,ctl:null,title:true});
      }
     }else if(!r.title)this.rects.push({i:this.rects.filter(q=>q.col===ci).length,col:ci,y:ry,h:ROW_H,ctl:null});
     y+=ROW_H;
    }
   }
   g.restore();
  });
  // Fußleiste: kleine, deutliche Knöpfe
  const acts=this.actions.list||[],aw=146,ag=8,x0=W/2-(acts.length*aw+(acts.length-1)*ag)/2;
  acts.forEach((a,i)=>{const r={x:x0+i*(aw+ag),y:FOOTY,w:aw,h:22};this.footRects.push(r);
   uiButton(g,hud,r.x,r.y,r.w,r.h,ft(a.label).toUpperCase(),{col:a.col||'#7fe8ff',on:true,hot:this.hover&&this.hover.foot===i,size:9,t})});
  g.restore();
 }
 control(g,hud,r,box,act,hov,t,flip=false){
  const x=box.x,y=box.y,w=box.w,h=box.h;
  if(r.type==='group'){
   const items=r.items||[],n=items.length,gap=3,bw=(w-gap*(n-1))/n;
   box.subs=items.map((it,k)=>({x:x+k*(bw+gap),y,w:bw,h}));
   items.forEach((it,k)=>uiButton(g,hud,x+k*(bw+gap),y,bw,h,it.label,{col:it.col||'#7fe8ff',on:act,hot:act||hov||((r._gs||0)===k),size:8,t}));
  }else if(r.type==='range'){
   const v=(r.get()-r.min)/(r.max-r.min),cx=x+4,cw=w-46;
   g.fillStyle='rgba(2,4,16,.9)';g.fillRect(cx,y+h/2-2,cw,4);
   g.fillStyle=act?'#7fe8ff':'#2f7fff';g.fillRect(cx,y+h/2-2,cw*v,4);
   g.fillStyle='#eaffff';g.fillRect(cx+cw*v-1,y+h/2-4,2,8);
   hud.lab(g,ft(r.text?r.text(r.get()):r.get()).slice(0,8),x+w-40,y+h/2+3,8,'#c9d8ee','right');
  }else{
   let label='';
   if(r.type==='select'){const os=selOpts(r),o=os.find(o=>o.v===r.get());label=o?o.n:(r.get()||'—')}
   else if(r.type==='toggle')label=r.get()?(r.onText||'AN'):(r.offText||'AUS');
   else if(r.type==='text')label=ft(r.get()).slice(0,20);
   else label=ft(r.button||'OK');
   uiButton(g,hud,x,y,w,h,label.slice(0,20).toUpperCase(),{col:r.col||(act?'#7fe8ff':'#9aa4e8'),on:act,hot:act||hov,size:9,t,flip});
  }
 }
}
