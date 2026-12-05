// Generischer Adapter: vorhandene DOM-Steuerelemente (Editor) als CanvasMenu-Zeilen
// darstellen. Die Logik bleibt in den Original-Modulen – nur die Oberfläche wird
// über das gemeinsame Canvas-UI-Kit gezeichnet. Kein eigenes Design, keine Duplikate.
import{uiGlass,uiLiquid,uiButton,uiHeading,uiCut}from'./uikit.js';

const txt=s=>String(s==null?'':s).replace(/\s+/g,' ').trim();

// Label heuristics: title, umgebende Zeile, vorheriger Text, id – in dieser Reihenfolge.
function labelOf(el){
 const t=txt(el.getAttribute('title'));if(t)return (t.length>42?t.slice(0,40)+'…':t);
 const row=el.closest('.st-row,.mv-row,.st-form-row');if(row){const l=txt(row.textContent).replace(/✕|PROMPT|WÄHLEN/g,'').trim();if(l)return l.slice(0,46)}
 const prev=el.previousElementSibling;if(prev&&!['INPUT','BUTTON','SELECT'].includes(prev.tagName)){const l=txt(prev.textContent);if(l)return l.slice(0,46)}
 return txt(el.getAttribute('placeholder')||txt(el.textContent)||el.id||'Steuerung').slice(0,46);
}

// Ein DOM-Element -> eine CanvasMenu-Zeile.
export function rowFromDom(el){
 if(!el||el.offsetParent===null&&el.type!=='file')return null;
 const label=labelOf(el),tag=el.tagName;
 if(tag==='SELECT')return{label,type:'select',options:[...el.options].map(o=>({v:o.value,n:txt(o.text)||o.value})),get:()=>el.value,set:v=>{el.value=String(v);el.dispatchEvent(new Event('change',{bubbles:true}))}};
 if(tag==='INPUT'){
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
export function drawPreview(g,hud,box,src,t){
 if(!src||!src.width)return;
 // Mittig auf der X-Achse: Labels stehen links, Bedienelemente rechts – die Mitte bleibt frei.
 const pad=10,r={x:box.x+(box.w-200)/2,y:box.y+112,w:200,h:172};
 uiGlass(g,hud,r,'#7fe8ff',.9,12,false,false,true,false,.8);
 g.save();uiCut(g,r.x+4,r.y+4,r.w-8,r.h-8,9);g.clip();
 const k=Math.min((r.w-pad*2)/src.width,(r.h-pad*2)/src.height);
 g.drawImage(src,r.x+(r.w-src.width*k)/2,r.y+(r.h-src.height*k)/2,src.width*k,src.height*k);
 g.restore();
 hud.lab(g,'VORSCHAU',r.x+r.w/2,r.y+r.h-8,8,'#78d8e7','center',1,null,'700');
}
