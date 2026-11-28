// Offline-Vorschau der Aufreiß-Animation (ohne Browser): rendert PackOpen.drawPack mit @napi-rs/canvas in .shots/pack_anim_<k>.jpg
import fs from'node:fs';import path from'node:path';import{createRequire}from'node:module';import{fileURLToPath}from'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const req=createRequire(path.join(root,'tests/dom/package.json'));const{createCanvas,Image,GlobalFonts}=req('@napi-rs/canvas');
const art=path.join(root,'assets/packs/art'),meta=JSON.parse(fs.readFileSync(path.join(art,'meta.json'),'utf8')),PA={};
for(const k of Object.keys(meta))PA[k]={...meta[k],full:'data:image/webp;base64,'+fs.readFileSync(path.join(art,k+'_full.webp')).toString('base64'),frames:'data:image/webp;base64,'+fs.readFileSync(path.join(art,k+'_frames.webp')).toString('base64')};
globalThis.window={__PACKART__:PA};globalThis.Image=Image;
const{PackOpen,PO}=await import('../src/render/packopen.js');const{SPECIAL_STYLE}=await import('../src/render/lootui.js');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
for(const k of['first','premium']){
 const rw=[{type:'coins',n:12},{type:'coins',n:20},{type:'coins',n:8}];if(k==='premium')rw.special=true;const po=new PackOpen(rw,null);
 po.drawPack(createCanvas(10,10).getContext('2d'),null,0,0);await wait(400);   // Bilder laden anstoßen
 const shots=[],at=[0,10,20,30,36,40,44,46,48,50,52,54,58,62,66,70,76,84,92,104];let i=0;
 po.advance();const zs=[];
 const cols=5,tw=384,th=216,sheet=createCanvas(tw*cols,th*Math.ceil(at.length/cols)),sg=sheet.getContext('2d');
 for(let f=0;f<=110&&i<at.length;f++){
  if(f===at[i]){const c=createCanvas(960,540),g=c.getContext('2d');g.fillStyle='#0a1a23';g.fillRect(0,0,960,540);po.drawPack(g,null,po.a,po.a/60);sg.drawImage(c,(i%cols)*tw,Math.floor(i/cols)*th,tw,th);if(process.argv[2]==='zoom'&&[30,44,52,66].includes(f))zs.push([c,f]);sg.fillStyle='#fff';sg.font='14px sans-serif';sg.fillText(po.ph+' pt'+po.pt+' ta'+po.ta,(i%cols)*tw+6,Math.floor(i/cols)*th+16);i++}
  po.update(1)}
 if(zs.length){const z=createCanvas(1200,420),zg=z.getContext('2d');zs.forEach(([c,f],j)=>zg.drawImage(c,330,60,300,420,j*300,0,300,420));fs.writeFileSync(path.join(root,'.shots','pack_zoom_'+k+'.jpg'),z.toBuffer('image/jpeg',85))}
 fs.writeFileSync(path.join(root,'.shots','pack_anim_'+k+'.jpg'),sheet.toBuffer('image/jpeg',80));console.log(k,'ok','art',!!po.style.k);
}
