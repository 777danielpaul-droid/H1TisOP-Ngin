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
 if(f.state==='attack'&&m&&m.fx==='tails')tailsFx(g,f,m,glow);else if(f.state==='attack'&&m&&m.fx==='breath')breathFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='spitfire')spitFireFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='orbcharge')orbChargeFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='fistfire')fistFireFx(g,f,m,fist);else if(f.state==='attack'&&m&&m.fx==='shockfire')shockFireFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='bolt')boltFx(g,f,m);else if(f.state==='attack'&&m&&m.fx==='swarm')swarmFx(g,f,m);else if(f.state==='attack'&&m&&m.super&&!m.fx)superFx(g,f,m,glow)}
// Gemeinsamer Hyper-Fallback für Figuren ohne eigenen FX-Zweig (z. B. Leon/Ursus):
// Die vorhandene Sprite-Pose bleibt sichtbar, bekommt aber dieselbe visuelle Wucht wie die übrigen Hypers.
function superFx(g,f,m,glow){const t=f.mf,su=m.su,end=su+m.ac;if(t<su-14||t>end+14)return;
 const grow=Math.min(1,Math.max(0,(t-su+14)/14)),fade=t>end?Math.max(0,1-(t-end)/14):1,pulse=.82+.18*Math.sin(t*.72),reach=Math.max(180,(m.box&&m.box[2]||300)*.58);
 g.save();g.globalCompositeOperation='lighter';
 if(t<su+8){const a=fade*(t<su?Math.min(1,grow):1)*.42,rx=54+24*pulse,ry=86+30*pulse;
  const ag=g.createRadialGradient(0,-86,8,0,-86,ry*1.35);ag.addColorStop(0,'#fff');ag.addColorStop(.28,glow);ag.addColorStop(1,'#0000');g.globalAlpha=a;g.fillStyle=ag;g.beginPath();g.ellipse(0,-86,rx,ry,0,0,7);g.fill()}
 if(t>=su-2){const a=fade*Math.min(1,(t-su+2)/8),cx=34,cy=-88;
  for(const[o,w,al]of[[0,5,.32],[10,2.4,.7],[20,1,.95]]){g.globalAlpha=a*al;g.strokeStyle=glow;g.lineWidth=w;g.beginPath();g.arc(cx,cy,34+o+pulse*4,-.72,.72);g.stroke()}
  const beam=g.createLinearGradient(cx,0,cx+reach,0);beam.addColorStop(0,'#ffffff');beam.addColorStop(.12,glow);beam.addColorStop(1,'#0000');g.globalAlpha=a*.38;g.fillStyle=beam;g.beginPath();g.moveTo(cx,cy-18);g.lineTo(cx+reach,cy-6);g.lineTo(cx+reach,cy+6);g.lineTo(cx,cy+18);g.closePath();g.fill();
  g.globalAlpha=a*.6;g.strokeStyle='#fff';g.lineWidth=1.2;g.beginPath();g.arc(0,0,26+((t-su)*3%28),0,Math.PI);g.stroke()}
 g.restore()}
