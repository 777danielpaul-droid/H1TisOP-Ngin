import{drawSpriteFighter,groundShadow}from'./sprites.js';
import{EFFECT}from'../core/config.js';
// Vektor-Skelett-Figuren (Tiger/Wolf). Pose = Winkel-Vektor, Animationen = Keyframes. Kein Asset-Laden nötig.
const PI=Math.PI;
export const PAL={
 tiger:{fur:'#2f6bff',dark:'#1a3fb8',light:'#7fb0ff',belly:'#eef4ff',stripe:'#0a1a5c',pants:'#2257ee',pantsD:'#173fb0',sash:'#3a6bff',out:'#050d33',eye:'#7ff6ff',glow:'#3fe0ff',stripes:1,wolf:0},
 wolf:{fur:'#6d6761',dark:'#3b3633',light:'#a39b92',belly:'#8e857b',stripe:'#25201d',pants:'#7a5430',pantsD:'#4f341a',sash:'#241c26',out:'#100b0b',eye:'#ff2a3a',glow:'#ff3a55',stripes:0,wolf:1}};
// Pose: [Torso-Neigung, Kopf, Hinterarm(ob,unt), Vorderarm(ob,unt), Hinterbein(Oberschenkel,Schienbein), Vorderbein, X-Versatz, Mund, Hüfthöhe(0=auto)]
// Winkel: 0 = nach unten, +π/2 = nach vorn.
const S=(tl,hd,ba1,ba2,fa1,fa2,bt,bs,ft,fs,hx=0,mo=0,hy=0)=>[tl,hd,ba1,ba2,fa1,fa2,bt,bs,ft,fs,hx,mo,hy];
const ST1=S(.12,0,.35,2.1,.75,2.35,-.55,-.15,.7,.1),ST2=S(.18,.05,.4,2.15,.8,2.4,-.62,-.2,.76,.16);
const CR=S(.28,.08,.5,2.2,.95,2.4,-1.15,.35,1.15,-.25),KOP=S(-1.45,-.3,-1.2,-1,-.9,-.8,1.2,1.55,1.35,1.55,0,1,-22),HITP=S(-.35,-.45,-.6,.5,.1,1,-.75,-.35,.35,.2,-14,1);
export const A={
 idle:{d:1.2,loop:1,k:[[0,ST1],[.6,ST2],[1.2,ST1]]},
 walk:{d:.64,loop:1,k:[[0,S(.12,0,.35,2.1,.75,2.35,-.65,-.2,.7,.15)],[.16,S(.14,0,.4,2.1,.7,2.3,.1,-.6,-.1,-.1)],[.32,S(.12,0,.35,2.1,.75,2.35,.65,.15,-.65,-.2)],[.48,S(.14,0,.4,2.1,.7,2.3,-.1,-.1,.1,-.6)],[.64,S(.12,0,.35,2.1,.75,2.35,-.65,-.2,.7,.15)]]},
 crouch:{d:1,k:[[0,CR]]},
 air:{d:1,k:[[0,S(.1,0,1,2.6,.9,2.5,.5,-.9,.9,-.4)]]},
 dash:{d:1,k:[[0,S(.5,.1,-.4,1.2,.5,2.4,-.9,-.5,.9,-.3)]]},
 airdash:{d:1,k:[[0,S(.9,.1,.4,1.6,1.1,1.8,.5,-.9,-.2,-1)]]},
 punch:{d:.4,k:[[0,ST1],[.08,S(0,0,.35,2.1,.3,2.7,-.55,-.15,.7,.1,-6)],[.14,S(.32,.05,.2,2,1.52,1.6,-.7,-.15,.75,.1,14,1)],[.26,S(.32,.05,.2,2,1.52,1.6,-.7,-.15,.75,.1,14,1)],[.4,ST1]]},
 kick:{d:.6,k:[[0,ST1],[.14,S(-.05,0,.4,2.1,.7,2.3,-.45,-.1,1.35,.2,-4)],[.24,S(-.2,-.02,.4,2.1,.7,2.3,-.45,-.1,1.5,1.45,8,1)],[.36,S(-.2,-.02,.4,2.1,.7,2.3,-.45,-.1,1.5,1.45,8,1)],[.48,S(-.05,0,.4,2.1,.7,2.3,-.45,-.1,1.35,.2,-4)],[.6,ST1]]},
 heavy:{d:.62,k:[[0,ST1],[.2,S(-.15,-.05,.3,2.2,-.7,.5,-.6,-.1,.5,.05,-12)],[.28,S(.4,.08,.3,2.1,1.5,1.55,-.85,-.1,.95,.3,24,1)],[.42,S(.4,.08,.3,2.1,1.5,1.55,-.85,-.1,.95,.3,24,1)],[.62,ST1]]},
 upper:{d:.6,k:[[0,ST1],[.14,S(.2,.05,.4,2.1,-.1,.6,-.9,.1,1,-.3,-4)],[.24,S(.05,-.1,.4,2.1,2.75,2.9,-.1,-.1,.15,.05,14,1)],[.38,S(.05,-.1,.4,2.1,2.75,2.9,-.1,-.1,.15,.05,14,1)],[.6,ST1]]},
 special:{d:.85,k:[[0,ST1],[.25,S(0,0,-.2,1.4,.2,1.5,-.7,-.1,.8,.1,-8)],[.38,S(.28,.05,1.5,1.55,1.5,1.55,-.75,-.15,.8,.1,12,1)],[.6,S(.28,.05,1.5,1.55,1.5,1.55,-.75,-.15,.8,.1,12,1)],[.85,ST1]]},
 cpunch:{d:.36,k:[[0,CR],[.08,S(.32,.08,.4,2.1,.4,2.5,-1.15,.35,1.15,-.25,-4)],[.14,S(.45,.1,.4,2.1,1.55,1.6,-1.15,.35,1.15,-.25,10,1)],[.26,S(.45,.1,.4,2.1,1.55,1.6,-1.15,.35,1.15,-.25,10,1)],[.36,CR]]},
 ckick:{d:.5,k:[[0,CR],[.1,S(.35,.08,.5,2.2,.95,2.4,-1,1.4,1.15,.2,-2,0,-60)],[.2,S(.55,.1,.5,2.2,.95,2.4,-1,1.4,1.35,1.5,10,1,-32)],[.34,S(.55,.1,.5,2.2,.95,2.4,-1,1.4,1.35,1.5,10,1,-32)],[.5,CR]]},
 jpunch:{d:.35,k:[[0,S(.1,0,1,2.6,.5,2.9,.5,-.9,.9,-.4)],[.1,S(.3,.05,.5,2.4,1.5,1.6,.3,-.7,.8,-.4,6,1)],[.35,S(.3,.05,.5,2.4,1.5,1.6,.3,-.7,.8,-.4,6,1)]]},
 jkick:{d:.4,k:[[0,S(.1,0,1,2.6,.9,2.5,.5,-.9,.9,-.4)],[.12,S(-.1,0,.5,2.2,.9,2.4,.3,-.9,1.45,1.4,6,1)],[.4,S(-.1,0,.5,2.2,.9,2.4,.3,-.9,1.45,1.4,6,1)]]},
 jheavy:{d:.5,k:[[0,S(0,0,2.5,2.8,2.6,2.8,.6,-.8,.9,-.5)],[.15,S(.6,.1,1.2,1,1.1,.9,.6,-.8,.9,-.3,8,1)],[.5,S(.6,.1,1.2,1,1.1,.9,.6,-.8,.9,-.3,8,1)]]},
 hit:{d:.4,k:[[0,HITP],[.4,S(-.2,-.25,-.4,.7,.2,1.2,-.7,-.3,.4,.15,-8,1)]]},
 airhit:{d:1,k:[[0,S(-.5,-.5,-.7,.6,.2,1.2,.3,-.6,.6,-.8,-6,1)]]},
 block:{d:1,k:[[0,S(.05,.1,.9,2.8,1.05,2.9,-.5,-.1,.6,.1)]]},
 cblock:{d:1,k:[[0,S(.3,.1,.9,2.8,1.05,2.9,-1.15,.35,1.15,-.25)]]},
 kd:{d:1,k:[[0,KOP]]},
 wakeup:{d:.25,k:[[0,KOP],[.25,ST1]]},
 win:{d:1,loop:1,k:[[0,S(-.05,-.1,2.7,2.8,2.6,2.7,-.5,-.1,.6,.1,0,1)],[.5,S(-.1,-.15,2.55,2.7,2.8,2.9,-.55,-.12,.65,.12,0,1)],[1,S(-.05,-.1,2.7,2.8,2.6,2.7,-.5,-.1,.6,.1,0,1)]]}};
function poseOf(f){const a=A[f.anim]||A.idle;const t=a.loop?(f.sf/60)%a.d:Math.min(f.animU,1)*a.d;const k=a.k;if(k.length===1)return k[0][1].slice();
 let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const[t0,p0]=k[i],[t1,p1]=k[i+1];let u=Math.max(0,Math.min(1,(t-t0)/(t1-t0||1)));u=u*u*(3-2*u);return p0.map((v,j)=>v+(p1[j]-v)*u)}
const rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
function chain(g,x,y,segs,col,out){const p=[[x,y]];for(const[a,l]of segs){const q=p[p.length-1];p.push([q[0]+Math.sin(a)*l,q[1]+Math.cos(a)*l])}
 g.lineCap='round';g.lineJoin='round';for(const pass of[0,1]){g.strokeStyle=pass?col:out;segs.forEach((s,i)=>{g.lineWidth=s[2]+(pass?0:5);g.beginPath();g.moveTo(...p[i]);g.lineTo(...p[i+1]);g.stroke()})}return p}
