// Gemeinsamer Leiterbahn-/Tesla-Effekt für alle Tansanit-Glas-Panels (M-Menü, Editor, …).
// Früher in main.js und customstudio.js dupliziert – jetzt eine einzige Implementierung.
import{PCB,pcbMenuGeometry}from'./pcb.js';

export function panelVars(panel){
 const k=Math.max(0,Math.min(2,PCB.glowStrength));
 panel.style.setProperty('--menu-glow-r',Math.round(PCB.glowRadius)+'px');
 panel.style.setProperty('--menu-glow-s',String(k));
 panel.style.setProperty('--menu-glow-o',String(Math.min(1,k)));
}

// root = äußerer Overlay-Container (für die hidden-Prüfung), panel = scrollbarer Inhalt,
// base/glow = die beiden SVG-Elemente. Optionen: {hidden:()=>bool, watch:bool, onDraw:fn}
export function mountPanelFx(root,panel,base,glow,opt={}){
 if(!panel||!base||!glow)return{draw(){},place(){}};
 let ptr=null,key='';
 const place=(cx,cy)=>{const r=panel.getBoundingClientRect();
  panel.style.setProperty('--mx',(cx-r.left+panel.scrollLeft)+'px');
  panel.style.setProperty('--my',(cy-r.top+panel.scrollTop)+'px')};
 const draw=()=>{
  if(opt.hidden&&opt.hidden())return;
  panelVars(panel);
  const w=Math.max(320,panel.clientWidth,panel.scrollWidth),h=Math.max(240,panel.clientHeight,panel.scrollHeight),kk=w+'x'+h;
  if(kk===key)return;key=kk;
  const{lines,vias}=pcbMenuGeometry(w,h,{x:w*.5,y:Math.min(300,h*.34),rx:Math.min(120,w*.16),ry:90});
  const ds=lines.map(pts=>'M '+pts.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join(' L ')).join('');
  for(const svg of[base,glow]){const r=svg===glow?1.5:1;
   svg.style.height=h+'px';svg.setAttribute('viewBox',`0 0 ${w} ${h}`);
   svg.innerHTML=`<g><path d="${ds}"/></g><g>${vias.map(([x,y])=>`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`).join('')}</g>`}
  if(ptr)place(ptr[0],ptr[1]);
  if(opt.onDraw)opt.onDraw()};
 panel.addEventListener('pointermove',e=>{ptr=[e.clientX,e.clientY];place(e.clientX,e.clientY);panel.classList.add('is-active')});
 panel.addEventListener('pointerleave',()=>{ptr=null;panel.classList.remove('is-active')});
 panel.addEventListener('scroll',()=>{if(ptr)place(ptr[0],ptr[1])},{passive:true});
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(draw).observe(panel);
 if(opt.watch&&typeof MutationObserver!=='undefined'){let f=0;new MutationObserver(()=>{if(f)return;f=requestAnimationFrame(()=>{f=0;draw()})}).observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']})}
 return{draw,place};
}