// Rabenschwarm (Korvus-Hyper): ein Schwarm dunkler Raben mit violettem Schweif stürmt über die Trefferbox nach vorn. Weltmaß wie tailsFx (Ursprung = Körpermitte, nach vorn = +x).
function swarmFx(g,f,m){const t=f.mf,t0=m.su-6,t1=m.su+m.ac;if(t<t0||t>t1+14)return;
 const grow=Math.min(1,(t-t0)/10),fade=t>t1?Math.max(0,1-(t-t1)/14):1,L=(m.box?m.box[2]+m.box[0]:460)*.95,N=11,oy=-92,VIO='#b57cff',HOT='#ecd9ff',pts=[];
 const H=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 for(let i=0;i<N;i++){
  const sp=.65+H(i*3.1)*.6,ph=((t-t0)*sp/46+H(i*7.7))%1,u=Math.min(1,grow*ph*1.15),
   x=40+u*L,spread=(.12+H(i*1.9)*.88)*(.25+.75*u),y=oy+(H(i*5.3)-.5)*2*210*spread*.55+Math.sin(t*.25+i)*9,
   s=(26+H(i*2.2)*20)*(.75+.5*u),fl=.5+.5*Math.sin(t*.75+i*2.1),wing=-.15+fl*1.05,
   blink=Math.sin(t*1.7+i*4.3)>-.35?1:.25+.2*Math.sin(t*3+i),   // Neon-Flackern: kurz fast aus, dann wieder an
   a=Math.min(1,u*5)*(1-Math.max(0,u-.85)/.15)*fade*blink,up=.3+wing*1.5;
  pts.push([x,y,s,Math.min(1,u*5)*(1-Math.max(0,u-.85)/.15)*fade]);g.save();g.translate(x,y);
  const P=new Path2D(),Q=new Path2D(),B=new Path2D(),wph=t*.62+i*2.1;   // Raben-Silhouette nur als Linien: schlanker Körper + Flügel aus Knochen und einzelnen Schwungfedern; P = nahe Seite, Q = ferner Flügel (zarter)
  const wingP=(Pt,off,sq)=>{const u1=(Math.sin(wph+off)*.85+.12)*sq,u2=(Math.sin(wph+off-.85)*1.05+.1)*sq,sx=s*.04,sy=-s*.02,a1=Math.PI+u1,bx=Math.cos(a1)*s*.58,by=Math.sin(a1)*s*.58,wx=sx+bx,wy=sy+by;
   Pt.moveTo(sx,sy);Pt.quadraticCurveTo(sx+bx*.5-Math.sin(a1)*s*.07,sy+by*.5+Math.cos(a1)*s*.07,wx,wy);   // Flügelknochen (leicht gebogen)
   for(let k=-2;k<=2;k++){const a2=Math.PI+u2+k*.15,L=s*(.5-Math.abs(k)*.11),c=Math.cos(a2),d=Math.sin(a2),tx=wx+c*L,ty=wy+d*L;   // 5 Handschwingen, nach hinten gefächert
    Pt.moveTo(wx,wy);Pt.quadraticCurveTo(wx+c*L*.55-d*L*.1*(u2>0?1:-1),wy+d*L*.55+c*L*.1*(u2>0?1:-1),tx,ty)}
   for(let k=0;k<2;k++){const f=.32+k*.3,px=sx+bx*f,py=sy+by*f,a3=Math.PI+u1*.8+u2*.2-.12-k*.05,L=s*(.27-k*.04);Pt.moveTo(px,py);Pt.lineTo(px+Math.cos(a3)*L,py+Math.sin(a3)*L)}};   // 3 Armschwingen
  wingP(P,0,1);wingP(Q,.5,.85);
  B.moveTo(-s*.42,s*.01);B.quadraticCurveTo(-s*.05,-s*.17,s*.3,-s*.1);B.arc(s*.37,-s*.07,s*.1,-2.7,.5);B.lineTo(s*.7,-s*.03);B.lineTo(s*.45,s*.01);B.quadraticCurveTo(s*.1,s*.16,-s*.42,s*.01);   // schlanker Körper, Kopf, Schnabel
  P.moveTo(-s*.4,-s*.02);P.lineTo(-s*1.0,-s*.16);P.moveTo(-s*.4,s*.01);P.lineTo(-s*1.08,-s*.01);P.moveTo(-s*.4,s*.04);P.lineTo(-s*1.0,s*.15);   // Schwanzfedern
  for(const[PP,m]of[[P,1],[Q,.5]]){g.globalAlpha=a*.26*m;g.strokeStyle=VIO;g.lineWidth=7;g.stroke(PP);       // weiter Glow
   g.globalAlpha=a*.7*m;g.strokeStyle=VIO;g.lineWidth=2.5;g.stroke(PP);      // Neon-Körper (dünner = filigraner)
   g.globalAlpha=a*m;g.strokeStyle=HOT;g.lineWidth=1.05;g.stroke(PP)}
  g.globalAlpha=a*.3;g.strokeStyle=VIO;g.lineWidth=8;g.stroke(B);g.globalAlpha=a*.9;g.lineWidth=3.2;g.stroke(B);g.globalAlpha=a;g.strokeStyle=HOT;g.lineWidth=1.2;g.stroke(B);   // Körper kräftiger, damit der Vogel lesbar bleibt
           // heißer Laserkern
  g.globalAlpha=a*.8;g.strokeStyle=VIO;g.lineWidth=1.6;g.beginPath();g.moveTo(-s*1.0,0);g.lineTo(-s*4.2,0);g.stroke();   // Laser-Schweif (eine Linie)
  g.fillStyle='#fff';g.beginPath();g.arc(s*.42,-s*.08,s*.05,0,7);g.fill();   // Auge
  g.restore()}
 pts.sort((p,q)=>p[0]-q[0]);   // Nebel ZWISCHEN den Raben (nicht um jeden einzelnen): weiche Wolken in den Lücken + lockere Bank entlang des Schwarms
 const puff=(x,y,r,al)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(200,150,255,.55)');gr.addColorStop(.5,'rgba(170,110,255,.22)');gr.addColorStop(1,'rgba(170,110,255,0)');g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 for(let j=0;j<pts.length-1;j++){const A=pts[j],Bp=pts[j+1],al=Math.min(A[3],Bp[3]);if(al<.05)continue;puff((A[0]+Bp[0])/2+Math.sin(t*.07+j*3)*16,(A[1]+Bp[1])/2+Math.cos(t*.06+j*2)*12,60+H(j*4.1)*55,al*.6*(.75+.25*Math.sin(t*.1+j)))}
 for(let q=0;q<6;q++){const u=q/5;puff(40+u*L*grow+Math.sin(t*.05+q)*20,oy+Math.sin(q*2.3+t*.04)*50,95+H(q*2.7)*35,fade*.22*Math.min(1,grow*1.5))}
 g.restore()}