function stripesOn(g,p0,p1,th,C){if(!C.stripes)return;g.strokeStyle=C.stripe;g.lineWidth=3;for(const u of[.3,.55,.8]){const x=p0[0]+(p1[0]-p0[0])*u,y=p0[1]+(p1[1]-p0[1])*u,dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy)||1,px=-dy/l*th*.42,py=dx/l*th*.42;g.beginPath();g.moveTo(x-px,y-py);g.lineTo(x+px,y+py);g.stroke()}}
function arm(g,sx,sy,a1,a2,C,far){const col=far?C.dark:C.fur;const p=chain(g,sx,sy,[[a1,38,22],[a2,34,18]],col,C.out);stripesOn(g,p[0],p[1],22,C);stripesOn(g,p[1],p[2],18,C);
 const dx=Math.sin(a2),dy=Math.cos(a2);g.fillStyle='#e9eef8';g.strokeStyle=C.out;g.lineWidth=2;g.beginPath();g.arc(p[2][0]-dx*4,p[2][1]-dy*4,9.5,0,7);g.fill();g.stroke();
 const fx=p[2][0]+dx*9,fy=p[2][1]+dy*9;g.fillStyle=col;g.lineWidth=3;g.beginPath();g.arc(fx,fy,13,0,7);g.fill();g.stroke();
 g.strokeStyle=C.out;g.lineWidth=1.5;for(const o of[-5,0,5]){g.beginPath();g.moveTo(fx+dy*o*.9+dx*2,fy-dx*o*.9+dy*2);g.lineTo(fx+dy*o*.9+dx*10,fy-dx*o*.9+dy*10);g.stroke()}return[fx,fy]}
function leg(g,hx,hy,th,sh,C,far){const pc=far?C.pantsD:C.pants;const p=chain(g,hx,hy,[[th,46,36],[sh,44,29]],pc,C.out);
 g.fillStyle='#e9eef8';g.strokeStyle=C.out;g.lineWidth=2;g.beginPath();g.arc(p[2][0],p[2][1],11,0,7);g.fill();g.stroke();
 const fa=sh+PI/2,q=chain(g,p[2][0],p[2][1]+3,[[fa,26,16]],far?C.dark:C.fur,C.out);
 g.strokeStyle='#f3f3f3';g.lineWidth=2.2;for(const o of[-5,0,5]){g.beginPath();g.moveTo(q[1][0]+Math.sin(fa)*3-Math.cos(fa)*o*.5,q[1][1]+Math.cos(fa)*3+Math.sin(fa)*o*.5);g.lineTo(q[1][0]+Math.sin(fa)*9-Math.cos(fa)*o*.5,q[1][1]+Math.cos(fa)*9+Math.sin(fa)*o*.5);g.stroke()}}
function tail(g,C,t,sway){let x=-10,y=-8;const pts=[[x,y]];for(let i=0;i<8;i++){const a=PI+.1+i*.19+Math.sin(t*3-i*.7)*.12+sway;x+=Math.cos(a)*(C.wolf?14:15);y+=Math.sin(a)*(C.wolf?14:15);pts.push([x,y])}
 g.lineCap='round';for(const pass of[0,1])for(let i=0;i<8;i++){g.strokeStyle=pass?((C.stripes&&i%2)?C.stripe:C.fur):C.out;g.lineWidth=(C.wolf?16:12)-i*.7+(pass?0:4);g.beginPath();g.moveTo(...pts[i]);g.lineTo(...pts[i+1]);g.stroke()}}
function torso(g,C){const gr=g.createLinearGradient(-32,0,32,0);gr.addColorStop(0,C.dark);gr.addColorStop(.45,C.fur);gr.addColorStop(1,C.dark);g.fillStyle=gr;g.strokeStyle=C.out;g.lineWidth=4;
 g.beginPath();g.moveTo(-16,2);g.bezierCurveTo(-20,-16,-36,-26,-32,-50);g.quadraticCurveTo(0,-68,32,-50);g.bezierCurveTo(36,-26,20,-16,16,2);g.closePath();g.fill();g.stroke();
 g.fillStyle=C.belly;g.globalAlpha=C.wolf?.45:.95;g.beginPath();g.ellipse(4,-30,15,25,0,0,7);g.fill();g.globalAlpha=1;
 g.strokeStyle=C.out;g.lineWidth=2;g.globalAlpha=.55;for(const x of[-10,12]){g.beginPath();g.ellipse(x,-40,13,9,0,0,PI);g.stroke()}for(const y of[-27,-18,-9]){g.beginPath();g.moveTo(-8,y);g.lineTo(16,y);g.stroke()}g.beginPath();g.moveTo(4,-31);g.lineTo(4,-3);g.stroke();g.globalAlpha=1;
 if(C.stripes){g.strokeStyle=C.stripe;g.lineWidth=3.2;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-31+i*2,-46+i*10);g.lineTo(-19+i*2,-41+i*10);g.stroke();g.beginPath();g.moveTo(33-i*2,-46+i*10);g.lineTo(22-i*2,-41+i*10);g.stroke()}}
 else{g.strokeStyle=C.stripe;g.lineWidth=2.5;g.beginPath();g.moveTo(-6,-52);g.lineTo(6,-36);g.stroke()}
 for(const[x,y,r]of[[-19,-48,14],[23,-48,15]]){g.fillStyle=C.fur;g.strokeStyle=C.out;g.lineWidth=3;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke()}}
function head(g,C,mouth,dead){g.lineJoin='round';
 if(C.wolf){g.fillStyle=C.dark;g.strokeStyle=C.out;g.lineWidth=3;g.beginPath();g.moveTo(-16,-40);for(let i=0;i<6;i++){g.lineTo(-30+i*3,-34+i*7);g.lineTo(-20+i*3,-30+i*7)}g.lineTo(-4,-6);g.lineTo(10,-30);g.closePath();g.fill();g.stroke()}
 g.fillStyle=C.fur;g.strokeStyle=C.out;g.lineWidth=3;g.beginPath();if(C.wolf){g.moveTo(-14,-34);g.lineTo(-8,-66);g.lineTo(8,-38)}else{g.arc(-7,-41,10,0,7)}g.fill();g.stroke();
 g.fillStyle=C.wolf?'#3a2220':'#e8f0ff';g.beginPath();if(C.wolf){g.moveTo(-10,-38);g.lineTo(-7,-56);g.lineTo(3,-40)}else{g.arc(-7,-41,5,0,7)}g.fill();
 g.save();g.translate(14,-8);g.rotate(mouth*.45);g.fillStyle=C.wolf?C.dark:C.light;g.strokeStyle=C.out;g.beginPath();g.ellipse(C.wolf?12:8,3,C.wolf?17:13,5.5,0,0,7);g.fill();g.stroke();
 if(mouth>.3){g.fillStyle='#fff';for(const x of C.wolf?[6,14,22]:[4,12]){g.beginPath();g.moveTo(x,-1);g.lineTo(x+3,-7);g.lineTo(x+6,-1);g.fill()}g.fillStyle='#a01830';g.fillRect(2,-1,C.wolf?20:14,2)}g.restore();
 g.fillStyle=C.fur;g.strokeStyle=C.out;g.beginPath();g.ellipse(4,-22,22,20,0,0,7);g.fill();g.stroke();
 if(C.stripes){g.fillStyle=C.belly;g.beginPath();g.ellipse(10,-11,14,9,0,0,7);g.fill();g.strokeStyle=C.stripe;g.lineWidth=3;for(const[a,b,c,d]of[[-2,-40,2,-31],[6,-41,8,-32],[-10,-26,-3,-24],[-10,-17,-2,-17]]){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()}g.strokeStyle=C.out}
 g.fillStyle=C.wolf?C.light:C.belly;g.lineWidth=3;g.beginPath();g.ellipse(C.wolf?27:24,-16,C.wolf?22:15,C.wolf?9:10,0,0,7);g.fill();g.stroke();
 g.fillStyle='#10101a';g.beginPath();g.ellipse(C.wolf?47:37,-20,4.5,3.5,0,0,7);g.fill();
 if(C.stripes){g.strokeStyle='#dfe8ff';g.lineWidth=1.2;for(const o of[-3,2,7]){g.beginPath();g.moveTo(30,-12+o);g.lineTo(50,-16+o*1.6);g.stroke()}}
 if(dead){g.strokeStyle=C.out;g.lineWidth=3;g.beginPath();g.moveTo(9,-31);g.lineTo(19,-23);g.moveTo(19,-31);g.lineTo(9,-23);g.stroke()}
 else{g.fillStyle=C.eye;g.beginPath();g.moveTo(7,-30);g.lineTo(21,-26);g.lineTo(9,-23);g.closePath();g.fill();g.strokeStyle=C.out;g.lineWidth=4;g.beginPath();g.moveTo(3,-36);g.lineTo(23,-27);g.stroke()}
 if(C.wolf){g.strokeStyle='#b52a3a';g.lineWidth=1.8;g.beginPath();g.moveTo(2,-40);g.lineTo(12,-18);g.stroke()}}
