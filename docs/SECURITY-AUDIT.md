# Sicherheits-Audit H!TisOP (Stand 30.11.2026)

Geprüft: Spielstand/Cloud (`src/core/cloud.js`, `supabase/migrations/*`), Highscores (`src/core/score.js`), Gewinnwege (`src/core/loot.js`, `story.js`, `blackmarket.js`, `render/slotui.js`), Online-Server (`server/server.js`, `src/core/net*.js`), Entwicklerkonsole (siehe `SECURITY-DEVCONSOLE.md`), Render-Konfiguration, Live-Datenbank (Rechte, Funktionen, Anmelde-Einstellungen).
Sicherung vor den Arbeiten: Git-Tag `backup-vor-sicherheitsarbeit-2026-11-30`.

## Architektur in einem Satz
Das Spiel rechnet komplett im Browser (Kampf, Booster, Slotmaschine, Rabattcodes). Online-Kämpfe sind ein deterministischer Lockstep: der Server reicht nur Tasteneingaben weiter und kennt keine Spielregeln; Online-Kämpfe vergeben weder Punkte noch Belohnungen (`scoreStage` zählt nur im Arcade-Modus). Alles mit Wert (Highscore, Tickets, Rabattcodes) hängt deshalb an der Datenbank (Supabase).

## Funde
| # | Fund | Risiko | Stand |
|---|------|--------|-------|
| 1 | **Rabattcodes (`KAWAII20-XXXX`), Tickets, Slotmaschine, Tageswurf laufen im Browser** (`Math.random`, `localStorage`/Cloud-Spielstand frei beschreibbar). Wer die Schnittstelle direkt anspricht oder den Speicher ändert, erzeugt beliebige Codes/Tickets. Tickets sind außerdem für Coins kaufbar, Coins sind lokal. | **kritisch** | Server-Seite fertig und live (Reward Engine, Abschnitt unten). **Anbindung des Spiels (Slot, Tageswurf, Boss-Ticket, Ticket-Kauf) steht noch aus**, bis dahin gelten nur die Zwischenschranken (Nr. 2). |
| 2 | Spielstand war „vertrauenswürdig“: beliebiges JSON bis 256 KB, Werte ungeprüft | hoch | **behoben**: Server prüft Form/Typen/Grenzen jedes Spielstands (Trigger `savegames_guard`), Rabattcodes nur im Format, höchstens 6 neue je 24 h (Buchführung außerhalb der Reichweite des Spielers), Größe < 32 KB. Rest: Ersatzwährung (Coins, Packs, Karten) ist weiter innerhalb großzügiger Grenzen selbst setzbar – ohne Außenwert. |
| 3 | Highscore: nur Plausibilitätsprüfung; sofort einsendbar, beliebig oft versuchbar | hoch | **verbessert**: Lauf-Marke vom Server + Spielzeit-Abgleich (Mindestzeit laut Regeln, Treffer je Sekunde), Marke einmalig/7 Tage, 20 s Abstand. Rest: Wer die Mindestzeit auf der Server-Uhr abwartet, kann einen „gerade noch möglichen“ Lauf einsenden → echte Lösung ist das serverseitige Nachspielen (offen). |
| 4 | Zu weite Rechte in der Datenbank (TRUNCATE/TRIGGER/REFERENCES für Spieler, Hilfsfunktionen aufrufbar, neue Funktionen standardmäßig offen) | mittel | **behoben** (live geprüft) |
| 5 | Anmeldung ohne Bestätigung (`mailer_autoconfirm`): beliebige E-Mail, beliebig viele Konten (Grenzen gelten je Konto); Konto-Vorab-Besetzung fremder Adressen | mittel | **offen, Entscheidung nötig** (nur Google-Anmeldung, eigener Mail-Anbieter mit Pflichtbestätigung, oder Captcha). Passwortwechsel nur mit frischer Anmeldung: aktiviert. Schutz vor geleakten Passwörtern gibt es erst im Pro-Tarif. |
| 6 | Online-Server reichte jede JSON-Nachricht 1:1 weiter; keine Grenzen je Adresse; Raum-Codes (4 Buchstaben) durch Neuverbinden durchprobierbar; kein Betriebsüberblick | mittel | **behoben**: nur bekannte Nachrichtenarten/Felder (bereinigte Kopie), Strike-System, Befehls-Bremse, Obergrenze je Adresse, Adress-Sperre, `/admin/stats` nur mit Token, Ereignisse ohne Klartext-Adressen. |
| 7 | Online-Kampf: jeder Client rechnet selbst, Server prüft nichts | niedrig (kein Gewinn hängt daran) | dokumentiert; Desync-Erkennung (Prüfwerte) existiert. Sobald Online-Kämpfe Belohnungen/Ranglisten bekommen, braucht es einen Schiedsrichter (Server rechnet mit; der Kampfkern ist ohne DOM lauffähig). |
| 8 | Entwicklerkonsole/Konsolen-Hooks (`window.__…` nur auf localhost) | niedrig | ändern nur den lokalen Browserzustand; wirkungslos für alles, was der Server vergibt. |
| 9 | Keine Secrets im Client: nur die öffentliche Supabase-URL und der `anon`-Schlüssel (Rechte durch RLS/Funktionsrechte begrenzt) | – | geprüft |