// Neunschwanz-Inferno (Kitsune-Hyper): neun Geisterfeuer-Schwänze fächern sich nach vorn auf, wippen, enden in Flammenkugeln. Weltmaß (passt zur Trefferbox m.box), Ursprung = Körpermitte.
function tailsFx(g,f,m,glow){const t=f.mf,t0=m.su-8,t1=m.su+m.ac;if(t<t0||t>t1+10)return;
 const grow=Math.min(1,(t-t0)/12),fade=t>t1?Math.max(0,1-(t-t1)/10):1,L=(m.box?m.box[2]+m.box[0]:460)*.92*grow,N=9;
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=fade;
 const ox=-6,oy=-72,pulse=.8+.2*Math.sin(t*.9);
 const gr=g.createRadialGradient(ox,oy,4,ox,oy,70*grow);gr.addColorStop(0,'#fff');gr.addColorStop(.4,glow);gr.addColorStop(1,'#0000');g.fillStyle=gr;g.beginPath();g.arc(ox,oy,70*grow,0,7);g.fill();   // Kern-Leuchten
 for(let i=0;i<N;i++){
  const u=i/(N-1),ang=-.95+u*1.55+Math.sin(t*.22+i*1.7)*.09,len=L*(.7+.3*Math.sin(i*2.3+1)*.5+.3*(1-Math.abs(u-.45)*1.2)),
   cx=ox+Math.cos(ang)*len,cy=oy+Math.sin(ang)*len*.8+30*Math.sin(u*3)-6,
   bend=(Math.sin(t*.4+i*1.1))*42,mx=ox+Math.cos(ang)*len*.5-Math.sin(ang)*bend,my=oy+Math.sin(ang)*len*.4+Math.cos(ang)*bend,w=15*pulse;
  const nx=-Math.sin(ang),ny=Math.cos(ang);
  g.beginPath();g.moveTo(ox-nx*w,oy-ny*w);g.quadraticCurveTo(mx-nx*w*1.3,my-ny*w*1.3,cx,cy);g.quadraticCurveTo(mx+nx*w*1.3,my+ny*w*1.3,ox+nx*w,oy+ny*w);g.closePath();
  const lg=g.createLinearGradient(ox,oy,cx,cy);lg.addColorStop(0,'#fff');lg.addColorStop(.3,glow);lg.addColorStop(1,'#0000');g.fillStyle=lg;g.fill();   // Schweif
  g.strokeStyle='#ffffffcc';g.lineWidth=2;g.beginPath();g.moveTo(ox,oy);g.quadraticCurveTo(mx,my,cx,cy);g.stroke();                                        // heller Kern
  const R=16+6*Math.sin(t*.7+i);const fg=g.createRadialGradient(cx,cy,1,cx,cy,R*1.8);fg.addColorStop(0,'#fff');fg.addColorStop(.4,glow);fg.addColorStop(1,'#0000');g.fillStyle=fg;g.beginPath();g.arc(cx,cy,R*1.8,0,7);g.fill()}   // Flammenkugel an der Spitze
 g.restore()}