// Leuchten an der Faust + Hyper-Beam (gemeinsam für Vektor- und Sprite-Figuren; im lokalen, nach vorn gespiegelten Raum)
export function attackFx(g,f,fist,glow){const m=f.move;
 if(f.state==='attack'&&m&&m.glow){
  const act=f.mf>=m.su-3&&f.mf<=m.su+m.ac+4,charge=m.proj&&f.mf>4&&f.mf<m.su+8;
  g.save();g.globalCompositeOperation='lighter';
  if(act||charge){const gr=g.createRadialGradient(fist[0],fist[1],2,fist[0],fist[1],40);gr.addColorStop(0,'#fff');gr.addColorStop(.35,glow);gr.addColorStop(1,'#0000');g.fillStyle=gr;g.beginPath();g.arc(fist[0],fist[1],40,0,7);g.fill()}
  if(m.beam&&f.mf>=m.su&&f.mf<m.su+m.ac){const pulse=.75+Math.sin(f.mf*1.3)*.25,h=44*pulse,x0=fist[0],BL=m.box?m.box[2]:560;
   const bg=g.createLinearGradient(0,fist[1]-h,0,fist[1]+h);bg.addColorStop(0,'#0000');bg.addColorStop(.35,glow);bg.addColorStop(.5,'#fff');bg.addColorStop(.65,glow);bg.addColorStop(1,'#0000');
   g.fillStyle=bg;g.fillRect(x0,fist[1]-h,BL,h*2);
   const eg=g.createLinearGradient(x0+BL-180,0,x0+BL,0);eg.addColorStop(0,'#fff0');eg.addColorStop(1,'#000f');g.globalCompositeOperation='destination-out';g.fillStyle=eg;g.fillRect(x0+BL-180,fist[1]-h-2,180,h*2+4)}
  g.restore()}
 if(f.state==='attack'&&m&&m.fx==='tails')tailsFx(g,f,m,glow);else if(f.state==='attack'&&m&&m.fx==='breath')breathFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='spitfire')spitFireFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='orbcharge')orbChargeFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='fistfire')fistFireFx(g,f,m,fist);else if(f.state==='attack'&&m&&m.fx==='shockfire')shockFireFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='bolt')boltFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='finbolt')finBoltFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='finswarm')finSwarmFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='swarm')swarmFx(g,f,m);else if(f.state==='attack'&&m&&m.super&&!m.fx)superFx(g,f,m,glow)}
// Gemeinsamer Hilfs-Renderer für weiche, organische Licht- und Energiewolken
const rigRgba=(c,a)=>{let h=String(c||'').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');if(h.length===8)h=h.slice(0,6);if(!/^[0-9a-f]{6}$/i.test(h))return`rgba(255,255,255,${a})`;return`rgba(${parseInt(h.slice(0,2),16)},${parseInt(h.slice(2,4),16)},${parseInt(h.slice(4,6),16)},${a})`};
const rigBlob=(g,x,y,rx,ry,c0,c1,c2,al,rot=0)=>{if(al<=.005||rx<=0||ry<=0)return;g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(rx,ry);g.globalAlpha=al;const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,c0);gr.addColorStop(.45,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,6.283);g.fill();g.restore()};
// Gemeinsamer Hyper-Fallback für Figuren ohne eigenen FX-Zweig:
// Weiche, pulsierende Energie-Aura, organische Lichtwelle nach vorn und sanfter Bodenschein.
function superFx(g,f,m,glow){const t=f.mf,su=m.su,end=su+m.ac;if(t<su-14||t>end+14)return;
 const grow=Math.min(1,Math.max(0,(t-su+14)/14)),fade=t>end?Math.max(0,1-(t-end)/14):1,pulse=.85+.15*Math.sin(t*.55),reach=Math.max(190,(m.box&&m.box[2]||300)*.62);
 g.save();g.globalCompositeOperation='lighter';
 if(t<su+10){const a=fade*(t<su?Math.min(1,grow):1)*.46;
  rigBlob(g,0,-88,78+24*pulse,118+30*pulse,'rgba(255,255,255,.7)',rigRgba(glow,.45),rigRgba(glow,0),a)}
 if(t>=su-2){const a=fade*Math.min(1,(t-su+2)/8),cx=36,cy=-88;
  rigBlob(g,cx+reach*.42,cy,reach*.58,34*pulse,rigRgba(glow,.35),rigRgba(glow,.14),rigRgba(glow,0),a);
  rigBlob(g,cx+reach*.32,cy,reach*.42,14*pulse,'rgba(255,255,255,.85)',rigRgba(glow,.45),rigRgba(glow,0),a*.9);
  rigBlob(g,cx,cy,44*pulse,44*pulse,'rgba(255,255,255,.9)',rigRgba(glow,.5),rigRgba(glow,0),a*.85);
  rigBlob(g,cx+reach*.25,0,reach*.45,14,rigRgba(glow,.28),rigRgba(glow,.1),rigRgba(glow,0),a)}
 g.restore()}
// Rabenschwarm (Korvus-Hyper): ein Schwarm leuchtender Geisterraben mit fließendem Lichtschweif und violettem Geisternebel.
function swarmFx(g,f,m){const t=f.mf,t0=m.su-6,t1=m.su+m.ac;if(t<t0||t>t1+14)return;
 const grow=Math.min(1,(t-t0)/10),fade=t>t1?Math.max(0,1-(t-t1)/14):1,L=(m.box?m.box[2]+m.box[0]:460)*.95,N=11,oy=-92,VIO='#b57cff',HOT='#f2e6ff',pts=[];
 const H=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 for(let i=0;i<N;i++){
  const sp=.65+H(i*3.1)*.6,ph=((t-t0)*sp/46+H(i*7.7))%1,u=Math.min(1,grow*ph*1.15),
   x=40+u*L,spread=(.12+H(i*1.9)*.88)*(.25+.75*u),y=oy+(H(i*5.3)-.5)*2*210*spread*.55+Math.sin(t*.25+i)*9,
   s=(26+H(i*2.2)*20)*(.75+.5*u),
   blink=.78+.22*Math.sin(t*.9+i*3.7),
   a=Math.min(1,u*5)*(1-Math.max(0,u-.85)/.15)*fade*blink;
  pts.push([x,y,s,Math.min(1,u*5)*(1-Math.max(0,u-.85)/.15)*fade]);g.save();g.translate(x,y);
  rigBlob(g,-s*.2,0,s*1.25,s*.72,'rgba(215,175,255,.32)','rgba(160,95,255,.14)','rgba(140,70,255,0)',a);
  const P=new Path2D(),Q=new Path2D(),B=new Path2D(),wph=t*.62+i*2.1;
  const wingP=(Pt,off,sq)=>{const u1=(Math.sin(wph+off)*.85+.12)*sq,u2=(Math.sin(wph+off-.85)*1.05+.1)*sq,sx=s*.04,sy=-s*.02,a1=Math.PI+u1,bx=Math.cos(a1)*s*.58,by=Math.sin(a1)*s*.58,wx=sx+bx,wy=sy+by;
   Pt.moveTo(sx,sy);Pt.quadraticCurveTo(sx+bx*.5-Math.sin(a1)*s*.07,sy+by*.5+Math.cos(a1)*s*.07,wx,wy);
   for(let k=-2;k<=2;k++){const a2=Math.PI+u2+k*.15,FL=s*(.5-Math.abs(k)*.11),c=Math.cos(a2),d=Math.sin(a2),tx=wx+c*FL,ty=wy+d*FL;
    Pt.moveTo(wx,wy);Pt.quadraticCurveTo(wx+c*FL*.55-d*FL*.1*(u2>0?1:-1),wy+d*FL*.55+c*FL*.1*(u2>0?1:-1),tx,ty)}
   for(let k=0;k<2;k++){const f=.32+k*.3,px=sx+bx*f,py=sy+by*f,a3=Math.PI+u1*.8+u2*.2-.12-k*.05,FL=s*(.27-k*.04);Pt.moveTo(px,py);Pt.lineTo(px+Math.cos(a3)*FL,py+Math.sin(a3)*FL)}};
  wingP(P,0,1);wingP(Q,.5,.85);
  B.moveTo(-s*.42,s*.01);B.quadraticCurveTo(-s*.05,-s*.17,s*.3,-s*.1);B.arc(s*.37,-s*.07,s*.1,-2.7,.5);B.lineTo(s*.7,-s*.03);B.lineTo(s*.45,s*.01);B.quadraticCurveTo(s*.1,s*.16,-s*.42,s*.01);
  P.moveTo(-s*.4,-s*.02);P.lineTo(-s*1.0,-s*.16);P.moveTo(-s*.4,s*.01);P.lineTo(-s*1.08,-s*.01);P.moveTo(-s*.4,s*.04);P.lineTo(-s*1.0,s*.15);
  // Fließender Geisterlicht-Schweif statt harter Linie
  const sw=Math.sin(t*.35+i*2.1)*s*.22,tg=g.createLinearGradient(-s*.8,0,-s*4.2,sw);tg.addColorStop(0,'rgba(235,210,255,.55)');tg.addColorStop(.45,'rgba(181,124,255,.28)');tg.addColorStop(1,'rgba(140,80,255,0)');
  g.globalAlpha=a*.85;g.fillStyle=tg;g.beginPath();g.moveTo(-s*.8,-s*.14);g.quadraticCurveTo(-s*2.4,sw*.5-s*.18,-s*4.2,sw);g.quadraticCurveTo(-s*2.4,sw*.5+s*.18,-s*.8,s*.14);g.closePath();g.fill();
  for(const[PP,m]of[[P,1],[Q,.5]]){g.globalAlpha=a*.24*m;g.strokeStyle=VIO;g.lineWidth=8;g.stroke(PP);
   g.globalAlpha=a*.68*m;g.strokeStyle=VIO;g.lineWidth=2.6;g.stroke(PP);
   g.globalAlpha=a*.95*m;g.strokeStyle=HOT;g.lineWidth=1.1;g.stroke(PP)}
  g.globalAlpha=a*.28;g.strokeStyle=VIO;g.lineWidth=9;g.stroke(B);g.globalAlpha=a*.85;g.lineWidth=3.2;g.stroke(B);g.globalAlpha=a;g.strokeStyle=HOT;g.lineWidth=1.2;g.stroke(B);
  rigBlob(g,s*.42,-s*.08,s*.11,s*.11,'rgba(255,255,255,1)','rgba(230,200,255,.6)','rgba(181,124,255,0)',a);
  g.restore()}
 pts.sort((p,q)=>p[0]-q[0]);
 for(let j=0;j<pts.length-1;j++){const A=pts[j],Bp=pts[j+1],al=Math.min(A[3],Bp[3]);if(al<.05)continue;
  rigBlob(g,(A[0]+Bp[0])/2+Math.sin(t*.07+j*3)*16,(A[1]+Bp[1])/2+Math.cos(t*.06+j*2)*12,72+H(j*4.1)*55,58+H(j*2.9)*45,'rgba(205,155,255,.35)','rgba(165,100,255,.15)','rgba(140,70,255,0)',al*.65*(.75+.25*Math.sin(t*.1+j)))}
 for(let q=0;q<6;q++){const u=q/5;rigBlob(g,40+u*L*grow+Math.sin(t*.05+q)*20,oy+Math.sin(q*2.3+t*.04)*50,105+H(q*2.7)*38,85+H(q*1.9)*30,'rgba(200,150,255,.22)','rgba(155,95,255,.1)','rgba(120,60,255,0)',fade*.5*Math.min(1,grow*1.5))}
 g.restore()}
