// Booster-Pack-Art: Dateien + Maße (assets/packs/art/meta.json), Stile (Standard = first, KORVUS-Spezialpack = premium), Einbettung im Build. node tests/packart.test.js
import assert from'node:assert/strict';
import fs from'node:fs';
import path from'node:path';
import{fileURLToPath}from'node:url';
import{SPECIAL_STYLE,packStyle,SHOP_STYLE}from'../src/render/lootui.js';
import{PackOpen}from'../src/render/packopen.js';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),art=path.join(root,'assets/packs/art');
const ok=n=>console.log('  ✓',n);
{const m=JSON.parse(fs.readFileSync(path.join(art,'meta.json'),'utf8'));
 assert.deepEqual(Object.keys(m).sort(),['first','premium'],'zwei Packs: Standard + Spezial');
 assert.equal(m.first.n,24,'Standard-Pack: 6x4 Frames');assert.equal(m.premium.n,20,'Spezialpack: 5x4 Frames');
 for(const[k,a]of Object.entries(m)){for(const f of['full','frames'])assert.ok(fs.statSync(path.join(art,k+'_'+f+'.webp')).size>1000,k+'_'+f+'.webp vorhanden');
  assert.ok(a.tear>0&&a.tear<a.n-1,k+': Aufreißen beginnt mitten in der Folge');assert.ok(a.cols*Math.ceil(a.n/a.cols)>=a.n);
  assert.ok(a.aspect>.45&&a.aspect<.75,k+': Seitenverhältnis des Packs');assert.ok(a.cw>a.bh*.5&&a.ch>a.bh,k+': Zelle größer als das Pack (Platz für den Streifen)')}
 ok('Pack-Art: Frames, Aufreiß-Beginn und Maße plausibel')}
{assert.equal(packStyle().k,'first','Standard-Pack = First Edition Ultimate Pack');assert.equal(SPECIAL_STYLE.k,'premium','KORVUS-Pack = Premium Pack');
 assert.ok(SHOP_STYLE.every(s=>s.k==='first'),'Shop verkauft das Standard-Pack');
 const rw=[{type:'coins',n:5},{type:'coins',n:5},{type:'coins',n:5}];assert.equal(new PackOpen(rw,null).style.k,'first');rw.special=true;assert.equal(new PackOpen(rw,null).style.k,'premium');
 ok('Stile: Standard = first, Spezialpack = premium')}
{const b=fs.readFileSync(path.join(root,'tools/build.mjs'),'utf8');assert.ok(/__PACKART__/.test(b)&&/assets\/packs\/art/.test(b),'Build bettet die Pack-Art ein');ok('Build bettet window.__PACKART__ ein')}
console.log('Pack-Art-Tests bestanden');