// Drachen-Feuersturm (ST3-G0-Hyper): Feuerstrom aus dem Maul, kegelförmig nach vorn leicht abwärts. Glutballen wandern nach außen, werden größer und verlöschen; Weltmaß (Länge = m.box[2]).
function breathFx(g,f,m){const t=f.mf,t0=m.su-6,t1=m.su+m.ac;if(t<t0||t>t1+12)return;
 // Feuerstrom: Ursprung m.fxAt=[x,y] (Maul bzw. Hände), Länge m.fxLen, Größe m.fxSize, Deckkraft m.fxAlpha, Neigung m.fxSlope, Farben m.fxPal=[Kern,Mitte,außen,Rand]; ohne Angaben = Feuerstrom aus dem Maul (ST3-G0, Anubis)
 const grow=Math.min(1,(t-t0)/10),fade=t>t1?Math.max(0,1-(t-t1)/12):1,L=(m.box?m.box[2]:520)*grow*(m.fxLen||1),MX=m.fxAt?m.fxAt[0]:59,MY=m.fxAt?m.fxAt[1]:-158,N=30,slope=m.fxSlope==null?.14:m.fxSlope;
 const PAL=m.fxPal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'],SZ=m.fxSize||1,AL=m.fxAlpha||1,EDGE=PAL[2].slice(0,7)+'00';
 g.save();g.globalCompositeOperation='lighter';
 for(let j=N-1;j>=0;j--){const p=(j/N+t*.042)%1,x=MX+p*L,y=MY+p*L*slope+Math.sin(t*.45+j*2.1)*p*16*SZ,r=(9+p*(70+14*Math.sin(t*.6+j)))*SZ,a=fade*Math.pow(1-p,.55)*(p<.04?p/.04:1)*AL;
  if(a<=.02)continue;g.globalAlpha=Math.min(1,a);
  const gr=g.createRadialGradient(x,y,r*.1,x,y,r);gr.addColorStop(0,PAL[0]);gr.addColorStop(.35,PAL[1]);gr.addColorStop(.7,PAL[2]);gr.addColorStop(1,PAL[3]);
  g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 g.globalAlpha=fade*AL;const mg=g.createRadialGradient(MX,MY,2,MX,MY,38*SZ);mg.addColorStop(0,'#fff');mg.addColorStop(.4,PAL[1]);mg.addColorStop(1,EDGE);g.fillStyle=mg;g.beginPath();g.arc(MX,MY,38*SZ,0,7);g.fill();   // Leuchten am Maul
 for(let i=0;i<10;i++){const p=((i*.137+t*.03)%1),x=MX+p*L*(.5+.5*((i*7)%3)/2),y=MY+p*L*slope*1.1-(10+(i*13)%40)*p-Math.sin(t*.3+i)*8;g.globalAlpha=fade*(1-p)*AL;g.fillStyle=m.fxPal?PAL[1]:'#ffd27a';g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}   // Funken
 g.restore()}
// Feuer-Spucken (Alien/A1LIEN-Hyper): rotes Feuer tritt genau aus dem Maul (f._mouth, je Pose aus meta.mouth), dazu roter, flammenartiger Nebel um den Körper. Aufladen -> Speien (aktive Phase) -> Ausklingen.
function spitFireFx(g,f,m){const t=f.mf,t0=m.su-12,end=m.su+m.ac;if(t<t0||t>end+24)return;
 const mo=f._mouth||m.fxAt||[78,-132],mx=mo[0],my=mo[1],PAL=m.fxPal||['#ffd9a0','#ff4a2a','#c0122acc','#40000000'],slope=m.fxSlope||.05;
 const ramp=Math.min(1,Math.max(0,(t-t0)/(m.su+8-t0))),fade=t>end?Math.max(0,1-(t-end)/20):1,I=ramp*fade;   // Intensität: lädt auf, hält, klingt aus
 const spit=t>=m.su-2&&t<=end+6?Math.min(1,(t-m.su+2)/8)*(t>end?Math.max(0,1-(t-end)/6):1):0;   // Feuer nur in der aktiven Phase
 const hh=n=>{const q=Math.sin(n*12.9898+7.233)*43758.5453;return q-Math.floor(q)};
 const tongue=(x,y,h,w,al,sw)=>{const gr=g.createLinearGradient(0,y,0,y-h);gr.addColorStop(0,'rgba(255,80,50,.95)');gr.addColorStop(.45,'rgba(220,30,40,.5)');gr.addColorStop(1,'rgba(120,10,30,0)');g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w*.7,y-h*.55,x+sw,y-h);g.quadraticCurveTo(x+w*.7,y-h*.5,x+w,y);g.closePath();g.shadowColor='rgba(255,70,40,.9)';g.shadowBlur=14;g.fill();g.shadowBlur=0};   // weiche Kanten
 const blob=(x,y,r,al,sx)=>{const gr=g.createRadialGradient(0,0,0,0,0,r);gr.addColorStop(0,PAL[0]);gr.addColorStop(.3,PAL[1]);gr.addColorStop(.7,PAL[2]);gr.addColorStop(1,PAL[3]);g.save();g.translate(x,y);g.scale(sx||1,1);g.globalAlpha=al;g.fillStyle=gr;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.restore()};
 g.save();   // normales Mischen (nicht 'lighter'), damit das Feuer ROT bleibt statt zu überstrahlen
 // 1) roter, flammenartiger Nebel um den Körper: aufsteigende Flammenzungen + weiche Nebelwolken + Bodennebel
 for(let j=0;j<24;j++){const u=(j*.0417+t*.02+hh(j)*.6)%1,bx=-85+hh(j+3)*170,by=-8-hh(j+9)*150-u*40,h=(30+hh(j+5)*36)*(1-u*.35),w=11+hh(j+1)*12,sw=Math.sin(t*.13+j*1.7)*11;
  tongue(bx+Math.sin(t*.07+j)*8,by,h,w,I*.6*Math.pow(1-u,.8)*Math.min(1,u*7),sw)}
 for(let j=0;j<10;j++){const bx=-70+hh(j+20)*150,by=-20-hh(j+30)*190;blob(bx+Math.sin(t*.05+j*2)*10,by+Math.cos(t*.04+j)*8,38+hh(j+40)*38,I*.16*(.75+.25*Math.sin(t*.1+j)))}
 for(let j=0;j<4;j++)blob(-70+j*55+Math.sin(t*.06+j)*10,-10,70,I*.22,1.5);
 // 2) Maul: Aufladen-Leuchten + Feuerstrahl
 g.globalCompositeOperation='lighter';blob(mx,my,(10+spit*20)*(.85+.15*Math.sin(t*.9)),Math.min(1,I*.8));g.globalCompositeOperation='source-over';   // heißer Kern am Maul
 if(spit>0){const Lm=(m.box?m.box[2]:330)*.85*spit,ex=mx+Lm,ey=my+Lm*slope;
  const cg=g.createLinearGradient(mx,0,ex,0);cg.addColorStop(0,PAL[0]);cg.addColorStop(.25,PAL[1]);cg.addColorStop(1,'rgba(192,18,42,0)');
  g.globalAlpha=.4*spit;g.fillStyle=cg;g.beginPath();g.moveTo(mx,my-6);g.lineTo(ex,ey-56);g.lineTo(ex,ey+56);g.lineTo(mx,my+6);g.closePath();g.fill();   // Strahlkern (Kegel)
  for(let j=0;j<18;j++){const p=(j/18+t*.085)%1,x=mx+p*Lm,y=my+p*Lm*slope+Math.sin(t*.3+j*2.1)*p*20;blob(x,y,10+p*42,spit*Math.pow(1-p,.8)*Math.min(1,p*8),1.8)}   // Feuerballen, wachsen nach vorn
  g.globalCompositeOperation='lighter';for(let j=0;j<10;j++){const p=(j/10+t*.1)%1,x=mx+p*Lm*.8,y=my+p*Lm*slope+Math.sin(t*.35+j*2)*p*10;blob(x,y,5+p*18,spit*(1-p)*.55,2.2)}g.globalCompositeOperation='source-over';   // heißer Kern im Strahl (nur nahe am Maul hell)
  for(let j=0;j<14;j++){const p=(j/14+t*.12+hh(j+70)*.2)%1,x=mx+p*Lm*.9,y=my+p*Lm*slope+(hh(j+80)-.5)*(20+p*60);g.save();g.translate(x,y);g.rotate(Math.PI/2);tongue(0,0,30+hh(j+90)*50,4+p*8,spit*Math.sin(p*Math.PI)*.6,Math.sin(t*.4+j)*8);g.restore()}   // züngelnde Flammenzungen nach vorn
  for(let j=0;j<12;j++){const p=(j/12+t*.05+hh(j)*.3)%1,x=mx+p*Lm*1.05,y=my+p*Lm*slope-(hh(j+60)-.3)*70*p;g.globalAlpha=spit*(1-p);g.fillStyle=j%2?PAL[0]:PAL[1];g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}}   // Funken
 g.restore()}