## Neue Bausteine
- **Reward Engine** (`supabase/migrations/20261130010000_rewards.sql`, live): Server-Zufall (`gen_random_uuid()`, Rejection Sampling), Transaktions-IDs (idempotent), Advisory-Lock je Spieler, Tagesgrenze für Tickets (5), Käufe (2/Tag), Boss-Ticket je Boss und Tag einmal, Rate-Limit, Hauptgewinne (Rabatt ≥ 20 %) nur nach Gewinnanspruch + manueller Freigabe, Protokolle nur zum Anhängen (`reward_ledger`, `security_events`), Risikopunkte → Belohnungen zurückhalten (nie automatisch sperren), Admin-Funktionen (`admin_*`, nur Konten in `admin_users`), Konfiguration der Wahrscheinlichkeiten (`admin_set_config`, geprüft).
- **Spielzeit-Abgleich** für Highscores, **Spielstand-Prüfung**, **Rechte-Härtung** (`…_highscores.sql`, `…_hardening.sql`).
- **Online-Server-Härtung** (`server/server.js`: `cleanRelay`, Strikes, Adress-Grenzen, `/admin/stats`).
- Skripte: `node tools/make-admin.mjs` (Administrator festlegen, nur über die Supabase-CLI), `npm run test:sql`.

## Tests (ausgeführt am 30.11.2026)
| Test | Ergebnis |
|---|---|
| `tests/sql-rewards.test.mjs` (12 Gruppen: Idempotenz, Zufall 20 000 Ziehungen, Trefferquote, Tagesgrenzen, 3 000 Slot-Spins gegen loot.js, Freigabe-Ablauf, Admin-Rechte, Risiko/Rate, Absturz vor Commit, Rechte, Ende-zu-Ende, Konfig = loot.js) | bestanden |
| `tests/sql-highscores.test.mjs` (SQL = JS bei 300 Zufallsprotokollen, Spielzeit-Abgleich, Marken, Rechte) | bestanden |
| `tests/sql-savegames.test.mjs` (Form, Codes, Zuwachsgrenzen, Rechte, Übernahme bestehender Stände) | bestanden |
| `tests/online-security.test.js` (27 Arten Müll, Strikes, Größe, Befehls-Flut, Raum-Code-Durchprobieren, Adress-Grenze/Proxy, Admin-Token) | bestanden |
| `tests/online.test.js` (4000 Frames Lockstep über echte WebSockets durch den gehärteten Relay) | bestanden |
| `tests/cloud.test.js`, `tests/score.test.js` (inkl. echte KI-Durchläufe gegen Spielzeit-Abgleich) | bestanden |
| Live-Probe (Transaktion mit Rollback): `start_run`, zu schnelles `submit_highscore` → abgelehnt, `reward_state`/`daily_roll` | wie erwartet |
| Schon vor meinen Änderungen rot (auch auf dem letzten Commit): `quest`, `storyfinale`, `depth`, `smoke-melee` (braucht `dist/game.js`) | nicht von der Sicherheitsarbeit |

## Noch offen
1. **Anbindung des Spiels an die Reward Engine** (größter Punkt, Nr. 1): `spinSlots`, `rollDailyChat`, Spezialpack-Öffnen, Boss-Ticket, Ticket-Kauf rufen die Server-Funktionen auf (async, Anzeige aus der Server-Antwort); danach prüft der Spielstand-Trigger, dass jeder Code in `discount_codes` steht. Der Shop löst mit `check_code`/`admin_redeem_code` ein.
2. **Entscheidung Tickets**: `20261130000000_tickets_ohne_limit.sql` (andere Sitzung) hebt die 5-pro-Tag-Grenze im Spielstand auf, weil Tickets im Shop kaufbar sind; die Reward Engine hat 5 pro Tag und höchstens 2 Käufe (`admin_set_config` ändert das). Beides muss zu deiner Spielregel passen.
3. **Konten** (Nr. 5), **Highscore-Nachspielen** (Nr. 3), **Schiedsrichter für Online** (Nr. 7).
4. Admin-Oberfläche: bisher Funktionen + `/admin/stats` (ohne Bildschirm); eine Seite dafür baut auf `admin_overview/admin_claims/admin_decide_claim` auf.

## Deployment
1. Datenbank: alles außer `tickets_ohne_limit` ist live (Reward Engine, Härtung, Highscore). Erneut/neu einspielen: `./supabase-setup.sh` (spielt alle Migrationen der Reihe nach ein).
2. Render: Änderungen pushen (`render.yaml` legt `ADMIN_TOKEN` selbst an; `ALLOWED_ORIGINS` optional im Dashboard setzen). Der Client mit Lauf-Marke und der Server müssen **zusammen** ausgeliefert werden: alte Spielstände-Clients können keine Highscores mehr einsenden, bis die neue Seite lädt.
3. Administrator: `node tools/make-admin.mjs`.

## Empfehlungen für den Betrieb
- Nur Google-Anmeldung für Gewinne, oder eigener Mail-Anbieter + Bestätigung.
- Rabattcodes im Shop nur über `admin_redeem_code`/`check_code` prüfen, nie Codes im Shop selbst „erkennen“.
- Wöchentlich `admin_overview` ansehen (Risiko-Liste, offene Ansprüche); Pro-Tarif für Backups und geleakte-Passwörter-Schutz.
- Reale Preise (Shirt) nur nach manueller Freigabe auszahlen – genau das erzwingt `prize_claims`.

## Nachtrag 01.12.2026: Win-System
Die offene Entscheidung zu den Tickets ist gefallen: Tickets sind **nicht mehr kaufbar** (kein Shop-Eintrag, `buy_ticket` entfernt) und kein Slot-Einsatz mehr; die Slotmaschine kostet 100 Coins. Damit passt die Tagesgrenze der Reward Engine (`tickets_per_day`), und die Brücke Coins → Ticket entfällt. Neu serverseitig: `slot_spins_per_day` und `pack_bonus_per_day` (Coins kann der Server nicht prüfen), Golden Ticket nur über `pack_bonus` mit Kontingent unter Sperre und manueller Freigabe. Details: `docs/WIN-SYSTEM.md`.
