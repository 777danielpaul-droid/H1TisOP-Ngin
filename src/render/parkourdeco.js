import{GROUND}from'../core/config.js';
// Parkour-Szene (Kapitel-Config parkour, core/parkour.js): realistisch proportionierte Kulisse + Plattformen + Hinweisschild + Schatz.
// Maßstab: Figuren ~180 px = 1,8 m -> 100 px pro Meter. Geschoss 3 m = 300 px, Fenster 1,1 x 1,5 m, Tür 1,1 x 2,1 m, Gitterturm-Kran 2 m breit.
// Alles wird nur gezeichnet (kein Einfluss auf die Spiellogik); Plattformen = Oberkante bei GROUND - h, Figuren stehen auf der Oberkante.
// ---- Plattformen: je Kapitel ein eigenes Material; bewegliche zeigen Schienen/Düsen, bröckelnde Risse (und wackeln, bevor sie wegfallen) ----
function pdSlab(g,p,q,deco,i,t,L){const ox=q?q.ox:0,gone=q&&!q.on,shake=q&&q.tm>0&&!gone?(Math.random()-.5)*4:0,x0=p.x0+ox+shake,w=p.x1-p.x0,y=GROUND-p.h;
 g.save();if(gone){g.globalAlpha=.22;g.setLineDash([8,6]);g.strokeStyle=L.acc;g.lineWidth=2;g.strokeRect(x0,y,w,14);g.restore();return}
 g.shadowColor=L.acc;g.shadowBlur=10;
 if(deco==='crane'){g.shadowBlur=0;g.fillStyle=['#a93226','#1f618d','#b7950b','#117a65'][i%4];g.fillRect(x0,y,w,26);g.fillStyle='#e6e1d0';g.fillRect(x0,y,w,4);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;for(let x=x0+9;x<x0+w;x+=14){g.beginPath();g.moveTo(x,y+6);g.lineTo(x,y+22);g.stroke()}g.fillStyle='#ffd23f';for(let k=0;k<w;k+=36)g.fillRect(x0+k,y+22,18,4)}   // Container mit Gefahrenstreifen
 else if(deco==='neon'){g.fillStyle='#241a3a';g.fillRect(x0,y,w,16);g.fillStyle=i%2?'#ffd23f':L.acc;g.globalAlpha=.7+.25*Math.sin(t*4+i);g.fillRect(x0,y+16,w,3);g.globalAlpha=1;g.shadowBlur=0;g.strokeStyle='#07040f';g.lineWidth=3;g.beginPath();g.moveTo(x0,y-64);g.lineTo(x0+w,y-64);g.stroke();g.lineWidth=2;for(let x=x0;x<=x0+w;x+=28){g.beginPath();g.moveTo(x,y);g.lineTo(x,y-64);g.stroke()}}   // Balkon mit Geländer
 else if(deco==='reactor'){g.fillStyle='#1c1722';g.fillRect(x0,y,w,14);g.shadowBlur=0;g.strokeStyle='#5a4a68';g.lineWidth=1;for(let x=x0+5;x<x0+w;x+=9){g.beginPath();g.moveTo(x,y);g.lineTo(x-5,y+14);g.stroke()}g.fillStyle=L.acc;g.globalAlpha=.85;g.fillRect(x0,y,w,3);g.globalAlpha=1}   // Gitterrost-Laufsteg
 else if(deco==='obelisk'){g.fillStyle='#3a2c14';g.fillRect(x0,y,w,28);g.shadowBlur=0;g.fillStyle=L.acc;g.fillRect(x0,y,w,3);g.globalAlpha=.5;for(let x=x0+10;x<x0+w-14;x+=24)g.fillRect(x,y+11,12,4);g.globalAlpha=1}   // Steinplatte mit Schriftband
 else{g.fillStyle='#5e0f22';g.beginPath();g.moveTo(x0-14,y+16);g.quadraticCurveTo(x0,y,x0+20,y);g.lineTo(x0+w-20,y);g.quadraticCurveTo(x0+w,y,x0+w+14,y+16);g.lineTo(x0+w-8,y+14);g.lineTo(x0+8,y+14);g.closePath();g.fill();g.shadowBlur=0;g.strokeStyle='#d9a521';g.lineWidth=2;g.stroke()}   // Dachkante
 g.shadowBlur=0;
 if(p.kind==='move'){g.fillStyle=L.acc;g.globalAlpha=.55+.3*Math.sin(t*8);for(const dx of[.2,.8]){g.beginPath();g.moveTo(x0+w*dx-8,y+30);g.lineTo(x0+w*dx+8,y+30);g.lineTo(x0+w*dx,y+44);g.closePath();g.fill()}g.globalAlpha=.3;g.strokeStyle=L.acc;g.setLineDash([6,6]);g.beginPath();g.moveTo(p.x0-p.amp,y+8);g.lineTo(p.x1+p.amp,y+8);g.stroke()}
 if(p.kind==='crumble'){g.strokeStyle='#000';g.globalAlpha=.55;g.lineWidth=2;g.beginPath();for(let k=1;k<4;k++){const cx=x0+w*k/4;g.moveTo(cx,y);g.lineTo(cx+6,y+9);g.lineTo(cx-4,y+16);g.lineTo(cx+5,y+24)}g.stroke()}
 g.restore()}
// ---- Hinweisschild am Einstieg, Schatz mit Lichtstrahl ----
function pdRelic(g,r,t){if(!r||r.got)return;g.save();const bob=Math.sin(t*2.2)*6,x=r.x,y=r.y+bob;g.globalCompositeOperation='lighter';
 const bm=g.createLinearGradient(0,y,0,y-900);bm.addColorStop(0,'rgba(255,210,63,.55)');bm.addColorStop(1,'rgba(255,210,63,0)');g.fillStyle=bm;g.fillRect(x-14,y-900,28,900);
 const rg=g.createRadialGradient(x,y,2,x,y,80);rg.addColorStop(0,'rgba(255,236,150,.95)');rg.addColorStop(1,'rgba(255,210,63,0)');g.fillStyle=rg;g.fillRect(x-80,y-80,160,160);
 g.globalCompositeOperation='source-over';const wv=Math.max(.25,Math.abs(Math.cos(t*2)))*17;g.fillStyle='#ffe27a';g.strokeStyle='#fff7cc';g.lineWidth=2;g.beginPath();g.moveTo(x,y-26);g.lineTo(x+wv,y);g.lineTo(x,y+26);g.lineTo(x-wv,y);g.closePath();g.fill();g.stroke();g.restore()}
// Einstieg für storyhud.js: Kulisse, Plattformen (mit Laufzeitzustand aus dem Terrain), Schild, Schatz
export function drawParkourScene(g,game,t,L){const s=game.story,pk=s&&s.cfg.parkour;if(!pk)return;const P=pk.platforms,T=s.terrain;
 P.forEach((p,i)=>pdSlab(g,p,T&&T.platforms[i],pk.deco,i,t,L));pdRelic(g,s.relic,t)}
