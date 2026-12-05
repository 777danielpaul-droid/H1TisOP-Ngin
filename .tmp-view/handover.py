import shutil, sys, os
root='/Users/danielpaul/Desktop/hitisop'
old=os.path.join(root,'HANDOVER.md'); arch=os.path.join(root,'docs','HANDOVER-ARCHIV.md')
if os.path.exists(arch): sys.exit('Archiv existiert schon – nicht überschreiben')
txt=open(old,encoding='utf-8').read()
open(arch,'w',encoding='utf-8').write("> **ARCHIV.** Altes Übergabe-Dokument, unverändert gesichert am 05.12.2026, bevor `HANDOVER.md` neu aufgesetzt wurde.\n> Enthält viel Überholtes (alte Roster, altes HUD, „kein Sound/Gamepad“ …). Maßgeblich ist die neue `HANDOVER.md`; hier nur nachschlagen.\n\n"+txt)

NEW='''# Übergabe – H!TisOP

Stand: 05.12.2026. Dieses Dokument wurde neu aufgesetzt: kurz, nur Aktuelles. Das alte (536 Zeilen, mit vielen überholten Versions-Updates) liegt unverändert in `docs/HANDOVER-ARCHIV.md`.

## 1. Was ist das, wie starten / bauen / testen
- 2D-Beat-’em-up im Stil von Marvel vs. Capcom 2, reines HTML5-Canvas + etwas HTML/CSS, **keine Laufzeit-Abhängigkeiten** (nur `ws` für den Online-Server). Läuft per Doppelklick auf `dist/hitisop.html` (`start.bat` / `start.sh`).
- **Bauen:** `npm run check` (= `node tools/build.mjs` + Syntaxprüfung von `dist/game.js`). Nach **jeder** Änderung in `src/`, `styles/` oder `index.html` neu bauen, sonst läuft der alte Stand.
- **Tests:** `npm test` (Node, ~70 Testdateien in `tests/`, kein Browser) oder einzeln `node tests/<name>.test.js`. Browser-Tests (Python/Playwright): `tests/e2e-*.py`, `tests/_shot_*.py`.
- **Bekannt rot (nicht durch aktuelle Arbeit verursacht):** `storyfinale`, `quest`, `depth`, `celeb`, `blackmarket`, `parkour`, `melee` („Prozent gestiegen“, Zeile 26) und `camerabg` (nicht in `npm test`). `moves.test.js` ist ein Zufallstest und schwankt von Lauf zu Lauf.
- Sprache im Projekt, in Kommentaren und im Gespräch: **Deutsch**. Nichts soll manuell eingetippt werden müssen (Skripte statt Anleitungen). Änderungen direkt im Projektordner, danach bauen und testen.

## 2. Projektlayout
- `src/core/` reine Spiellogik **ohne DOM** (headless testbar): `game.js` (Rundenablauf, Zeitlupe, Hitstop), `fighter.js` (Zustandsautomat, Physik, Finisher), `combat.js` (Treffer, Block, Skalierung, Projektile), `moves.js` + `movesets.js` (Frame-Daten je Figur), `characters.js` (Werte, Roster, Freischaltungen), `ai.js`, `camera.js`, `config.js`, `arcade.js`, `story.js`, `melee.js`, `parkour.js`, `loot.js` (Booster, Karten, Shop, Slots), `cloud.js`, `score.js`, `hudvis.js` (HUD an/aus), Online: `netplay.js`/`netmatch.js`/`netclient.js`.
- `src/render/` nur Darstellung: `renderer.js` (Hauptzeichnen), `select.js` (alle Auswahlbildschirme), `hud.js` (Kampf-HUD **und** Button-/Panel-Bausteine `kPlate`/`kBtn`/`kBar`), `rig.js` (Vektor-Skelett + Kampf-Effekte wie Hyper-Strahlen), `sprites.js` (Atlas-Figuren, `*_ANIMS`), `titlefx.js` (Titel-Blitze, Flimmern), `tesla.js`, `lootui.js`/`slotui.js`/`packopen.js`, `meleehud.js`, `storyhud.js`, `backdrop.js` (eigene Hintergründe + Glitch), `fonts.js` (Schriften, Neon-Mint).
- `src/main.js` Verdrahtung (Loop, Eingabe, Menüs, Optionen). `index.html` + `styles/main.css` = HTML-Menüs und Overlays.
- `tools/` Build (`build.mjs`) und Sheet-Importer (`import-*-sheets.py`), `server/` Online-Server, `supabase/` Datenbank, `assets/<figur>/` fertige Atlanten (`atlas.webp` + `meta.json`), `docs/` Fachdokus.

## 3. Modi und Steuerung
- **Modi:** Arcade, Story (Insektenkrieger, 5 Kapitel, Parkour, Händler KORVUS), 2 Spieler (Versus), KI-Kampf, Melee (Smash-Stil: % und Stocks), Online (2 Geräte, nur Versus), Bestenliste. Umschalten im Auswahlmenü per Klick oder **TAB**.
- **Tasten:** A/D laufen · W/Space springen (2×) · S ducken · zurück = Block · J/K/L leicht/mittel/schwer · U Special · I Hyper · O Dash · M Menü/Pause · F Vollbild · B Booster · P Shop · C Farbe · E eigene Figur · N Playlists · **H** = im Kampf HUD an/aus, in den Menüs Hintergrund-Panel. Controller (PS4/PS5/Xbox) automatisch, siehe `src/core/gamepad.js`.
- Optionen (M → Optionen): Tempo, Ausdauer (`docs/AUSDAUER.md`), Wetter, Grafik-Stufe, **HUD im Kampf**, eigener Hintergrund (Drag & Drop), eigene Musik.

## 4. Figuren und Freischaltungen
- Anfangs wählbar: **H!T** (`tiger`) und **KITSUNE** (`kitsune`) (`ROSTER` in `characters.js`). Weitere: ST3-G0 (3 Durchläufe), ANUBIS (4), URSUS/`bear` (5) über `CLEAR_UNLOCKS`; LEON (Story 1×); KORVUS (`rabe`) und weitere über den Shop (`CHAR_SHOP`/`CHAR_PRICE` in `loot.js`). Dazu die **Eigene Figur** (Editor `customstudio.js`) und Gegner/Bosse (Mantis, A1LIEN = `cyberdemon`, `*Boss`-Varianten). `wolf` ist nur Test-Gegner.
- Test-Freischaltung: Seite mit `?unlock=anubis` öffnen (`src/core/unlocks.js`).
- Jede Figur: 2 Farben (`src/render/skins.js`, HSV-Umfärbung), eigenes Moveset (`movesets.js`), Animationen als Frame-Listen (`*_ANIMS` in `sprites.js`).

## 5. Kampfsystem – das Wichtigste
- Chains L→M→H, Cancels, Launcher + Luft-Combos, Block/Chip, Combo-Skalierung, Hitstop, Meter, Hyper (I, 1 Balken), Ausdauer, harter Knockdown.
- **10er-Combo-Finisher** (Hyper-Taste „I“ ohne Meter, `COMBO_FINISH` in `config.js`, `startFinisher` in `fighter.js`): H!T = Blitz-Kamehameha + Himmelsblitz **mit Hochschleudern (exklusiv)**; KORVUS = **Rabensturz** (Rabenschwarm, Pose, Schwebe, Sturz mit Boden-Prall, kein Launcher, keine Blitze); alle anderen: aufgeladene Version ihres Standard-Specials. Gemeinsame Steuerung über `move.skyBolt` (Pose/Warnung/Einschlag), Optik in `rig.js`. Tests: `finisher`, `korvus-finisher`.
- **Anubis-Hyper „Urteil der Maat“:** spielt wie die Seelenwelle ab, riesige goldene Flammenkugel (300×300, 480 Schaden), trifft per `proj.hitsDown` auch Liegende. Test: `anubis-hyper`.
- Kein Anzeigen-Text für Spezialattacken-Namen mehr (bewusst entfernt).
- **Online-Determinismus:** Kampflogik darf **kein `Math.random()`, keine Zeit/Bildrate, keine lokalen Einstellungen** nutzen (nur in Effekten/Render), sonst Desync. Beide Geräte rechnen denselben Kampf (Lockstep).

## 6. Wirtschaft, Konto, Server
- Booster, Sammelkarten, Skins, Coins, Tickets, Golden Ticket, Shop, Slotmaschine (100 Coins pro Spin), Karten-Tausch: `src/core/loot.js` + `docs/WIN-SYSTEM.md`. Der Spielstand liegt im Browser (`hitisop.*`-Schlüssel, `tf_*` für Optionen).
- Konto/Cloud-Spielstand/Highscores: Supabase (`docs/SUPABASE.md`, `src/core/cloud.js`, `supabase/`). Ohne `supabase.config.json` ist alles unsichtbar. **Noch offen:** das Spiel ruft die Server-Funktionen für Slot/Tageswurf/Pack-Drops noch nicht auf (läuft lokal; nächster Anti-Cheat-Schritt).
- Entwicklerkonsole + Demo-Befehle: `src/render/devconsole.js`, `src/core/devcmds.js`, Sicherheit in `docs/SECURITY-DEVCONSOLE.md`.
- Deploy: Render per `render.yaml` (statische Seite + Online-Server), `dist/` ist nicht im Repo; der Build bricht ab, wenn `music/menu.ogg` oder `music/fight.ogg` fehlen. Online-Server lokal: `online-lokal.sh`/`.bat`.

## 7. Design-System der Menüs und des HUD (zuletzt viel geändert)
- **Knöpfe 1:1 wie die Startmenü-Knöpfe:** HTML in `styles/main.css` (Abschnitte V5/V7/V8/V9/V10: Form, Glas, pulsierender Rand, Zünden beim Hover; gilt für **jeden** `<button>`). Canvas-Knöpfe zeichnen dasselbe in `hud.kPlate()`/`hud.kBtn()` nach (Parallelogramm 20,7 % der Höhe, Rand nur oben/unten mit 3 px Radius, Laserlinie oben, Innenleuchten, Hover-Zündung). Farbe: cyan oder violett per `col`; **Form:** alle Knöpfe zeigen in dieselbe Richtung, nur `flip:true` spiegelt (rechte Gruppe START/SHOP/BOOSTER/COINS). Das Startmenü behält seine abwechselnde Schräge.
- **Obere Leiste:** Geometrie in `select.js` (`modeBtnRect`, 73,5 × 20 px, Abstand 0,5 px) und `lootui.js` (`topBtn`, gespiegelt); Hit-Tests und Hover (`main.js`) nutzen dieselben Funktionen.
- **Glas-Paneele/Karten:** `glassPanel()`/`consoleFrame()` in `select.js` (Tansanit-Tönung + zweite „smoky“-Schicht, Kristallkanten). Tesla-Blitze im Glas: `tesla.js` (Ursprung an den inneren Rändern, lila-blau mit hauchdünner Seele).
- **Schrift:** Menüschrift Orbitron (`F_TECH`); Überschriften in **Neon-Mint** (`NEON_MINT`/`NEON_MINT_GLOW` in `fonts.js`). **Flimmern wie der Titel „H!TisOP“:** `glitch()`/`glitchFk()` in `titlefx.js` (Namen, Mint-Schriften, Leisten, Hyper-Leisten). Hintergrund-Glitch der Auswahlmenüs: `bgGlitch()` in `backdrop.js`.
- **Kampf-HUD:** `hud.js` (Kristall-Design). HUD an/aus: `src/core/hudvis.js`, Taste H im Kampf, Schalter in den Optionen; aus = nur ROUND/3-2-1/FIGHT!/K.O. bleiben (`hud.bare()`). Melee-HUD: `meleehud.js`.
- Profil-Karte („Subject Data“): die gewählte Figur boxt vor dem Namensschild (`shadowBox()` in `select.js`, Kombos, Dash zur anderen Seite, Special, selten Hyper).

## 8. Regeln für Änderungen (häufige Stolperfallen)
- **Neues Modul in `src/core` oder `src/render` → in die Liste `ORDER` in `tools/build.mjs` eintragen**, sonst fehlt es im Bündel (der Build meldet das).
- **Das Bündel ist EIN Skript-Scope:** Namen auf oberster Ebene müssen über **alle** Module eindeutig sein (z. B. kein zweites `on`/`NEON_MINT`); Konstanten, die mehrere Module brauchen, in ein Modul legen und importieren.
- Rendering nie in die Spiellogik (`core/`) ziehen; Logik bleibt deterministisch (siehe oben).
- Große Canvas-Effekte sparsam (`shadowBlur`, `filter: blur`): Der Chrome-INP lag zuletzt bei ~200 ms, fast nur „Presentation delay“. `backdropBlur` rechnet seitdem nur den Ausschnitt statt das ganze Bild.
- Vor größeren Umbauten Datei nach `/tmp` oder `git commit` sichern; nach Änderungen `npm run check` und die betroffenen Tests.

## 9. Sprites und Assets
- Neue Figur/Posen: Sheets (3×2 oder 4×2 Zellen, grüner Hintergrund) in `assets/<figur>/sheets/` bzw. `…/new sheets/` legen und den passenden Importer laufen lassen (`tools/import-<figur>-sheets.py`; Tiger neu: `tools/import-tiger-new-sheets.py`, Wrapper `tiger-update.sh`; Prompts in `docs/*_PROMPTS.md`). Er entfernt den Hintergrund, schneidet das Raster, setzt Fußlinie/Schwerpunkt und schreibt `atlas.webp` + `meta.json` mit `anims`. Der Bericht steht in `_bericht.txt` neben den Sheets.
- Zuordnung Sheet → Spiel-Animation: `ANIMS` im Importer; Abspielreihenfolge/Wiederholung: `meta.anims`, Überschreibungen in `*_ANIMS` (`sprites.js`).

## 10. Offene Punkte
1. **H!T-Sprite-Sheets Energie-Special, Hyper-Special, Lufttreffer** (Quellen: `energie-special.png`, `hyper-special.png` je 4×2, `knockdown.png` 3×2 in `assets/tiger/new sheets/`): Die Posen sind richtig, aber die Frames werden nicht sauber ausgeschnitten und abgespielt. Befund: Energie-Aura und Flammen ragen über die Zellgrenzen (beim Hyper hängen Zelle 1+2 und 4+5+6 zusammen, beim Special schneiden Zelle 0/3/4 bis ~50 px in die Nachbarzelle), vermutlich schneidet der Importer dort an Projektions-Minima bzw. am Raster, sodass Frames angeschnitten oder verschoben werden (Ursache noch nicht endgültig belegt, Sichtprüfung der fertigen Frames steht aus). Aktuelle Zuordnung: `special` = Zellen [1,2,3,4,4,5,6], `hyper` = [1,1,2,2,3,3,4,4,4,5,5,6,7], `airhit` = `knockdown` [1,2], `kd` = [3,4,5]. **Noch nicht behoben.**
2. **Siegespose H!T:** neue Datei `assets/tiger/new sheets/siegespose.jpg` (3×2, 6 Posen, schwarze Rasterlinien) ist im Atlas (`win_pose`, Animation `win`); Sichtprüfung im Spiel steht aus.
3. Alles wurde headless geprüft. **Optik und Spielgefühl der letzten Änderungen** (Buttons, Glitch, Tesla, Shadowboxing, HUD-Schalter, Melee-HUD, Finisher, Anubis-Hyper) sind nicht im echten Browser abgenommen.
4. `README.md` ist teilweise veraltet (HUD „Gold-/Tusche“, „spielbar: H!T und ST3-G0“); `docs/ARCHITECTURE.md` beschreibt den Kern noch richtig, aber nicht die neueren Module.
5. Performance (INP) beobachten, siehe Abschnitt 8.

## 11. Aufräumen (nur Vorschläge, nichts gelöscht)
- Sicherungskopien in `src/`: `src/core/config.js.bak(2)`, `effects.js.bak`, `src/render/hud.js.bak(2)`, `renderer.js.bak(2)`, `select.js.bak2`, `titlefx.js.bak` und `.bak2` bis `.bak17`. Der Build ignoriert sie, sie verwirren aber bei Suchen. Sinnvoller: Git statt `.bak`.
- Im Wurzelordner alt: `FIX-KONFLIKT.bat`, `fix-konflikt.sh`, `V4-FIXES.txt`, `REDESIGN-README.txt`, `README.txt` (neben `README.md`), `assets/tiger/new sheets Kopie.zip`, `assets/tiger/_backup_vor_fallen`, `tools/__pycache__`.

## 12. Fachdokumente
`docs/ARCHITECTURE.md` (Kern/Zustandsautomat) · `docs/WIN-SYSTEM.md` · `docs/SUPABASE.md` · `docs/AUSDAUER.md` · `docs/SECURITY-AUDIT.md` · `docs/SECURITY-DEVCONSOLE.md` · `docs/TIGER_PROMPTS.md` · `docs/ST3G0_PROMPTS.md` · `docs/HANDOVER-ARCHIV.md` (alt).
'''
open(old,'w',encoding='utf-8').write(NEW)
print('Archiv:',os.path.getsize(arch),'Bytes | neu:',len(NEW.splitlines()),'Zeilen,',os.path.getsize(old),'Bytes')