// Energiekugel (Anubis-Hyper): vor dem Abschuss sammelt sich vor den Händen eine wachsende Kugel; beim Abschuss übernimmt das Projektil (look 'orb').
function orbChargeFx(g,f,m){const t=f.mf,d=m.proj;if(!d||t>d.frame+3)return;
 const PAL=d.pal||['#ffffff','#9ff3ff','#3a8cff','#10208a00'],k=Math.min(1,t/d.frame),fade=t>d.frame?Math.max(0,1-(t-d.frame)/3):1,R=(8+k*d.h*.32)*(1+.06*Math.sin(t*1.3)),x=d.ox||64,y=d.y;
 g.save();g.globalCompositeOperation='lighter';g.translate(x,y);
 const gr=g.createRadialGradient(0,0,R*.05,0,0,R*1.6);gr.addColorStop(0,PAL[0]);gr.addColorStop(.14,PAL[0]);gr.addColorStop(.45,PAL[1]);gr.addColorStop(.8,PAL[2]);gr.addColorStop(1,PAL[3]);
 g.globalAlpha=fade*(.25+.5*k);g.fillStyle=gr;g.beginPath();g.arc(0,0,R*1.6,0,7);g.fill();
 g.strokeStyle=PAL[0];g.shadowColor=PAL[1];g.shadowBlur=10;g.lineWidth=2.4;
 for(let j=0;j<2;j++){g.save();g.rotate(t*.2*(j?-1:1)+j*2);g.globalAlpha=fade*k;g.beginPath();g.arc(0,0,R*(.9+.25*j),0,2.2);g.stroke();g.restore()}
 g.restore()}
