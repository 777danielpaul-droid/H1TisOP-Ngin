// HUD an/aus für alle Modi (Arcade, Story, 2 Spieler, Melee, KI-Kampf, Online). Gespeichert unter tf_hud.
// Aus: keine Leisten, Namen, Timer, Combos, Hinweise, Banner und Kapitel-/Gegner-Anzeigen – nur die großen Schriften (ROUND, 3-2-1, FIGHT!, K.O.) bleiben.
let hudOn=true;try{hudOn=localStorage.getItem('tf_hud')!=='0'}catch(e){}
export const hudVisible=()=>hudOn;
export function setHudVisible(v){hudOn=!!v;try{localStorage.setItem('tf_hud',hudOn?'1':'0')}catch(e){}
 if(typeof document!=='undefined'&&document.body)document.body.classList.toggle('hud-off',!hudOn)}