// Neunschwanz-Inferno (Kitsune-Hyper): neun organische Geisterfeuer-Schwänze mit weichem Lichtkern, fließenden Spitzen & aufsteigenden Funken.
function tailsFx(g,f,m,glow){const t=f.mf,t0=m.su-8,t1=m.su+m.ac;if(t<t0||t>t1+10)return;
 const grow=Math.min(1,(t-t0)/12),fade=t>t1?Math.max(0,1-(t-t1)/10):1,L=(m.box?m.box[2]+m.box[0]:460)*.92*grow,N=9;
 g.save();g.globalCompositeOperation='lighter';
 const ox=-6,oy=-74,pulse=.85+.15*Math.sin(t*.65);
 rigBlob(g,ox,oy,95*grow,95*grow,'rgba(255,255,255,.85)',rigRgba(glow,.45),rigRgba(glow,0),fade*.85);
 for(let i=0;i<N;i++){
  const u=i/(N-1),ang=-.92+u*1.52+Math.sin(t*.18+i*1.7)*.09,len=L*(.7+.3*Math.sin(i*2.3+1)*.5+.3*(1-Math.abs(u-.45)*1.2)),
   cx=ox+Math.cos(ang)*len,cy=oy+Math.sin(ang)*len*.8+28*Math.sin(u*3)-6,
   bend=Math.sin(t*.32+i*1.1)*44,mx=ox+Math.cos(ang)*len*.5-Math.sin(ang)*bend,my=oy+Math.sin(ang)*len*.4+Math.cos(ang)*bend,
   nx=-Math.sin(ang),ny=Math.cos(ang);
  for(const[w,al,hot]of[[24*pulse,.26,false],[13*pulse,.58,false],[5.5*pulse,.92,true]]){
   const lg=g.createLinearGradient(ox,oy,cx,cy);
   lg.addColorStop(0,hot?'rgba(255,255,255,.95)':rigRgba(glow,.7));
   lg.addColorStop(.45,hot?'rgba(255,235,255,.65)':rigRgba(glow,.55));
   lg.addColorStop(.85,rigRgba(glow,.28));lg.addColorStop(1,rigRgba(glow,0));
   g.globalAlpha=fade*al;g.fillStyle=lg;g.beginPath();g.moveTo(ox-nx*w,oy-ny*w);g.quadraticCurveTo(mx-nx*w*1.35,my-ny*w*1.35,cx,cy);g.quadraticCurveTo(mx+nx*w*1.35,my+ny*w*1.35,ox+nx*w,oy+ny*w);g.closePath();g.fill()}
  const R=(18+6*Math.sin(t*.55+i))*pulse;
  rigBlob(g,cx,cy,R*2.2,R*1.8,'rgba(255,255,255,.92)',rigRgba(glow,.52),rigRgba(glow,0),fade*.9,ang);
  const sp=(t*.06+i*.19)%1,sx=ox+(cx-ox)*sp+Math.sin(t*.4+i*3)*12,sy=oy+(cy-oy)*sp-sp*18;
  rigBlob(g,sx,sy,4.5,3,'rgba(255,255,255,.95)',rigRgba(glow,.5),rigRgba(glow,0),fade*Math.sin(sp*Math.PI)*.85)}
 g.restore()}
// Drachen-Feuersturm (ST3-G0-Hyper): lebendiger, organischer Feuerstrom aus dem Maul mit weichen Glutwolken, heißem Kern & Funkenregen.
function breathFx(g,f,m){const t=f.mf,t0=m.su-6,t1=m.su+m.ac;if(t<t0||t>t1+12)return;
 const grow=Math.min(1,(t-t0)/10),fade=t>t1?Math.max(0,1-(t-t1)/12):1,L=(m.box?m.box[2]:520)*grow*(m.fxLen||1),MX=m.fxAt?m.fxAt[0]:59,MY=m.fxAt?m.fxAt[1]:-158,N=28,slope=m.fxSlope==null?.14:m.fxSlope;
 const PAL=m.fxPal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'],SZ=m.fxSize||1,AL=m.fxAlpha||1;
 g.save();g.globalCompositeOperation='lighter';
 rigBlob(g,MX+L*.42,MY+L*.42*slope,L*.55,78*SZ,rigRgba(PAL[1],.22),rigRgba(PAL[2],.1),rigRgba(PAL[2],0),fade*AL,Math.atan(slope));
 for(let j=N-1;j>=0;j--){const p=(j/N+t*.045)%1,x=MX+p*L,y=MY+p*L*slope+Math.sin(t*.38+j*2.1)*p*18*SZ-p*p*10*SZ,
   rx=(14+p*(84+16*Math.sin(t*.5+j)))*SZ,ry=(10+p*(54+10*Math.cos(t*.45+j)))*SZ,a=fade*Math.pow(1-p,.6)*(p<.05?p/.05:1)*AL;
  if(a<=.02)continue;
  rigBlob(g,x,y,rx,ry,p<.3?PAL[0]:PAL[1],p<.45?PAL[1]:PAL[2],PAL[3],Math.min(1,a)*.78,Math.atan(slope)+Math.sin(t*.25+j)*.15)}
 for(let j=0;j<12;j++){const p=(j/12+t*.075)%1,x=MX+p*L*.72,y=MY+p*L*.72*slope+Math.sin(t*.45+j*2.3)*p*8*SZ,rx=(10+p*34)*SZ,ry=(6+p*18)*SZ;
  rigBlob(g,x,y,rx,ry,'rgba(255,255,255,.92)',PAL[0],rigRgba(PAL[1],0),fade*AL*(1-p)*.65,Math.atan(slope))}
 rigBlob(g,MX,MY,48*SZ,42*SZ,'rgba(255,255,255,.95)',PAL[1],rigRgba(PAL[2],0),fade*AL);
 for(let i=0;i<16;i++){const p=(i*.067+t*.034)%1,x=MX+p*L*(.45+.55*((i*7)%3)/2),y=MY+p*L*slope*1.05-(12+(i*13)%52)*p-Math.sin(t*.28+i)*9,r=(1.8+(i%3)*1.1)*(1-p*.6);
  rigBlob(g,x,y,r*2.4,r*1.5,'rgba(255,255,255,.95)',PAL[1],rigRgba(PAL[2],0),fade*(1-p)*AL*.9)}
 g.restore()}
// Feuer-Spucken (Alien/A1LIEN-Hyper): tiefrotes, organisches Feuer aus dem Maul + flammenartiger Nebel um den Körper.
function spitFireFx(g,f,m){const t=f.mf,t0=m.su-12,end=m.su+m.ac;if(t<t0||t>end+24)return;
 const mo=f._mouth||m.fxAt||[78,-132],mx=mo[0],my=mo[1],PAL=m.fxPal||['#ffd9a0','#ff4a2a','#c0122acc','#40000000'],slope=m.fxSlope||.05;
 const ramp=Math.min(1,Math.max(0,(t-t0)/(m.su+8-t0))),fade=t>end?Math.max(0,1-(t-end)/20):1,I=ramp*fade;
 const spit=t>=m.su-2&&t<=end+6?Math.min(1,(t-m.su+2)/8)*(t>end?Math.max(0,1-(t-end)/6):1):0;
 const hh=n=>{const q=Math.sin(n*12.9898+7.233)*43758.5453;return q-Math.floor(q)};
 const tongue=(x,y,h,w,al,sw)=>{const gr=g.createLinearGradient(0,y,0,y-h);gr.addColorStop(0,'rgba(255,90,55,.85)');gr.addColorStop(.45,'rgba(220,28,40,.45)');gr.addColorStop(1,'rgba(120,10,30,0)');g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.75,y-h*.55,x+sw,y-h);g.quadraticCurveTo(x+w*.75,y-h*.5,x+w,y);g.closePath();g.fill()};
 const blob=(x,y,r,al,sx)=>rigBlob(g,x,y,r*(sx||1),r,PAL[0],PAL[1],PAL[3],al);
 g.save();
 for(let j=0;j<24;j++){const u=(j*.0417+t*.02+hh(j)*.6)%1,bx=-85+hh(j+3)*170,by=-8-hh(j+9)*150-u*40,h=(32+hh(j+5)*38)*(1-u*.35),w=12+hh(j+1)*13,sw=Math.sin(t*.13+j*1.7)*11;
  tongue(bx+Math.sin(t*.07+j)*8,by,h,w,I*.58*Math.pow(1-u,.8)*Math.min(1,u*7),sw)}
 for(let j=0;j<10;j++){const bx=-70+hh(j+20)*150,by=-20-hh(j+30)*190;blob(bx+Math.sin(t*.05+j*2)*10,by+Math.cos(t*.04+j)*8,42+hh(j+40)*40,I*.18*(.75+.25*Math.sin(t*.1+j)))}
 for(let j=0;j<4;j++)blob(-70+j*55+Math.sin(t*.06+j)*10,-10,74,I*.22,1.6);
 g.globalCompositeOperation='lighter';blob(mx,my,(12+spit*22)*(.85+.15*Math.sin(t*.7)),Math.min(1,I*.85));g.globalCompositeOperation='source-over';
 if(spit>0){const Lm=(m.box?m.box[2]:330)*.88*spit;
  rigBlob(g,mx+Lm*.46,my+Lm*.46*slope,Lm*.56,58*spit,'rgba(255,60,36,.32)','rgba(192,18,42,.16)','rgba(120,0,20,0)',spit,Math.atan(slope));
  for(let j=0;j<20;j++){const p=(j/20+t*.085)%1,x=mx+p*Lm,y=my+p*Lm*slope+Math.sin(t*.3+j*2.1)*p*20;blob(x,y,12+p*44,spit*Math.pow(1-p,.78)*Math.min(1,p*8),1.85)}
  g.globalCompositeOperation='lighter';for(let j=0;j<12;j++){const p=(j/12+t*.1)%1,x=mx+p*Lm*.78,y=my+p*Lm*slope+Math.sin(t*.35+j*2)*p*10;blob(x,y,6+p*20,spit*(1-p)*.58,2.2)}g.globalCompositeOperation='source-over';
  for(let j=0;j<14;j++){const p=(j/14+t*.12+hh(j+70)*.2)%1,x=mx+p*Lm*.9,y=my+p*Lm*slope+(hh(j+80)-.5)*(20+p*60);g.save();g.translate(x,y);g.rotate(Math.PI/2);tongue(0,0,32+hh(j+90)*52,5+p*9,spit*Math.sin(p*Math.PI)*.58,Math.sin(t*.4+j)*8);g.restore()}
  g.globalCompositeOperation='lighter';for(let j=0;j<14;j++){const p=(j/14+t*.05+hh(j)*.3)%1,x=mx+p*Lm*1.05,y=my+p*Lm*slope-(hh(j+60)-.3)*74*p;rigBlob(g,x,y,4.5*(1-p)+1.2,3*(1-p)+.8,'rgba(255,230,190,.95)',PAL[1],'rgba(192,18,42,0)',spit*(1-p)*.9)}}
 g.restore()}