// Flammenfaust (Ursus-Special): nur ein bisschen Feuer an den Pranken, das beim Ausholen aufflammt und im Treffer als Ring/Funken platzt. `fist` = Position der Schlaghand (Figur-Koordinaten, vorn = +x).
function fistFireFx(g,f,m,fist){const t=f.mf,end=m.su+m.ac,Z=m.fxSize||1;if(t>end+14)return;
 const PAL=m.fxPal||['#fff0c8','#ff9a30','#d2401acc','#7a1a0a00'],k=t<m.su?Math.min(1,.25+t/(m.su*.8)):1,fade=t>end?Math.max(0,1-(t-end)/14):1,A=k*fade;
 const flame=(x,y,s)=>{g.globalAlpha=A*.8;const gl=g.createRadialGradient(x,y,1,x,y,26*s);gl.addColorStop(0,PAL[0]);gl.addColorStop(.4,PAL[1]);gl.addColorStop(1,PAL[3]);g.fillStyle=gl;g.beginPath();g.arc(x,y,26*s,0,7);g.fill();   // Glut
  for(let i=0;i<6;i++){const a=Math.PI+(i-2.5)*.42+Math.sin(t*.8+i*1.9)*.25,L=(28+(i%3)*12)*s*(.65+.35*Math.sin(t*.9+i*2.1)),w=6*s;
   let dx=Math.cos(a),dy=Math.sin(a)-.45;const d=Math.hypot(dx,dy);dx/=d;dy/=d;const px=-dy,py=dx,tx=x+dx*L,ty=y+dy*L;   // Flammenzunge: weht nach hinten und steigt auf
   const lg=g.createLinearGradient(x,y,tx,ty);lg.addColorStop(0,PAL[0]);lg.addColorStop(.45,PAL[1]);lg.addColorStop(1,PAL[3]);
   g.globalAlpha=A*.9;g.fillStyle=lg;g.beginPath();g.moveTo(x+px*w,y+py*w);g.quadraticCurveTo(x+dx*L*.45+px*w*1.3,y+dy*L*.45+py*w*1.3,tx,ty);g.quadraticCurveTo(x+dx*L*.45-px*w*1.3,y+dy*L*.45-py*w*1.3,x-px*w,y-py*w);g.closePath();g.fill()}};
 g.save();g.globalCompositeOperation='lighter';
 if(m.super){const ag=g.createRadialGradient(0,-86,8,0,-86,120);ag.addColorStop(0,PAL[1]);ag.addColorStop(1,PAL[3]);g.globalAlpha=A*.35*(.8+.2*Math.sin(t*.7));g.fillStyle=ag;g.beginPath();g.ellipse(0,-86,70,100,0,0,7);g.fill()}   // Hyper: Feuer-Aura um den Körper
 flame(fist[0],fist[1],1.3*Z*k);flame(10,fist[1]+16,.7*Z*k);   // Schlaghand + Deckungshand
 if(t>=m.su&&t<end+8){const p=(t-m.su)/(m.ac+8),R=(22+p*78)*Z;   // Einschlag: Feuerring + Funken am Fäustling
  g.globalAlpha=(1-p)*fade;g.strokeStyle=PAL[0];g.lineWidth=6*(1-p)+1;g.shadowColor=PAL[1];g.shadowBlur=14;g.beginPath();g.arc(fist[0],fist[1],R,0,7);g.stroke();g.shadowBlur=0;
  for(let i=0;i<9;i++){const ang=i/9*Math.PI*2+i*.7,dd=p*(46+(i%3)*22);g.globalAlpha=(1-p)*fade;g.fillStyle=i%2?PAL[0]:PAL[1];g.beginPath();g.arc(fist[0]+Math.cos(ang)*dd,fist[1]+Math.sin(ang)*dd-p*14,2.4,0,7);g.fill()}}
 g.restore()}
