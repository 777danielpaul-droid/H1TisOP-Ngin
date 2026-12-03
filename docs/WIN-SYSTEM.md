# Win-System: Slotmaschine, Tickets, Golden Ticket

Stand 01.12.2026. Code: `src/core/loot.js` (Regeln), `src/render/slotui.js` (Slot-Oberfläche), `src/core/devcmds.js` (Demo-Befehle).
Server-Gegenstück: `supabase/migrations/20261201000000_win_system.sql` (baut auf `20261130010000_rewards.sql` auf). Tests: `tests/winsystem.test.js`, `tests/sql-rewards.test.mjs`.

## Demo-Hinweis
An der Slotmaschine leuchtet (pulsierend, rechts neben der Überschrift) der Hinweis **„DEMO · KEINE ECHTEN VERLOSUNGEN BIS ZUM OFFIZIELLEN RELEASE“** (`src/render/demonotice.js`). Ein- und ausgeschaltet wird er zentral über `DEMO_MODE` in `src/core/loot.js` – **zum offiziellen Release auf `false` stellen**.

## Regeln

| Was | Regel |
|---|---|
| Slotmaschine | **100 Coins pro Spin** (`SLOT_COST`). Tickets sind kein Einsatz mehr. |
| Hauptgewinn | **1 normales Ticket** (Special Events & Verlosungen), H!T x3, 2,0 % |
| Weitere Gewinne | 25 %-Code 0,5 % · 15 %-Code 1,5 % · 10 %-Code 4,0 % · Brand-Reward 3,0 % |
| Trostpreise | 1 Booster 10 % · 150 Coins 6 % · 50 Coins 15 % · Niete 58 % |
| Tickets im Shop | **entfernt** (keine Shop-Karte, kein Kauf, auch nicht auf dem Server) |
| Tickets in Packs | Spezial-Booster: je Platz `DAILY.ticketChance` (jetzt 10 %) · normale Booster: extrem selten, `PACK_TICKET.first` = 0,5 % je Pack |
| Golden Ticket | **direkt ein T-Shirt, ohne Verlosung**. Kann in Boostern auftauchen, aber nur, wenn du es erlaubst (siehe unten). |

Alle Zahlen stehen oben in `loot.js` (`SLOT_OUTCOMES`, `BRAND_REWARDS`, `PACK_TICKET`, `DAILY`). Die Serverwerte (`reward_config`) müssen gleich sein, `npm run test:sql` prüft das.
Brand-Rewards (`BRAND_REWARDS`) sind aktuell **GRATIS-VERSAND** und **STICKER-SET** als Platzhalter: Anzeigetext und Code-Präfix (3-12 Großbuchstaben) frei änderbar.

## Golden Ticket: vollständig von dir gesteuert

Standard: **alles aus, Kontingent 0**. Es fällt nur etwas, wenn alle Bedingungen zugleich stimmen:

| Einstellung | Bedeutung |
|---|---|
| `active` | Hauptschalter (an/aus) |
| `editions` | in welchen Packs: `first` = normale Booster, `premium` = Spezial-Booster, jeweils mit Chance 0-100 % je Pack |
| `from` / `until` | Zeitfenster, z. B. `2026-12-24T18:00` (Berliner Zeit). Davor und danach fällt nichts, leer = ohne Grenze. So aktivierst und deaktivierst du automatisch. |
| `maxTotal` | Kontingent: höchstens so viele Golden Tickets überhaupt (0 = keins) |
| `perPlayer` | höchstens so viele je Spieler (0 = unbegrenzt) |

Ausschalten (`active` aus oder `until` überschritten) wirkt sofort.

### Online (echte Gewinne): nur der Server vergibt
Echte Golden Tickets entstehen **nur** durch die Serverfunktion `pack_bonus(tx, edition)` (Server-Zufall, Kontingent unter Sperre gezählt, kein Überziehen). Sie legt sofort einen Gewinnanspruch an (`prize_claims`, `pending`); ein Administrator gibt ihn frei (`admin_decide_claim`), danach ist der Code im Shop gültig (`check_code`) und genau einmal einlösbar (`admin_redeem_code`). Lehnst du ab, wird das Kontingent wieder frei.