// Energiekugel (Anubis-Hyper): sammelt lebendige, wirbelnde Geisterenergie zwischen den Händen; beim Abschuss übernimmt look 'orb'.
function orbChargeFx(g,f,m){const t=f.mf,d=m.proj;if(!d||t>d.frame+3)return;
 const PAL=d.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],k=Math.min(1,t/d.frame),fade=t>d.frame?Math.max(0,1-(t-d.frame)/3):1,R=(10+k*d.h*.34)*(1+.06*Math.sin(t*.9)),x=d.ox||64,y=d.y;
 g.save();g.globalCompositeOperation='lighter';g.translate(x,y);
 rigBlob(g,0,0,R*2.1,R*2.1,rigRgba(PAL[1],.34),rigRgba(PAL[2],.15),rigRgba(PAL[2],0),fade*(.3+.6*k));
 rigBlob(g,0,0,R*1.15,R*1.15,'rgba(255,255,255,.95)',PAL[1],PAL[3],fade*(.45+.55*k));
 for(let j=0;j<3;j++){g.save();g.rotate(t*.12*(j%2?-1:1)+j*2.09);const rx=R*(1.1+.22*j),ry=R*(.34+.08*j);
  const rg=g.createLinearGradient(-rx,0,rx,0);rg.addColorStop(0,rigRgba(PAL[1],0));rg.addColorStop(.5,rigRgba(PAL[0],.75));rg.addColorStop(1,rigRgba(PAL[1],0));
  g.globalAlpha=fade*k*.65;g.fillStyle=rg;g.beginPath();g.ellipse(0,0,rx,ry,0,0,6.283);g.fill();g.restore()}
 for(let i=0;i<8;i++){const ph=(t*.08+i*.125)%1,an=i*.785+t*.09,rr=R*(2.2-ph*1.7);
  rigBlob(g,Math.cos(an)*rr,Math.sin(an)*rr,3.5,2.2,'rgba(255,255,255,.9)',PAL[1],rigRgba(PAL[2],0),fade*k*Math.sin(ph*Math.PI)*.85)}
 g.restore()}
// Flammenfaust (Ursus-Special): glühende, organische Feuerpranken mit weicher Aura und strahlender Glutwelle beim Einschlag.
function fistFireFx(g,f,m,fist){const t=f.mf,end=m.su+m.ac,Z=m.fxSize||1;if(t>end+14)return;
 const PAL=m.fxPal||['#fff0c8','#ff9a30','#d2401acc','#7a1a0a00'],k=t<m.su?Math.min(1,.25+t/(m.su*.8)):1,fade=t>end?Math.max(0,1-(t-end)/14):1,A=k*fade;
 const flame=(x,y,s)=>{rigBlob(g,x,y,36*s,36*s,PAL[0],PAL[1],PAL[3],A*.85);
  for(let i=0;i<7;i++){const a=Math.PI+(i-3)*.38+Math.sin(t*.6+i*1.9)*.25,L=(32+(i%3)*14)*s*(.68+.32*Math.sin(t*.7+i*2.1)),w=7.5*s;
   let dx=Math.cos(a),dy=Math.sin(a)-.48;const dd=Math.hypot(dx,dy);dx/=dd;dy/=dd;const px=-dy,py=dx,tx=x+dx*L,ty=y+dy*L;
   const lg=g.createLinearGradient(x,y,tx,ty);lg.addColorStop(0,PAL[0]);lg.addColorStop(.45,PAL[1]);lg.addColorStop(1,PAL[3]);
   g.globalAlpha=A*.82;g.fillStyle=lg;g.beginPath();g.moveTo(x+px*w,y+py*w);g.quadraticCurveTo(x+dx*L*.45+px*w*1.35,y+dy*L*.45+py*w*1.35,tx,ty);g.quadraticCurveTo(x+dx*L*.45-px*w*1.35,y+dy*L*.45-py*w*1.35,x-px*w,y-py*w);g.closePath();g.fill()}};
 g.save();g.globalCompositeOperation='lighter';
 if(m.super)rigBlob(g,0,-86,86,120,rigRgba(PAL[1],.35),rigRgba(PAL[2],.14),rigRgba(PAL[2],0),A*(.82+.18*Math.sin(t*.55)));
 flame(fist[0],fist[1],1.35*Z*k);flame(10,fist[1]+16,.75*Z*k);
 if(t>=m.su&&t<end+8){const p=(t-m.su)/(m.ac+8),R=(26+p*88)*Z;
  const rg=g.createRadialGradient(fist[0],fist[1],R*.45,fist[0],fist[1],R*1.15);rg.addColorStop(0,'rgba(255,240,200,0)');rg.addColorStop(.68,rigRgba(PAL[1],.65));rg.addColorStop(.86,rigRgba(PAL[0],.85));rg.addColorStop(1,'rgba(255,154,48,0)');
  g.globalAlpha=(1-p)*fade;g.fillStyle=rg;g.beginPath();g.arc(fist[0],fist[1],R*1.15,0,6.283);g.fill();
  for(let i=0;i<11;i++){const ang=i/11*Math.PI*2+i*.7,dd=p*(52+(i%3)*24);rigBlob(g,fist[0]+Math.cos(ang)*dd,fist[1]+Math.sin(ang)*dd-p*16,4*(1-p)+1,2.6*(1-p)+.8,'rgba(255,255,255,.95)',PAL[1],rigRgba(PAL[2],0),(1-p)*fade)}}
 g.restore()}
// Solar-Inferno (Leon-Hyper): strahlende, weiche Sonnenfeuer-Druckwellen lösen sich aus den Pranken und fließen nach vorn.
function shockFireFx(g,f,m){const t=f.mf,t0=m.su-6,t1=m.su+m.ac;if(t<t0||t>t1+12)return;
 const grow=Math.min(1,(t-t0)/10),fade=t>t1?Math.max(0,1-(t-t1)/12):1,L=(m.box?m.box[2]:520)*(m.fxLen||1),MX=m.fxAt?m.fxAt[0]:80,MY=m.fxAt?m.fxAt[1]:-118,SZ=m.fxSize||1,AL=m.fxAlpha||1,N=2,A=1.1,slope=m.fxSlope||0;
 const PAL=m.fxPal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'];
 g.save();g.globalCompositeOperation='lighter';
 for(let j=N-1;j>=0;j--){const p=(j/N+t*.042)%1,R=(24+p*84)*SZ,lead=MX+p*L*grow,x=lead-R,y=MY+p*L*slope+Math.sin(t*.35+j*2.3)*p*7,a=fade*AL*Math.pow(1-p,.65)*(p<.06?p/.06:1);
  if(a<=.02)continue;
  rigBlob(g,x+R*.3,y,R*1.5,R*1.2,rigRgba(PAL[1],.24),rigRgba(PAL[2],.1),rigRgba(PAL[2],0),Math.min(1,a));
  for(let k=2;k>=0;k--){g.save();g.translate(x-k*R*.4,y);g.scale(1-k*.11,1-k*.1);g.globalAlpha=Math.min(1,a)*[.95,.42,.18][k];
   const gr=g.createRadialGradient(0,0,R*.24,0,0,R*1.06);gr.addColorStop(0,PAL[3]);gr.addColorStop(.45,PAL[2]);gr.addColorStop(.78,PAL[1]);gr.addColorStop(.95,PAL[0]);gr.addColorStop(1,rigRgba(PAL[0],0));
   g.fillStyle=gr;g.beginPath();g.arc(0,0,R*1.06,-A,A);g.quadraticCurveTo(R*.28,0,R*1.06*Math.cos(A),-R*1.06*Math.sin(A));g.closePath();g.fill();
   if(!k){const cr=g.createRadialGradient(0,0,R*.62,0,0,R*1.04);cr.addColorStop(0,'rgba(255,255,255,0)');cr.addColorStop(.74,'rgba(255,255,255,.85)');cr.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=cr;g.beginPath();g.arc(0,0,R*1.04,-A*.9,A*.9);g.quadraticCurveTo(R*.52,0,R*1.04*Math.cos(A*.9),-R*1.04*Math.sin(A*.9));g.closePath();g.fill()}
   g.restore()}}
 rigBlob(g,MX,MY,48*SZ,48*SZ,'rgba(255,255,255,.95)',PAL[1],rigRgba(PAL[2],0),fade*AL*(.78+.22*Math.sin(t*.7)));
 for(let i=0;i<14;i++){const p=(i*.071+t*.032)%1,x=MX+p*L*grow*(.45+.55*((i*7)%3)/2),y=MY-(12+(i*13)%50)*p-Math.sin(t*.28+i)*9,r=(1.8+(i%3)*.9)*(1-p*.6);
  rigBlob(g,x,y,r*2.4,r*1.4,'rgba(255,255,255,.95)',PAL[1],rigRgba(PAL[2],0),fade*(1-p)*AL*.9)}
 g.restore()}