// Solar-Inferno (Leon-Hyper): statt Flammenstrom eine Folge kleiner Feuer-Druckwellen. Sicheln aus Feuer lösen sich aus den Pranken, laufen nach vorn, werden dabei größer/dünner und verlöschen. Weltmaß (Länge = m.box[2]*m.fxLen).
function shockFireFx(g,f,m){const t=f.mf,t0=m.su-6,t1=m.su+m.ac;if(t<t0||t>t1+12)return;
 const grow=Math.min(1,(t-t0)/10),fade=t>t1?Math.max(0,1-(t-t1)/12):1,L=(m.box?m.box[2]:520)*(m.fxLen||1),MX=m.fxAt?m.fxAt[0]:80,MY=m.fxAt?m.fxAt[1]:-118,SZ=m.fxSize||1,AL=m.fxAlpha||1,N=1,A=1.05,slope=m.fxSlope||0;
 const PAL=m.fxPal||['#fffbd0','#ffc531','#ff5a14cc','#c0180000'];
 g.save();g.globalCompositeOperation='lighter';
 for(let j=N-1;j>=0;j--){const p=(j/N+t*.045)%1,R=(20+p*80)*SZ,lead=MX+p*L*grow,x=lead-R,y=MY+p*L*slope+Math.sin(t*.4+j*2.3)*p*6,a=fade*AL*Math.pow(1-p,.7)*(p<.05?p/.05:1);
  if(a<=.02)continue;
  for(let k=2;k>=0;k--){g.save();g.translate(x-k*R*.45,y);g.scale(1-k*.12,1-k*.12);g.globalAlpha=Math.min(1,a)*[1,.4,.18][k];   // Sichel + zwei Nachbilder
   const gr=g.createRadialGradient(0,0,R*.3,0,0,R);gr.addColorStop(0,PAL[3]);gr.addColorStop(.5,PAL[2]);gr.addColorStop(.82,PAL[1]);gr.addColorStop(1,PAL[0]);
   g.fillStyle=gr;g.beginPath();g.arc(0,0,R,-A,A);g.quadraticCurveTo(R*.3,0,R*Math.cos(A),-R*Math.sin(A));g.closePath();g.fill();
   if(!k){g.strokeStyle=PAL[0];g.lineWidth=2.4*(1-p*.6);g.shadowColor=PAL[1];g.shadowBlur=12;g.beginPath();g.arc(0,0,R,-A,A);g.stroke()}
   g.restore()}}
 g.globalAlpha=fade*AL*(.75+.25*Math.sin(t*.9));const mg=g.createRadialGradient(MX,MY,2,MX,MY,40*SZ);mg.addColorStop(0,'#fff');mg.addColorStop(.4,PAL[1]);mg.addColorStop(1,PAL[2].slice(0,7)+'00');g.fillStyle=mg;g.beginPath();g.arc(MX,MY,40*SZ,0,7);g.fill();   // Leuchten an den Pranken
 for(let i=0;i<10;i++){const p=((i*.137+t*.03)%1),x=MX+p*L*grow*(.5+.5*((i*7)%3)/2),y=MY-(10+(i*13)%46)*p-Math.sin(t*.3+i)*8;g.globalAlpha=fade*(1-p)*AL;g.fillStyle=i%2?PAL[0]:PAL[1];g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}   // Funken
 g.restore()}
// Blitz-Kamehameha (H!T-Hyper): 1) Blitz schlägt von oben in den Kopf ein, 2) Körper knistert / lädt sich auf, 3) Blitzkugel zwischen den Händen, 4) breiter Blitzstrahl nach vorn.
// Weltmaß; Zeitpunkte relativ zu m.su (Startup) und m.ac (aktiv). Zackenlinien sind pro Frame neu gewürfelt (deterministisch) = Flackern.
const rn=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
function zig(g,x0,y0,x1,y1,n,amp,seed){g.beginPath();g.moveTo(x0,y0);const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;for(let i=1;i<n;i++){const u=i/n,o=(rn(i,seed)-.5)*2*amp;g.lineTo(x0+dx*u+nx*o,y0+dy*u+ny*o)}g.lineTo(x1,y1)}
function bolt(g,x0,y0,x1,y1,n,amp,seed,w,a){   // dreifach gezeichneter Blitz: weiter Schein, Mantel, weißer Kern
 for(const[lw,col,al]of[[w*3.2,'#3fa0ff',.28],[w*1.6,'#8fd8ff',.6],[w*.55,'#ffffff',1]]){g.globalAlpha=a*al;g.strokeStyle=col;g.lineWidth=lw;zig(g,x0,y0,x1,y1,n,amp,seed);g.stroke()}}
