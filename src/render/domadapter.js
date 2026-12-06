// Generischer Adapter: vorhandene DOM-Steuerelemente (Editor) als CanvasMenu-Zeilen
// darstellen. Die Logik bleibt in den Original-Modulen – nur die Oberfläche wird
// über das gemeinsame Canvas-UI-Kit gezeichnet. Kein eigenes Design, keine Duplikate.
import{uiGlass,uiLiquid,uiButton,uiHeading,uiCut}from'./uikit.js';

const txt=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();

// Label heuristics: title, umgebende Zeile, vorheriger Text, id – in dieser Reihenfolge.
function labelOf(el){
 if(el.type==='file')return el.dataset.label||'DATEIEN WÄHLEN';
 if(el.tagName==='BUTTON'){const l=txt(el.textContent);if(l)return l.slice(0,46)}
 const t=txt(el.getAttribute('title'));if(t)return (t.length>42?t.slice(0,40)+'…':t);
<<<<<<< HEAD
=======
 const row=el.closest('.st-row,.mv-row,.st-form-row');if(row){const l=txt(row.textContent).replace(/✕|PROMPT|WÄHLEN/g,'').trim();if(l)return l.slice(0,46)}
>>>>>>> origin/main
 const lb=el.closest('label');if(lb){const l=txt(lb.textContent);if(l)return l.slice(0,46)}
 const prev=el.previousElementSibling;if(prev&&!['INPUT','BUTTON','SELECT'].includes(prev.tagName)){const l=txt(prev.textContent);if(l)return l.slice(0,46)}
 return txt(el.getAttribute('placeholder')||txt(el.textContent)||el.id||'Steuerung').slice(0,46);
}
// Ein DOM-Element -> eine CanvasMenu-Zeile.
export function rowFromDom(el){
 if(!el)return null;   // auch Controls in gerade versteckten Reitern sollen erreichbar sein
 const label=labelOf(el),tag=el.tagName;
 if(tag==='SELECT')return{label,type:'select',_sel:el,options:[...el.options].map(o=>({v:o.value,n:txt(o.text)||o.value})),get:()=>el.value,set:v=>{el.value=String(v);el.dispatchEvent(new Event('change',{bubbles:true}))}};
 if(tag==='INPUT'){
  if(el.type==='radio')return null;   // Radio-Gruppen kommen über radioRow() als eine Auswahl-Zeile
  if(el.type==='file')return{label,type:'action',button:txt(el.dataset.label||'DATEIEN'),fn:()=>el.click(),col:'#7fe8ff'};
  if(el.type==='range')return{label,type:'range',min:+el.min||0,max:+el.max||100,step:+el.step||1,get:()=>+el.value,
   set:v=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))},text:v=>txt(el.dataset.fmt)||String(v)};
  if(el.type==='checkbox')return{label,type:'toggle',get:()=>el.checked,set:()=>{el.checked=!el.checked;el.dispatchEvent(new Event('change',{bubbles:true}))},onText:'AN',offText:'AUS'};
  return{label,type:'text',get:()=>el.value,set:v=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}))},button:'BEARBEITEN',fn:()=>{}};
 }
 if(tag==='BUTTON')return{label,type:'action',button:txt(el.textContent)||'OK',fn:()=>el.click(),col:el.classList.contains('primary')?'#7dff9a':el.classList.contains('warn')?'#ff7b91':'#7fe8ff'};
 if(tag==='CANVAS')return{label,type:'info',text:'Vorschau'};
 return null;
}

// Radio-Gruppe (z. B. Sheet / Einzelbilder) -> eine Auswahl-Zeile
export function radioRow(root,name,label,short){
 const rs=[...root.querySelectorAll('input[type=radio][name="'+name+'"]')];if(!rs.length)return null;
 return{label,type:'select',options:rs.map(r=>({v:r.value,n:(short&&short[r.value])||txt(r.closest('label')&&r.closest('label').textContent)||r.value})),
  get:()=>(rs.find(r=>r.checked)||rs[0]).value,
  set:v=>{const r=rs.find(x=>x.value===v);if(r){r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}}};
}