// Blitz-Kamehameha (H!T-Hyper): 1) Einschlag von oben, 2) Plasma-Aufladung, 3) Energiekugel zwischen den Händen, 4) leuchtender Plasma-Blitzstrahl.
const rn=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
function zig(g,x0,y0,x1,y1,n,amp,seed){g.beginPath();g.moveTo(x0,y0);const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;for(let i=1;i<n;i++){const u=i/n,o=(rn(i,seed)-.5)*2*amp;g.lineTo(x0+dx*u+nx*o,y0+dy*u+ny*o)}g.lineTo(x1,y1)}
function bolt(g,x0,y0,x1,y1,n,amp,seed,w,a){
 for(const[lw,col,al]of[[w*4.4,'#2b7fff',.16],[w*2.4,'#60bfff',.38],[w*1.2,'#bdeaff',.72],[w*.48,'#ffffff',1]]){g.globalAlpha=a*al;g.strokeStyle=col;g.lineWidth=lw;zig(g,x0,y0,x1,y1,n,amp,seed);g.stroke()}}
function boltFx(g,f,m){const t=f.mf,su=m.su,end=su+m.ac,seed=Math.floor(t/2)*3.7;if(t<3||t>end+10)return;
 const HX=-26,HY=-170,OX=74,OY=-105,L=(m.box?m.box[2]:620)*.96;
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 if(t>=3&&t<=26){const a=t<8?(t-3)/5:Math.max(0,1-(t-8)/18);
  bolt(g,HX+rn(1,seed)*30-15,-1100,HX,HY,22,34,seed,5,a);
  for(let b=0;b<2;b++){const y=-900+b*260+rn(b,seed)*120;bolt(g,HX+(rn(b,2)-.5)*20,y,HX+(b?1:-1)*(80+rn(b,seed)*60),y+130,5,14,seed+b,2.2,a*.8)}
  rigBlob(g,HX,HY,105,105,'rgba(255,255,255,.92)','rgba(143,216,255,.5)','rgba(63,160,255,0)',a*.85)}
 if(t>=7&&t<=end+8){const fade=t>end?Math.max(0,1-(t-end)/8):Math.min(1,(t-7)/8);
  rigBlob(g,0,-95,130,165,'rgba(191,230,255,.35)','rgba(63,160,255,.16)','rgba(16,96,255,0)',fade*(.85+.15*Math.sin(t*.7)));
  for(let i=0;i<7;i++){const sd=seed+i*5.3,x=(rn(i,sd)-.5)*130,y=-20-rn(i+9,sd)*160,an=rn(i+3,sd)*6.28,l=22+rn(i+5,sd)*36;bolt(g,x,y,x+Math.cos(an)*l,y+Math.sin(an)*l,4,7,sd,1.5,fade*.85)}}
 if(t>=su*.4&&t<su){const u=(t-su*.4)/(su*.6),R=8+u*22+Math.sin(t*1.1)*2.5;
  rigBlob(g,18,-96,R*2.4,R*2.4,'rgba(255,255,255,.95)','rgba(159,224,255,.55)','rgba(63,160,255,0)',1);
  for(let i=0;i<6;i++){const an=rn(i,seed)*6.28;bolt(g,18,-96,18+Math.cos(an)*R*2.2,-96+Math.sin(an)*R*2.2,4,6,seed+i,1.4,.85)}}
 if(t>=su&&t<=end+10){const grow=Math.min(1,(t-su+1)/6),fade=t>end?Math.max(0,1-(t-end)/10):1,len=L*grow,wob=1+.08*Math.sin(t*1.4);
  rigBlob(g,OX+len*.5,OY,len*.56,64*wob,'rgba(111,208,255,.34)','rgba(47,127,255,.14)','rgba(47,127,255,0)',fade);
  rigBlob(g,OX+len*.5,OY,len*.52,24*wob,'rgba(255,255,255,.78)','rgba(175,232,255,.35)','rgba(63,160,255,0)',fade);
  const jag=(w,a)=>{g.globalAlpha=fade*a;g.lineWidth=w;zig(g,OX,OY,OX+len,OY+Math.sin(t*.5)*5,16,9,seed);g.stroke()};
  g.strokeStyle='#2f7fff';jag(86*wob,.16);g.strokeStyle='#6fd0ff';jag(46*wob,.34);g.strokeStyle='#cfeeff';jag(22*wob,.75);g.strokeStyle='#fff';jag(9*wob,.95);
  for(let i=0;i<7;i++){const u=(i+rn(i,seed))/7,bx=OX+len*u,by=OY,an=(rn(i+4,seed)<.5?-1:1)*(.35+rn(i+8,seed)*.5);bolt(g,bx,by,bx+Math.cos(an)*70,by+Math.sin(an)*70*(rn(i,3)<.5?1:-1)+(rn(i,5)-.5)*40,4,9,seed+i,1.8,fade*.85)}
  rigBlob(g,OX+8,OY,74*wob,74*wob,'rgba(255,255,255,.95)','rgba(143,216,255,.55)','rgba(63,160,255,0)',fade);
  rigBlob(g,OX+len,OY,96*wob,96*wob,'rgba(255,255,255,.95)','rgba(143,216,255,.55)','rgba(63,160,255,0)',fade);
  rigBlob(g,OX+len*.5,8,len*.54,18,'rgba(143,216,255,.35)','rgba(63,160,255,.14)','rgba(63,160,255,0)',fade)}
 g.restore()}
// H!T 10er-Combo-Finisher (SUPER BLITZ-KAMEHAMEHA):
// Phase 1: Sofortiges, gewaltiges Plasma-Kamehameha nach vorn; Phase 2: Coole Siegespose + scharf im Zickzack (links-rechts) aus dem Himmel einschlagender Mega-Blitz auf die Gegnerposition!
function skyZigPath(x0,y0,x1,y1,kinks,swing,seed,drop=1){
 // Erzeugt einen scharfen, abwechselnd nach LINKS und RECHTS knickenden Zickzack-Blitz von oben nach unten (inkl. Unter-Zacken)
 const pts=[[x0,y0]],elbows=[];
 for(let i=1;i<kinks;i++){const u=i/kinks,env=Math.sin(u*Math.PI),dir=i%2?-1:1;
  const amp=swing*(.62+.52*rn(i*7.1,seed))*(.35+.65*env);
  const ex=x0+(x1-x0)*u+dir*amp,ey=y0+(y1-y0)*u+(rn(i*3.9,seed)-.5)*34;
  elbows.push([ex,ey,dir,u]);
  const prev=pts[pts.length-1];
  // Zwei scharfe Zwischenknicke zwischen den Haupt-Ecken für authentischen Hochspannungs-Look
  for(let s=1;s<=2;s++){const su=s/3,jx=(rn(i*19+s*5,seed)-.5)*28,jy=(rn(i*13+s*7,seed)-.5)*16;
   pts.push([prev[0]+(ex-prev[0])*su+jx,prev[1]+(ey-prev[1])*su+jy])}
  pts.push([ex,ey])}
 const last=pts[pts.length-1];
 pts.push([(last[0]+x1)/2+(rn(91,seed)-.5)*24,(last[1]+y1)/2]);pts.push([x1,y1]);
 if(drop>=.999)return{pts,elbows};
 const maxI=Math.max(1,Math.floor((pts.length-1)*drop)),frac=(pts.length-1)*drop-maxI;
 const cut=pts.slice(0,maxI+1);
 if(maxI<pts.length-1){const a=pts[maxI],b=pts[maxI+1];cut.push([a[0]+(b[0]-a[0])*frac,a[1]+(b[1]-a[1])*frac])}
 return{pts:cut,elbows:elbows.filter(e=>e[3]<=drop)}}
function drawSkyBolt(g,pts,w,a){
 if(pts.length<2)return;
 for(const[lw,col,al]of[[w*6.4,'#5a1eff',.18],[w*3.4,'#2b8cff',.38],[w*1.65,'#a6ecff',.76],[w*.62,'#ffffff',1]]){
  g.globalAlpha=Math.min(1,a*al);g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)g.lineTo(pts[i][0],pts[i][1]);g.stroke()}}