function boltFx(g,f,m){const t=f.mf,su=m.su,end=su+m.ac,seed=Math.floor(t/2)*3.7;if(t<3||t>end+10)return;
 const HX=-26,HY=-170,OX=74,OY=-105,L=(m.box?m.box[2]:620)*.96;
 g.save();g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
 if(t>=3&&t<=26){const a=t<8?(t-3)/5:Math.max(0,1-(t-8)/18);   // 1) Einschlag von oben
  bolt(g,HX+rn(1,seed)*30-15,-1100,HX,HY,22,34,seed,5,a);
  for(let b=0;b<2;b++){const y=-900+b*260+rn(b,seed)*120;bolt(g,HX+(rn(b,2)-.5)*20,y,HX+(b?1:-1)*(80+rn(b,seed)*60),y+130,5,14,seed+b,2.2,a*.8)}   // Verästelungen
  g.globalAlpha=a*.8;const hg=g.createRadialGradient(HX,HY,2,HX,HY,90);hg.addColorStop(0,'#fff');hg.addColorStop(.35,'#8fd8ff');hg.addColorStop(1,'#3fa0ff00');g.fillStyle=hg;g.beginPath();g.arc(HX,HY,90,0,7);g.fill()}
 if(t>=7&&t<=end+8){const fade=t>end?Math.max(0,1-(t-end)/8):Math.min(1,(t-7)/8);   // 2) Aufladen: Aura + Körperblitze
  g.globalAlpha=fade*(.28+.08*Math.sin(t*.9));const ag=g.createRadialGradient(0,-95,10,0,-95,150);ag.addColorStop(0,'#bfe6ff');ag.addColorStop(.5,'#3fa0ff');ag.addColorStop(1,'#1060ff00');g.fillStyle=ag;g.beginPath();g.ellipse(0,-95,120,150,0,0,7);g.fill();
  for(let i=0;i<7;i++){const sd=seed+i*5.3,x=(rn(i,sd)-.5)*130,y=-20-rn(i+9,sd)*160,an=rn(i+3,sd)*6.28,l=22+rn(i+5,sd)*36;bolt(g,x,y,x+Math.cos(an)*l,y+Math.sin(an)*l,4,7,sd,1.6,fade*.9)}}
 if(t>=su*.4&&t<su){const u=(t-su*.4)/(su*.6),R=6+u*20+Math.sin(t*1.3)*2.5;   // 3) Blitzkugel zwischen den Händen
  g.globalAlpha=1;const sg=g.createRadialGradient(18,-96,1,18,-96,R*2);sg.addColorStop(0,'#fff');sg.addColorStop(.35,'#9fe0ff');sg.addColorStop(1,'#3fa0ff00');g.fillStyle=sg;g.beginPath();g.arc(18,-96,R*2,0,7);g.fill();
  for(let i=0;i<6;i++){const an=rn(i,seed)*6.28;bolt(g,18,-96,18+Math.cos(an)*R*2.2,-96+Math.sin(an)*R*2.2,4,6,seed+i,1.5,.9)}}
 if(t>=su&&t<=end+10){const grow=Math.min(1,(t-su+1)/6),fade=t>end?Math.max(0,1-(t-end)/10):1,len=L*grow,wob=1+.1*Math.sin(t*1.7);   // 4) Blitzstrahl
  const jag=(w,a)=>{g.globalAlpha=fade*a;g.lineWidth=w;zig(g,OX,OY,OX+len,OY+Math.sin(t*.5)*5,16,10,seed);g.stroke()};
  g.strokeStyle='#2f7fff';jag(104*wob,.2);g.strokeStyle='#6fd0ff';jag(66*wob,.38);g.strokeStyle='#cfeeff';jag(34*wob,.8);g.strokeStyle='#fff';jag(14*wob,1);
  for(let i=0;i<7;i++){const u=(i+rn(i,seed))/7,bx=OX+len*u,by=OY,an=(rn(i+4,seed)<.5?-1:1)*(.35+rn(i+8,seed)*.5);bolt(g,bx,by,bx+Math.cos(an)*70,by+Math.sin(an)*70*(rn(i,3)<.5?1:-1)+(rn(i,5)-.5)*40,4,9,seed+i,2,fade*.9)}   // Seitenblitze
  g.globalAlpha=fade;for(const[cx,R]of[[OX+8,64],[OX+len,84]]){const bg=g.createRadialGradient(cx,OY,2,cx,OY,R);bg.addColorStop(0,'#fff');bg.addColorStop(.4,'#8fd8ff');bg.addColorStop(1,'#3fa0ff00');g.fillStyle=bg;g.beginPath();g.arc(cx,OY,R,0,7);g.fill()}   // Leuchten an Hand und Spitze
  g.globalAlpha=fade*.35;g.fillStyle='#8fd8ff';g.beginPath();g.ellipse(OX+len*.5,8,len*.5,9,0,0,7);g.fill()}   // Bodenschein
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
