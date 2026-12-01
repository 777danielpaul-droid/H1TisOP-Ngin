// Macht ein Konto zum Administrator des Gewinnsystems (Tabelle admin_users, siehe docs/SUPABASE.md „Reward Engine“).
// Aufruf:  node tools/make-admin.mjs            -> wenn es genau ein Konto gibt, wird dieses genommen
//          node tools/make-admin.mjs mail@x.de  -> dieses Konto      |  node tools/make-admin.mjs --list  -> aktuelle Administratoren
// Läuft mit deiner angemeldeten Supabase-CLI (dieselbe wie supabase-setup). Administratorrechte gibt es nur so – nie über den Browser.
import{spawnSync}from'node:child_process';
const q=sql=>{const r=spawnSync('supabase',['db','query','--linked',sql,'-o','json'],{encoding:'utf8'});if(r.status!==0){console.error((r.stderr||r.stdout||'supabase db query fehlgeschlagen').trim());process.exit(1)}
 try{return JSON.parse(r.stdout)}catch(e){console.error('Unerwartete Antwort:',r.stdout);process.exit(1)}};
const arg=process.argv[2];
if(arg==='--list'){const r=q("select u.email, a.created_at from public.admin_users a join auth.users u on u.id=a.user_id order by a.created_at");console.log(r.length?r.map(x=>x.email+'  (seit '+x.created_at+')').join('\n'):'Noch kein Administrator.');process.exit(0)}
let email=arg;
if(!email){const u=q('select email from auth.users order by created_at');if(u.length!==1){console.error(u.length?'Es gibt '+u.length+' Konten – bitte die E-Mail angeben: node tools/make-admin.mjs mail@x.de\n'+u.map(x=>'  '+x.email).join('\n'):'Es gibt noch kein Konto.');process.exit(1)}email=u[0].email}
if(!/^[^\s'";\\@]+@[^\s'";\\@]+$/.test(email)){console.error('Ungültige E-Mail-Adresse.');process.exit(1)}
const r=q("insert into public.admin_users (user_id) select id from auth.users where lower(email)=lower('"+email+"') on conflict (user_id) do nothing returning user_id");
if(r.length)console.log('✓ '+email+' ist jetzt Administrator.');else{const e=q("select 1 from public.admin_users a join auth.users u on u.id=a.user_id where lower(u.email)=lower('"+email+"')");console.log(e.length?email+' war schon Administrator.':'Kein Konto mit dieser E-Mail gefunden.')}