// Einzelner leuchtender Geisterrabe (gleicher Stil wie im Rabenschwarm), Blickrichtung +x, gedreht um rot; wph = Flügelschlag-Phase, trail > 0 = Lichtschweif
function ravenGlow(g,x,y,s,rot,wph,a,trail){if(a<=.02)return;
 const VIO='#b57cff',HOT='#f2e6ff';g.save();g.translate(x,y);g.rotate(rot);
 rigBlob(g,-s*.2,0,s*1.25,s*.72,'rgba(215,175,255,.32)','rgba(160,95,255,.14)','rgba(140,70,255,0)',a);
 const P=new Path2D(),Q=new Path2D(),B=new Path2D();
 const wingP=(Pt,off,sq)=>{const u1=(Math.sin(wph+off)*.85+.12)*sq,u2=(Math.sin(wph+off-.85)*1.05+.1)*sq,sx=s*.04,sy=-s*.02,a1=Math.PI+u1,bx=Math.cos(a1)*s*.58,by=Math.sin(a1)*s*.58,wx=sx+bx,wy=sy+by;
  Pt.moveTo(sx,sy);Pt.quadraticCurveTo(sx+bx*.5-Math.sin(a1)*s*.07,sy+by*.5+Math.cos(a1)*s*.07,wx,wy);
  for(let k=-2;k<=2;k++){const a2=Math.PI+u2+k*.15,FL=s*(.5-Math.abs(k)*.11),c=Math.cos(a2),d=Math.sin(a2),tx=wx+c*FL,ty=wy+d*FL;
   Pt.moveTo(wx,wy);Pt.quadraticCurveTo(wx+c*FL*.55-d*FL*.1*(u2>0?1:-1),wy+d*FL*.55+c*FL*.1*(u2>0?1:-1),tx,ty)}};
 wingP(P,0,1);wingP(Q,.5,.85);
 B.moveTo(-s*.42,s*.01);B.quadraticCurveTo(-s*.05,-s*.17,s*.3,-s*.1);B.arc(s*.37,-s*.07,s*.1,-2.7,.5);B.lineTo(s*.7,-s*.03);B.lineTo(s*.45,s*.01);B.quadraticCurveTo(s*.1,s*.16,-s*.42,s*.01);
 P.moveTo(-s*.4,-s*.02);P.lineTo(-s*1.0,-s*.16);P.moveTo(-s*.4,s*.01);P.lineTo(-s*1.08,-s*.01);P.moveTo(-s*.4,s*.04);P.lineTo(-s*1.0,s*.15);
 if(trail){const tl=s*(1.6+trail*2.6),tg=g.createLinearGradient(-s*.8,0,-tl,0);tg.addColorStop(0,'rgba(235,210,255,.55)');tg.addColorStop(.45,'rgba(181,124,255,.28)');tg.addColorStop(1,'rgba(140,80,255,0)');
  g.globalAlpha=a*.85;g.fillStyle=tg;g.beginPath();g.moveTo(-s*.8,-s*.14);g.lineTo(-tl,0);g.lineTo(-s*.8,s*.14);g.closePath();g.fill()}
 for(const[PP,m]of[[P,1],[Q,.5]]){g.globalAlpha=a*.24*m;g.strokeStyle=VIO;g.lineWidth=8;g.stroke(PP);g.globalAlpha=a*.68*m;g.lineWidth=2.6;g.stroke(PP);g.globalAlpha=a*.95*m;g.strokeStyle=HOT;g.lineWidth=1.1;g.stroke(PP)}
 g.globalAlpha=a*.28;g.strokeStyle=VIO;g.lineWidth=9;g.stroke(B);g.globalAlpha=a*.85;g.lineWidth=3.2;g.stroke(B);g.globalAlpha=a;g.strokeStyle=HOT;g.lineWidth=1.2;g.stroke(B);
 rigBlob(g,s*.42,-s*.08,s*.11,s*.11,'rgba(255,255,255,1)','rgba(230,200,255,.6)','rgba(181,124,255,0)',a);
 g.restore()}