Als Administrator steuerst du über Supabase (SQL-Editor, angemeldet als Admin-Konto):

```sql
-- Golden Tickets AN: nur normale Packs, 2 % Chance, 10 Stück insgesamt, 1 je Spieler, vom 24.12. 18:00 bis 26.12. 18:00
select public.admin_set_config('golden', '{"active":true,"editions":{"first":0.02,"premium":0},"from":"2026-12-24T18:00","until":"2026-12-26T18:00","maxTotal":10,"perPlayer":1}'::jsonb);
-- AUS
select public.admin_set_config('golden', '{"active":false,"editions":{"first":0,"premium":0},"from":"","until":"","maxTotal":0,"perPlayer":1}'::jsonb);
-- Lage ansehen: Einstellungen, vergeben, warum (nicht) offen, letzte 50 Golden Tickets
select public.admin_golden();
-- offene Ansprüche und Freigabe
select public.admin_claims('pending');
select public.admin_decide_claim('<claim-id>', true, 'T-Shirt Größe M');
```

Jede Änderung steht samt Wert im Sicherheitsprotokoll (`security_events`, Art `config_changed`).

### Demo / Offline (kein echter Gewinn)
Ohne Server rollt das Spiel lokal; solche Golden Tickets tragen **DEMO** (Code `GOLD-…`, `demo: true`, in der Karte „DEMO · ohne Gewinnanspruch“) und sind nicht einlösbar. Die Steuerung liegt dann im Browser (`localStorage` `hitisop.drops`).

## Demo schnell testen (Entwicklerkonsole: Strg+Alt+D)

Die Konsole gibt es nur lokal (localhost, Datei, LAN – `start.sh` / `start.bat`). Auf dem Live-Host ist sie aus Sicherheitsgründen absichtlich aus (`docs/SECURITY-DEVCONSOLE.md`).

| Befehl | Wirkung |
|---|---|
| `give coins 1000` | Coins für Spins |
| `give pack 5` · `give special 2` · `give ticket 3` | Booster, Spezial-Booster, Tickets |
| `slot` | Liste der Ergebnisse; `slot ticket` / `code25` / `code15` / `code10` / `brand` / `pack` / `coins` / `small` / `miss` erzwingt das Ergebnis jedes Spins, `slot zufall` hebt es auf |
| `packticket an` / `aus` | normale Booster enthalten immer ein Ticket |
| `golden test` | **jedes Pack enthält ein Golden Ticket** (100 %, beide Pack-Arten, Kontingent 99) |
| `golden on` / `off` | Hauptschalter |
| `golden chance first 25` | Chance je Pack-Art in % (`first` oder `premium`) |
| `golden max 5` · `golden player 1` | Kontingent · Limit je Spieler (0 = unbegrenzt) |
| `golden from 2026-12-24T18:00` · `golden until …` · `golden from -` | Zeitfenster setzen / entfernen |
| `golden status` | zeigt, ob gerade gedroppt wird und warum nicht |
| `golden give` | ein Golden Ticket direkt vergeben |
| `golden reset` | alles zurück auf Standard (aus, Kontingent 0, eigene Golden Tickets gelöscht) |

Ablauf Demo: `golden test` → `give pack 3` → Booster öffnen → Golden Ticket (goldene Karte „GOLDEN TICKET · T-SHIRT“). Slot: `give coins 1000` → Slotmaschine öffnen → `slot ticket` → Spin.

## Grenzen (ehrlich)
- Coins kennt der Server nicht (sie liegen im Spielstand). Deshalb begrenzt er statt zu prüfen: `slot_spins_per_day` (60), `pack_bonus_per_day` (40), `tickets_per_day` (5); ein Ticket-Gewinn über der Tagesgrenze wird zum Trostpreis (150 Coins).
- Das Spiel ruft die Serverfunktionen (`spin_slots`, `pack_bonus`, `open_special`, …) noch nicht auf; bis zur Anbindung läuft alles lokal (Demo). Die Anbindung ist der nächste Schritt der Anti-Cheat-Architektur (siehe `docs/SECURITY-AUDIT.md`).
- Konten sind die größte Hintertür: Limits gelten je Konto. Auszahlungen bleiben deshalb an die manuelle Freigabe gebunden.
