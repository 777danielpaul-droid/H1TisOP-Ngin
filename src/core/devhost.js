// Dev-Funktionen (Entwicklerkonsole, Bearbeiten der eingebauten Figuren im Character Editor)
// nur lokal: file://, leerer Host, localhost/127.0.0.1/[::1] und LAN (192.168.*, 10.*).
// Auf dem öffentlichen Host (z. B. render.com) sind diese Eingriffe gesperrt.
// Ohne Browser (Test-Harness) gilt localhost, damit die Tests wie bisher laufen.
export const isLocalDev=()=>{
 if(typeof location==='undefined')return true;
 try{const h=location.hostname;
  return location.protocol==='file:'||h===''||h==='localhost'||h==='127.0.0.1'||h==='[::1]'||/^(192\.168|10)\./.test(h)
 }catch(e){return false}
};