// Korvus 10er-Combo-Finisher „Rabensturz“: Phase 1 = Rabenschwarm stürmt vor (swarmFx), 2 = Power-Pose, Raben kreisen um Korvus, 3 = dunkle Schwarm-Wolke sammelt sich über dem Gegner, 4 = der Schwarm stürzt herab (Einschlag, Federn, kein Blitz)
function finSwarmFx(g,f,m){const t=f.mf,sk=m.skyBolt,sb=f._skyBolt,sw=f._skyWarn;
 swarmFx(g,f,m);
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 // Phase 2a: Power-Pose – Geisterraben umkreisen Korvus, violette Aura
 if(sk&&t>=sk.poseAt){const fade=Math.max(0,1-Math.max(0,t-(m.su+m.ac+m.rc-12))/12),w=Math.min(1,(t-sk.poseAt)/14);
  rigBlob(g,0,-108,120,160,'rgba(150,95,255,.3)','rgba(95,50,230,.14)','rgba(60,20,200,0)',fade*w);
  for(let i=0;i<7;i++){const an=t*.06+i*.8976,rx=80+Math.sin(t*.05+i)*14,ry=46,x=Math.cos(an)*rx,y=-118+Math.sin(an)*ry*1.2,dep=Math.sin(an);
   ravenGlow(g,x,y,21+dep*4,Math.atan2(Math.cos(an)*ry,-Math.sin(an)*rx),t*.62+i*2.1,fade*w*(.7+.3*dep),.4)}}
 // Phase 2b: Vorwarnung – dunkler Schwarm kreist in einer Wolke über dem Gegner, Schatten am Boden
 if(sw&&!sb){const u=Math.min(1,sw.t/26),tx=(sw.x-f.x)*f.facing,gy=sw.floor-f.y;
  rigBlob(g,tx,-440,210*u+60,115*u+30,'rgba(78,34,150,.55)','rgba(115,62,225,.28)','rgba(60,20,160,0)',u*.95);
  rigBlob(g,tx,gy+2,112*u+34,24,'rgba(190,150,255,.5)','rgba(120,70,235,.24)','rgba(60,20,180,0)',u*.9);
  for(let i=0;i<11;i++){const an=t*.1+i*.571+rn(i,3)*.4,rx=(95+rn(i,5)*80)*u+22,ry=(34+rn(i,9)*28)*u+8;
   ravenGlow(g,tx+Math.cos(an)*rx,-445+Math.sin(an)*ry,17+rn(i,2)*10,Math.atan2(Math.cos(an)*ry,-Math.sin(an)*rx),t*.6+i*2.1,u*.9,.3)}}
 // Phase 2c: der Schwarm stürzt aus großer Höhe auf den Gegner, Einschlag mit Druckwelle, Federn und Violett-Licht (kein Blitz)
 if(sb&&sb.t<60){const k=sb.t,tx=(sb.x-f.x)*f.facing,ty=sb.y-f.y-70,gy=sb.floor-f.y;
  if(k<22){for(let i=0;i<14;i++){const sx=tx+(rn(i,4)-.5)*300,dl=rn(i,8)*.35,u=Math.min(1,Math.max(0,(k/10-dl)/(1-dl))),e=u*u,ex=tx+(rn(i,6)-.5)*44,
    x=sx+(ex-sx)*e,y=-900+(ty+900)*e+(rn(i,2)-.5)*24;
    ravenGlow(g,x,y,25+rn(i,1)*10,Math.atan2(ty-y,ex-x),k*.9+i*1.7,.95*(1-Math.max(0,(k-16)/6)),1)}}
  if(k>=8){const q=Math.min(1,(k-8)/22),fa=Math.max(0,1-(k-8)/42);
   rigBlob(g,tx,ty,150*q+40,120*q+30,'rgba(255,245,255,.9)','rgba(190,140,255,.5)','rgba(90,40,230,0)',fa);
   rigBlob(g,tx,gy,210*q+50,34*q+10,'rgba(210,170,255,.6)','rgba(130,80,240,.28)','rgba(70,30,200,0)',fa);
   for(let r=0;r<3;r++){const rq=Math.min(1,Math.max(0,q-r*.18));g.globalAlpha=fa*(1-rq*.6)*.8;g.strokeStyle=r%2?'#b57cff':'#efe0ff';g.lineWidth=4-r;g.beginPath();g.ellipse(tx,gy,40+rq*230,10+rq*34,0,0,6.283);g.stroke()}
   for(let i=0;i<18;i++){const an=rn(i,7)*6.283,d=q*(80+rn(i,3)*170),x1=tx+Math.cos(an)*d*.45,y1=ty+Math.sin(an)*d*.4,x2=tx+Math.cos(an)*d,y2=ty+Math.sin(an)*d*.8;
    g.globalAlpha=fa*.9;g.strokeStyle=i%3?'#d9b8ff':'#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}}}
 g.restore()}
function finBoltFx(g,f,m){const t=f.mf,su=m.su,end=su+m.ac,seed=Math.floor(t/2)*3.7,sb=f._skyBolt,sw=f._skyWarn;
 const OX=74,OY=-105,L=(m.box?m.box[2]:760)*.96;
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 // Phase 1a: Kurzes, explosionsartiges Hand-Aufladen direkt nach Zeitlupe
 if(t>=1&&t<su){const u=t/Math.max(1,su),R=16+u*36+Math.sin(t*1.6)*4;
  rigBlob(g,OX-14,OY,R*3.2,R*3.2,'rgba(255,255,255,.98)','rgba(110,205,255,.65)','rgba(100,40,255,0)',1);
  for(let i=0;i<9;i++){const an=rn(i,seed)*6.283;bolt(g,OX-14,OY,OX-14+Math.cos(an)*R*2.8,OY+Math.sin(an)*R*2.8,5,10,seed+i,1.8,.95)}}
 // Phase 1b: Gewaltiges Plasma-Kamehameha nach vorn (mit pulsierenden Energieringen & wilden Seitenblitzen)
 if(t>=su&&t<=end+10){const grow=Math.min(1,(t-su+1)/4),fade=t>end?Math.max(0,1-(t-end)/10):1,len=L*grow,wob=1+.1*Math.sin(t*1.7);
  rigBlob(g,OX+len*.5,OY,len*.58,108*wob,'rgba(95,185,255,.42)','rgba(110,48,255,.22)','rgba(65,10,220,0)',fade);
  rigBlob(g,OX+len*.5,OY,len*.54,38*wob,'rgba(255,255,255,.92)','rgba(165,238,255,.48)','rgba(63,160,255,0)',fade);
  const jag=(w,a)=>{g.globalAlpha=fade*a;g.lineWidth=w;zig(g,OX,OY,OX+len,OY+Math.sin(t*.6)*7,18,12,seed);g.stroke()};
  g.strokeStyle='#622aff';jag(116*wob,.2);g.strokeStyle='#3dbaff';jag(62*wob,.42);g.strokeStyle='#dcf6ff';jag(28*wob,.85);g.strokeStyle='#fff';jag(13*wob,1);
  // Entlang des Strahls nach vorn schießende Plasma-Druckringe
  for(let r=0;r<5;r++){const pu=((t-su)*.09+r/5)%1,rx=OX+pu*len,ry=OY,rad=(34+pu*30)*wob;
   g.globalAlpha=fade*(1-pu)*.75;g.strokeStyle=r%2?'#c490ff':'#9ef0ff';g.lineWidth=3.2*(1-pu*.5);
   g.beginPath();g.ellipse(rx,ry,14,rad,0,0,6.283);g.stroke()}
  for(let i=0;i<10;i++){const u=(i+rn(i,seed))/10,bx=OX+len*u,by=OY,an=(rn(i+4,seed)<.5?-1:1)*(.35+rn(i+8,seed)*.55);bolt(g,bx,by,bx+Math.cos(an)*86,by+Math.sin(an)*86*(rn(i,3)<.5?1:-1)+(rn(i,5)-.5)*48,5,12,seed+i,2.1,fade*.92)}
  rigBlob(g,OX+8,OY,96*wob,96*wob,'rgba(255,255,255,.98)','rgba(143,216,255,.65)','rgba(100,45,255,0)',fade);
  rigBlob(g,OX+len,OY,124*wob,124*wob,'rgba(255,255,255,.98)','rgba(143,216,255,.65)','rgba(100,45,255,0)',fade);
  rigBlob(g,OX+len*.5,8,len*.56,24,'rgba(143,216,255,.45)','rgba(110,55,255,.2)','rgba(63,160,255,0)',fade)}
 // Phase 2a: Coole Siegespose – knisternde Ultraviolett-Blau-Aura um H!T
 if(m.skyBolt&&t>=m.skyBolt.poseAt){const fade=Math.max(0,1-Math.max(0,t-(m.su+m.ac+m.rc-12))/12);
  rigBlob(g,0,-105,115,155,'rgba(120,65,255,.28)','rgba(60,155,255,.14)','rgba(50,0,200,0)',fade);
  for(let i=0;i<5;i++){const sd=seed+i*7.1,x=(rn(i,sd)-.5)*115,y=-20-rn(i+4,sd)*165,an=rn(i+8,sd)*6.283,l=26+rn(i+2,sd)*40;bolt(g,x,y,x+Math.cos(an)*l,y+Math.sin(an)*l,4,9,sd,1.5,fade*.85)}}
 // Phase 2b: Himmels-Vorwarnung direkt über der Gegnerposition (Gewitter-Aufleuchten & langsam zuckende Vorblitze)
 if(sw&&!sb){const u=Math.min(1,sw.t/28),tx=(sw.x-f.x)*f.facing,gy=sw.floor-f.y,sdw=Math.floor(sw.t/4)*6.3+41;
  rigBlob(g,tx,-460,280*u+70,150,'rgba(155,95,255,.52)','rgba(70,170,255,.28)','rgba(40,0,180,0)',u*.98);
  rigBlob(g,tx,gy+2,115*u+30,26,'rgba(150,230,255,.55)','rgba(120,60,255,.26)','rgba(60,0,180,0)',u*.92);
  const pre=skyZigPath(tx,-950,tx,-950+u*640,5,78,sdw,1);drawSkyBolt(g,pre.pts,3.0,u*.82)}
 // Phase 2c: GEWALTIGER, SCHARF IM ZICKZACK (LINKS-RECHTS) HERUNTERKNALLENDER HIMMELSBLITZ!
 if(sb&&sb.t<56){const a=sb.t<14?1:Math.max(0,1-(sb.t-14)/42),drop=Math.min(1,(sb.t+1)/6),sd2=Math.floor(sb.t/3)*7.3+29;
  const tx=(sb.x-f.x)*f.facing,ty=sb.y-f.y-60,gy=sb.floor-f.y;
  // Gewitter-Himmel oben über dem Einschlagsort
  rigBlob(g,tx,-560,340,180,'rgba(180,125,255,.5)','rgba(65,175,255,.26)','rgba(50,0,190,0)',a);
  // Scharfer Haupt-Zickzackblitz (abwechselnd weit links / weit rechts beim Runterknallen!)
  const main=skyZigPath(tx+(rn(1,sd2)-.5)*70,-1200,tx,gy+6,7,118,sd2,drop);
  drawSkyBolt(g,main.pts,10.5,a);
  // Zweiter versetzter Zwillings-Zickzackblitz gegenläufig
  const twin=skyZigPath(tx+(rn(2,sd2)-.5)*110,-1200,tx+(rn(3,sd2)-.5)*28,gy+4,6,-88,sd2+17,drop);
  drawSkyBolt(g,twin.pts,4.8,a*.82);
  // Gewaltige Verästelungen an jedem scharfen Zickzack-Knick (links & rechts wegschießend)
  for(let b=0;b<main.elbows.length;b++){const[ex,ey,dir]=main.elbows[b];
   const blen=120+rn(b*5.3,sd2)*145,ang=(dir>0?0.32:Math.PI-0.32)+(rn(b*9.1,sd2)-.5)*.45;
   bolt(g,ex,ey,ex+Math.cos(ang)*blen,ey+Math.sin(ang)*blen,6,26,sd2+b*13,3.2,a*.92);
   if(b%2===0){const a2=(dir>0?Math.PI-0.4:0.4)+(rn(b*3.7,sd2)-.5)*.4;bolt(g,ex,ey,ex+Math.cos(a2)*blen*.65,ey+Math.sin(a2)*blen*.65,5,18,sd2+b*23,1.9,a*.75)}}
  // Einschlags-Explosion, Schockwellen-Kuppel & Boden-Blitznetz sobald der Blitz einschlägt
  if(drop>=.95){const exp=Math.min(1,sb.t/18);
   rigBlob(g,tx,ty,185*(1.3-.3*a),185*(1.3-.3*a),'rgba(255,255,255,1)','rgba(130,225,255,.72)','rgba(115,45,255,0)',a);
   rigBlob(g,tx,gy+4,280*(1.45-.45*a),54*(1.35-.35*a),'rgba(255,255,255,.98)','rgba(120,210,255,.62)','rgba(115,40,255,0)',a);
   // Auslaufende elektrische Schockwellen-Ringe am Boden
   for(let k=0;k<3;k++){const r=(48+exp*250+k*46),ra=a*(1-exp*.55)*(1-k*.22);
    g.globalAlpha=Math.max(0,ra);g.strokeStyle=k%2?'#c792ff':'#a4f4ff';g.lineWidth=4.5*(1-exp*.6)+1;
    g.beginPath();g.ellipse(tx,gy+4,r,r*.24,0,0,6.283);g.stroke()}
   // 6 zackige Boden-Blitzadern, die nach links und rechts über den Boden peitschen
   for(let j=0;j<6;j++){const dir=j%2?1:-1,len=(110+rn(j*4.7,sd2)*160)*(.6+.4*exp);
    bolt(g,tx,gy+4,tx+dir*len,gy+4+(rn(j*8.1,sd2)-.5)*36,6,16,sd2+j*31,2.4,a*.92)}}}
 g.restore()}
// Zeichnet einen Kämpfer. Füße stehen bei (f.x, f.y); f nach rechts blickend, gespiegelt via f.facing.
export function drawFighter(g,f,clock,alpha=1,floorY=470){
 if(f.char.sprites)return drawSpriteFighter(g,f,clock,alpha,floorY);   // Sprite-Figur (Atlas) statt Vektor-Skelett
 const C=PAL[f.char.pal],po=poseOf(f),[tl,hd,ba1,ba2,fa1,fa2,bt,bs,ft,fs,hx,mouth,hy]=po;
 g.save();g.globalAlpha=alpha;
 if(f.comboFlash>0){const fa=f.comboFlash/EFFECT.comboFlash;g.save();g.globalCompositeOperation='lighter';g.fillStyle='#ffffff';g.globalAlpha=.55*fa;g.fillRect(-70,-165,140,170);g.restore()}
 if(alpha>=.4)groundShadow(g,f.x,floorY,Math.max(0,floorY-f.y),56);   // weicher Kontaktschatten (wie bei den Sprite-Figuren)
 g.translate(f.x,f.y);g.scale(f.facing,1);
 const drop=Math.max(Math.cos(bt)*46+Math.cos(bs)*44,Math.cos(ft)*46+Math.cos(fs)*44)+10;g.translate(hx,hy?hy:-drop);
 if(f.state==='tumble')g.rotate(-f.sf*.3);
 const sh=(x,y)=>rot(x,y,tl),bsx=sh(-18,-48),fsx=sh(22,-48),neck=sh(6,-58);
 tail(g,C,clock,f.state==='walk'?-.1:0);
 arm(g,bsx[0],bsx[1],ba1,ba2,C,1);leg(g,-10,0,bt,bs,C,1);
 g.save();g.rotate(tl);torso(g,C);g.restore();
 g.save();g.rotate(tl*.5);g.fillStyle=C.sash;g.strokeStyle=C.out;g.lineWidth=3;g.fillRect(-21,-14,42,15);g.strokeRect(-21,-14,42,15);g.beginPath();g.arc(10,-6,7,0,7);g.fill();g.stroke();
 const sw=Math.sin(clock*4)*3-hx*.15;for(const[o,l]of[[0,38],[10,30]]){g.beginPath();g.moveTo(8+o,-2);g.lineTo(2+o+sw,l);g.lineTo(12+o+sw,l-6);g.lineTo(16+o,-2);g.closePath();g.fill();g.stroke()}g.restore();
 leg(g,12,0,ft,fs,C,0);
 g.save();g.translate(neck[0],neck[1]);g.rotate(hd+tl*.4);head(g,C,mouth,f.anim==='hit'||f.state==='ko'||f.state==='knockdown');g.restore();
 const fist=arm(g,fsx[0],fsx[1],fa1,fa2,C,0);
 attackFx(g,f,fist,C.glow);
 g.restore()}
export function drawTrail(g,f,clock){for(const t of f.trail){g.save();g.filter='none';drawFighter(g,t,clock,Math.max(0,.28-t.age*.02),470);g.restore()}}
