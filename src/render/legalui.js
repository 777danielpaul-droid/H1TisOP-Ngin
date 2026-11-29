// Rechtliches: AGB + Datenschutz. DOM-Overlay #legal (gleiche Optik wie #cloud) + zwei kleine Knöpfe unten links (#lgAgb) und unten rechts (#lgDsg) auf der Startseite.
// Die Knöpfe hängen am Titelmenü (#start): sie blenden mit der Mausbewegung ein und ohne Bewegung aus, genau wie #acct / .modes / .help (Klasse #start.min).
// >>> HIER die eigenen Angaben eintragen (alles in [eckigen Klammern] ist noch offen und wird im Fenster gelb markiert). <<<
export const LEGAL={
 name:'Daniel Paul',
 street:'Imhoffstücken 18',
 city:'21423 Winsen (Luhe)',
 country:'Deutschland',
 mail:'777danielpaul@gmail.com',
 stand:'29.11.2026',
 region:'Frankfurt (EU)'   // Supabase-Projektregion (Dashboard -> Project Settings)
};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todo=s=>/^\[/.test(s);
const v=s=>todo(s)?`<mark class="lg-todo">${esc(s)}</mark>`:esc(s);
const stillOpen=()=>Object.values(LEGAL).some(todo);
const owner=()=>`${v(LEGAL.name)}<br>${v(LEGAL.street)}<br>${v(LEGAL.city)}<br>${v(LEGAL.country)}<br>E-Mail: ${v(LEGAL.mail)}`;

// Abschnitte: [Überschrift, [Absätze (HTML erlaubt, Daten kommen nur aus LEGAL über v())]]
const AGB=()=>[
 ['1. Anbieter und Geltungsbereich',[`Diese Bedingungen gelten für die Nutzung des Browserspiels <b>H!TisOP</b> (Arcade, Story, 2 Spieler, Melee, Online, optionales Cloud-Konto). Anbieter ist:<br><br>${owner()}`,'Mit dem Start des Spiels erkennst du diese Bedingungen an.']],
 ['2. Leistung',['H!TisOP ist ein kostenloses Kampfspiel, das im Browser läuft. Es besteht kein Anspruch auf eine bestimmte Verfügbarkeit, Funktion oder Spieldauer. Der Online-Modus nutzt einen Server, der bei Nichtbenutzung schlafen kann; der erste Verbindungsaufbau kann dann bis zu etwa einer Minute dauern.']],
 ['3. Spielwährung und Freischaltungen',['Coins, Booster, Karten, Farben, Stages, Figuren und Tickets sind rein virtuelle Spielinhalte. Sie haben keinen Geldwert, können nicht ausgezahlt, getauscht oder übertragen werden und stehen nur im jeweiligen Spielstand zur Verfügung. Zum Zeitpunkt dieser Fassung kann nichts mit echtem Geld erworben werden.']],
 ['4. Spielstand und Cloud-Konto',['Ohne Konto wird dein Spielstand nur lokal in deinem Browser gespeichert. Löschst du die Browserdaten oder wechselst das Gerät, ist er weg. Mit einem (freiwilligen) Cloud-Konto wird er gesichert und auf anderen Geräten geladen.','Halte deine Zugangsdaten geheim. Dein Anzeigename erscheint in der Bestenliste und darf keine Rechte Dritter verletzen, nicht beleidigend sein und keine Werbung oder fremden Kontaktdaten enthalten. Bei Verstößen darf der Anbieter Namen ändern, Einträge entfernen oder Konten sperren.']],
 ['5. Verhalten im Online-Modus und in der Bestenliste',['Spiele fair. Nicht erlaubt sind Cheats, Manipulation von Spielständen oder Punkten, Zusatzprogramme, die das Spiel automatisch steuern, und das Ausnutzen von Fehlern zum Nachteil anderer. Der Online-Server darf nicht für andere Zwecke (z. B. als Weiterleitung für fremde Anwendungen) oder durch Überlastung missbraucht werden. Auffällige Einträge dürfen aus der Bestenliste entfernt werden.']],
 ['6. Eigene Inhalte',['Eigene Hintergründe, eigene Musik und eigene Figuren, die du im Spiel einfügst, werden lokal in deinem Browser gespeichert. Füge nur Inhalte ein, an denen du die nötigen Rechte hast. Du bist selbst dafür verantwortlich, dass du sie so verwenden darfst.']],
 ['7. Rechte am Spiel',['Spiel, Figuren, Grafiken, Musik, Klänge und Texte sind urheberrechtlich geschützt. Du erhältst ein einfaches, nicht übertragbares Recht, das Spiel privat zu spielen. Kopieren, Weiterverbreiten, Verändern oder Auslesen der Inhalte außerhalb des gesetzlich Erlaubten ist nicht gestattet.']],
 ['8. Haftung',['Der Anbieter haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung von Leben, Körper und Gesundheit, nach dem Produkthaftungsgesetz und soweit er eine Garantie übernommen hat. Bei leicht fahrlässiger Verletzung einer wesentlichen Vertragspflicht ist die Haftung auf den vorhersehbaren, vertragstypischen Schaden begrenzt. Im Übrigen ist die Haftung ausgeschlossen. Für den Verlust lokaler Spielstände übernimmt der Anbieter keine Haftung; ein Cloud-Konto verringert dieses Risiko.']],
 ['9. Änderungen',['Das Spiel und diese Bedingungen dürfen geändert werden, soweit das für dich zumutbar ist (z. B. neue Funktionen, Rechtsänderungen). Die jeweils aktuelle Fassung steht hier im Spiel.']],
 ['10. Schlussbestimmungen',['Es gilt deutsches Recht. Zwingende Verbraucherschutzvorschriften des Staates, in dem du lebst, bleiben unberührt. Sollte eine Regelung unwirksam sein, bleibt der Rest wirksam.',`Stand: ${v(LEGAL.stand)}`]]
];
const DSG=()=>[
 ['1. Verantwortlicher',[owner()]],
 ['2. Kurzfassung',['H!TisOP läuft in deinem Browser. Es gibt <b>keine Werbung, kein Tracking und keine Analyse-Dienste</b>. Dein Spielstand und deine Einstellungen bleiben auf deinem Gerät, es sei denn, du legst freiwillig ein Cloud-Konto an oder spielst online.']],
 ['3. Aufruf des Spiels (Hosting)',['Das Spiel wird bei Render (Render Services, Inc., USA) gehostet. Beim Aufruf verarbeitet der Hosting-Anbieter technisch notwendige Verbindungsdaten (IP-Adresse, Datum und Uhrzeit, angefragte Datei, Browser-Angaben) in Server-Protokollen, um die Seite auszuliefern und den Betrieb zu sichern. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (Betrieb und Sicherheit des Angebots). Mit dem Anbieter besteht ein Vertrag zur Auftragsverarbeitung; für Übermittlungen in die USA gelten die EU-Standardvertragsklauseln bzw. der EU-US-Datenschutzrahmen.']],
 ['4. Lokale Speicherung im Browser',['Das Spiel speichert auf deinem Gerät (localStorage und IndexedDB), was es zum Funktionieren braucht: Spielstand und Freischaltungen (Coins, Booster, Karten, Farben, Stages), lokale Highscores, Einstellungen (Optionen, Wetter, Steuerung, Hintergrund) sowie eigene Hintergründe und eigene Musik, die du selbst einfügst. Diese Daten werden nicht an uns übertragen, außer du nutzt das Cloud-Konto. Sie sind für den Betrieb unbedingt erforderlich (§ 25 Abs. 2 TDDDG, Art. 6 Abs. 1 lit. b und f DSGVO). Du kannst sie jederzeit über die Browser-Einstellungen („Websitedaten löschen“) entfernen.']],
 ['5. Cloud-Konto (freiwillig)',['Wenn du ein Konto anlegst, speichern wir bei unserem Dienstleister Supabase (Supabase, Inc., USA; Projektserver: '+v(LEGAL.region)+'): deine E-Mail-Adresse, dein Passwort (nur als gesicherter Hash), bei Anmeldung mit Google die dafür übermittelte Kennung und E-Mail-Adresse, deinen Spielstand sowie deinen Anzeigenamen. Für die Bestenliste speichern wir zusätzlich Name, Punkte, gewählte Figur und Kampfwerte (z. B. Treffer, Combos, Stages, Zeitpunkt).','Die <b>Bestenliste ist für andere Spieler sichtbar</b> (Name und Punkte). Nutze deshalb einen Anzeigenamen, der nicht dein echter Name ist.','Zweck ist die Bereitstellung des Kontos und der Sicherung deines Spielstands (Art. 6 Abs. 1 lit. b DSGVO). Die Daten bleiben gespeichert, bis du dein Konto löschen lässt; Bestenlisten-Einträge werden mit dem Konto entfernt.']],
 ['6. Online-Modus',['Für Online-Spiele verbindet sich dein Browser per WebSocket mit unserem Online-Server (bei Render). Dabei werden Raumcode, gewählte Figur, Farbe und Stage sowie deine Eingaben und der Spielzustand an den Mitspieler weitergeleitet. Technisch fällt beim Verbindungsaufbau deine IP-Adresse an. Der Server vermittelt die Verbindung; Spielinhalte werden nicht dauerhaft gespeichert. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Durchführung des gewünschten Online-Spiels).']],
 ['7. Empfänger und Drittländer',['Empfänger sind nur die genannten Dienstleister (Render, Supabase und bei Google-Anmeldung Google). Eine Weitergabe zu Werbezwecken findet nicht statt. Soweit Daten in die USA übermittelt werden, geschieht das auf Grundlage von EU-Standardvertragsklauseln oder des EU-US-Datenschutzrahmens.']],
 ['8. Speicherdauer',['Server-Protokolle beim Hosting werden nach kurzer Zeit gelöscht. Kontodaten und Spielstand bleiben bis zur Löschung deines Kontos gespeichert. Lokale Daten bleiben, bis du sie im Browser löschst.']],
 ['9. Deine Rechte',['Du hast das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitung auf Grundlage berechtigter Interessen (Art. 21 DSGVO). Eine erteilte Einwilligung kannst du jederzeit mit Wirkung für die Zukunft widerrufen. Wende dich dafür an: '+v(LEGAL.mail),'Außerdem hast du das Recht, dich bei einer Datenschutz-Aufsichtsbehörde zu beschweren, z. B. am Ort deines Aufenthalts oder des Anbieters.']],
 ['10. Kinder und Jugendliche',['Das Cloud-Konto ist für Personen ab 16 Jahren gedacht. Jüngere nutzen es nur mit Zustimmung der Erziehungsberechtigten. Ohne Konto sammelt das Spiel keine personenbezogenen Daten über dich.']],
 ['11. Änderungen',['Wir passen diese Erklärung an, wenn sich das Spiel oder die Rechtslage ändert. Die aktuelle Fassung steht hier im Spiel.',`Stand: ${v(LEGAL.stand)}`]]
];
const DOCS={agb:{title:'A<span>GB</span>',lead:'Allgemeine Geschäfts- und Nutzungsbedingungen',secs:AGB,other:'dsg',otherLabel:'Datenschutz'},
            dsg:{title:'DATEN<span>SCHUTZ</span>',lead:'Datenschutzerklärung',secs:DSG,other:'agb',otherLabel:'AGB'}};

export class LegalUi{
 constructor(o={}){this.o=o;this.el=document.getElementById('legal');this.body=document.getElementById('lg-body');this.chips={agb:document.getElementById('lgAgb'),dsg:document.getElementById('lgDsg')};this.isOpen=false;this.kind='agb'}
 mount(){for(const k in this.chips){const c=this.chips[k];if(!c)continue;
   c.addEventListener('click',()=>this.open(k));
   c.addEventListener('keydown',e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();this.open(k)}})}
  if(!this.el)return;
  this.el.addEventListener('click',e=>{if(e.target===this.el){this.close();return}const b=e.target.closest('[data-k]');if(!b)return;if(b.dataset.k==='close')this.close();else if(b.dataset.k==='doc')this.open(b.dataset.v)});
  document.addEventListener('keydown',e=>{if(!this.isOpen)return;if(e.code==='Escape'){e.preventDefault();e.stopPropagation();this.close();return}e.stopPropagation()},true)}   // offen: alle Tasten gehören dem Fenster (Esc schließt)
 open(kind){if(!DOCS[kind])kind='agb';const first=!this.isOpen;this.kind=kind;this.isOpen=true;if(this.el)this.el.classList.remove('hidden');this.render();if(first&&this.o.onOpen)this.o.onOpen();return this}
 close(){if(!this.isOpen)return;this.isOpen=false;if(this.el)this.el.classList.add('hidden');if(this.o.onClose)this.o.onClose()}
 render(){if(!this.isOpen||!this.body)return;const d=DOCS[this.kind],h1=this.el.querySelector('h1');if(h1)h1.innerHTML=d.title;
  const note=stillOpen()?'<p class="nt-sub lg-note">Hinweis: Die gelb markierten Angaben des Betreibers sind noch nicht eingetragen (src/render/legalui.js, Objekt LEGAL).</p>':'';
  const secs=d.secs().map(([t,ps])=>`<h2 class="cl-h lg-h">${esc(t)}</h2>`+ps.map(p=>`<p class="nt-sub lg-p">${p}</p>`).join('')).join('');
  this.body.innerHTML=`<p class="nt-sub lg-lead">${esc(d.lead)}</p>${note}<div class="lg-scroll" tabindex="0">${secs}</div><div class="nt-foot lg-foot"><button data-k="doc" data-v="${d.other}">${esc(d.otherLabel)}</button><button class="primary" data-k="close">Schließen</button></div>`;
  const s=this.body.querySelector('.lg-scroll');if(s){s.scrollTop=0;s.focus({preventScroll:true})}}
}