// Bild-Leiste (Frame-Leiste, Galerie) als Canvas-Zeile. Die Bilder und die Logik bleiben im DOM-Editor:
// list() liefert live [{cv,sel,play,tag}] aus dem DOM, pick(item,i) klickt dort das passende Element.
// Maus: Klick auf ein Bild, Klick am Rand blättert. Tastatur: ← → wählen das vorige/nächste Bild.
export function thumbStrip(o){
 const TW=58,TH=72,GAP=6,PAD=22;
 const vis=box=>Math.max(1,Math.floor((box.w-PAD*2-(o.side||0))/(TW+GAP)));
 const row={type:'strip',slots:o.slots||3,label:o.label||'',off:0,cur:0,lastBox:null,
  draw(g,hud,box,active,t){
   const items=o.list(),n=items.length,v=vis(box),si=items.findIndex(x=>x.sel);this.lastBox=box;
   if(si>=0&&o.follow!==false){if(si<this.off)this.off=si;else if(si>=this.off+v)this.off=si-v+1}
   if(o.follow===false){this.cur=Math.max(0,Math.min(this.cur,n-1));if(this.cur<this.off)this.off=this.cur;else if(this.cur>=this.off+v)this.off=this.cur-v+1}
   this.off=Math.max(0,Math.min(this.off,Math.max(0,n-v)));
   hud.lab(g,(this.label+(n?'  ('+n+')':'')).toUpperCase(),box.x+14,box.y+10,8,active?'#eaf6ff':'#78d8e7','left',1,null,'700');
   if(!n){hud.lab(g,o.empty||'Keine Bilder',box.x+PAD,box.y+box.h*.55,10,'#8fa5c4','left',1);return}
   const y=box.y+16;
   for(let k=0;k<v&&this.off+k<n;k++){
    const it=items[this.off+k],x=box.x+PAD+k*(TW+GAP);
    g.save();hud.kChamfer(g,x,y,TW,TH,5);g.fillStyle=it.sel?'rgba(127,232,255,.24)':'rgba(8,10,40,.78)';g.fill();
    const cursor=active&&o.follow===false&&this.off+k===this.cur;
    g.strokeStyle=it.sel||cursor?'#7fe8ff':'rgba(160,170,255,.35)';g.lineWidth=it.sel||cursor?2:1;g.stroke();if(cursor){g.fillStyle='rgba(127,232,255,.16)';g.fill()}g.restore();
    const c=it.cv;if(c&&c.width&&c.height){const q=Math.min((TW-6)/c.width,(TH-17)/c.height),w=c.width*q,h=c.height*q;g.drawImage(c,x+(TW-w)/2,y+3+(TH-17-h)/2,w,h)}
    hud.lab(g,String(it.tag!=null?it.tag:this.off+k+1).slice(0,9),x+TW/2,y+TH-4,8,it.sel?'#eaffff':'#9fb0e0','center',1);
    if(it.play){g.fillStyle='#6dff9a';g.fillRect(x+4,y+TH-15,TW-8,2)}
   }
   const cy=y+TH/2+4;
   if(this.off>0)hud.lab(g,'◀',box.x+10,cy,12,'#7fe8ff','center');
   if(this.off+v<n)hud.lab(g,'▶',box.x+PAD+v*(TW+GAP)+4,cy,12,'#7fe8ff','center');
  },
  enter(){if(o.follow!==false)return;const items=o.list();if(items[this.cur])o.pick(items[this.cur],this.cur)},
  pick(lx,ly,box){
   const items=o.list(),n=items.length,v=vis(box);if(!n)return;
   if(lx<box.x+PAD-2){this.off=Math.max(0,this.off-v);return}
   if(lx>=box.x+PAD+v*(TW+GAP)-2){if(this.off+v<n)this.off=Math.min(n-v,this.off+v);return}
   const i=this.off+Math.floor((lx-box.x-PAD)/(TW+GAP));
   if(i>=0&&i<n&&ly>=box.y+16&&ly<=box.y+16+TH)o.pick(items[i],i);
  },
  step(d){
   const items=o.list(),n=items.length;if(!n)return;
   const si=items.findIndex(x=>x.sel),ni=Math.max(0,Math.min(n-1,(si<0?(d>0?-1:n):si)+d));
   if(o.follow===false){this.cur=Math.max(0,Math.min(n-1,this.cur+d));return}   // Galerie: Cursor bewegen (Enter wählt), die Leiste blättert mit
   if(ni!==si)o.pick(items[ni],ni);
  }};
 return row;
}

// Mehrere Bereiche des Editors -> CanvasMenu-Sections. `seen` verhindert Doppelungen.
export function sectionsFromDom(root,groups){
 const seen=new WeakSet();
 return groups.map(g=>{
  const rows=[];
  if(g.title)rows.push({title:g.title});
  for(const el of root.querySelectorAll(g.selector||'*')){
   if(seen.has(el))continue;
   const r=rowFromDom(el);if(r){r._el=el;seen.add(el);rows.push(r)}
  }
  return{name:g.name,rows};
 });
}

// Editor-Vorschau: vorhandenes <canvas id="st-prev"> in eine Glaskonsole zeichnen.
export function drawPreview(g,hud,box,src,t,rect){
 if(!src||!src.width)return;
 // Mittig auf der X-Achse: Labels stehen links, Bedienelemente rechts – die Mitte bleibt frei. Mit rect (Move-Editor): kleine Vorschau neben der Frame-Leiste.
 const pad=10,r=rect||{x:box.x+(box.w-200)/2,y:box.y+112,w:200,h:172};
 uiGlass(g,hud,r,'#7fe8ff',.9,12,false,false,true,false,.8);
 g.save();uiCut(g,r.x+4,r.y+4,r.w-8,r.h-8,9);g.clip();
 const k=Math.min((r.w-pad*2)/src.width,(r.h-pad*2)/src.height);
 g.drawImage(src,r.x+(r.w-src.width*k)/2,r.y+(r.h-src.height*k)/2,src.width*k,src.height*k);
 g.restore();
 if(!rect)hud.lab(g,'VORSCHAU',r.x+r.w/2,r.y+r.h-8,8,'#78d8e7','center',1,null,'700');
}
