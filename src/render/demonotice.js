// Leuchtender Demo-Hinweis (Slotmaschine): keine echten Verlosungen bis zum offiziellen Release.
// Ein- und ausgeschaltet wird er zentral über DEMO_MODE in src/core/loot.js (zum Release auf false stellen).
import{DEMO_MODE}from'../core/loot.js';
export const DEMO_TEXT='DEMO  ·  KEINE ECHTEN VERLOSUNGEN BIS ZUM OFFIZIELLEN RELEASE';
// Pulsierende Leuchtplakette, mittig bei (cx, cy); w = Breite. Gibt true zurück, wenn gezeichnet wurde.
export function drawDemoNotice(g,hud,cx,cy,w=440,now=(typeof performance!=='undefined'?performance.now():0)){
 if(!DEMO_MODE)return false;
 const p=.5+.5*Math.sin(now/420),h=24,x=cx-w/2,y=cy-h/2,r=8;
 g.save();g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();
 g.shadowColor='#ffb347';g.shadowBlur=10+16*p;g.fillStyle=`rgba(255,170,40,${.12+.1*p})`;g.fill();
 g.strokeStyle=`rgba(255,196,90,${.55+.4*p})`;g.lineWidth=1.5;g.stroke();g.restore();
 hud.txt(g,DEMO_TEXT,cx,cy+4,11,'#ffe0a0','center','#ffb347');
 return true}
