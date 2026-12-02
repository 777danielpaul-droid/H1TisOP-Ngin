-- Win-System (01.12.2026): Slotmaschine kostet Coins statt Tickets (Hauptgewinn = Ticket, dazu 10/15/25-%-Codes + Brand-Rewards),
-- Tickets sind nicht mehr kaufbar, Zusatz-Drops in Boostern (normales Ticket extrem selten, GOLDEN TICKET = direkt ein T-Shirt) mit Steuerung durch den Betreiber.
-- Baut auf 20261130010000_rewards.sql auf und ist idempotent. Die Zahlen entsprechen src/core/loot.js (SLOT_OUTCOMES, BRAND_REWARDS, PACK_TICKET, DAILY);
-- tests/sql-rewards.test.mjs gleicht beides ab. Änderungen im Betrieb nur über admin_set_config(). Golden Ticket: admin_set_config('golden', ...) und admin_golden().

-- ---------------------------------------------------------------- Codes: Art (Rabatt / Brand-Reward / Golden Ticket)
alter table public.discount_codes add column if not exists kind text not null default 'discount';
alter table public.discount_codes add column if not exists label text;
alter table public.discount_codes drop constraint if exists discount_codes_code_check;
alter table public.discount_codes drop constraint if exists discount_codes_percent_check;
alter table public.discount_codes drop constraint if exists discount_codes_kind_check;
alter table public.discount_codes drop constraint if exists discount_codes_shape_check;
alter table public.discount_codes add constraint discount_codes_kind_check check (kind in ('discount', 'brand', 'golden'));
alter table public.discount_codes add constraint discount_codes_percent_check check (percent between 0 and 50);
alter table public.discount_codes add constraint discount_codes_shape_check check (
     (kind = 'discount' and percent between 1 and 50 and code ~ '^KAWAII[0-9]{1,2}-[A-Z0-9]{6}$')
  or (kind = 'brand'    and percent = 0 and code ~ '^[A-Z]{3,12}-[A-Z0-9]{6}$' and code !~ '^(GOLD|KAWAII)-')
  or (kind = 'golden'   and percent = 0 and code ~ '^GOLD-[A-Z0-9]{6}$'));

-- ---------------------------------------------------------------- Konfiguration
delete from public.reward_config where key in ('slot_weights', 'slot_prizes', 'buy_ticket_per_day');   -- Slot ohne Ticket-Einsatz, kein Ticket-Kauf mehr
update public.reward_config set value = jsonb_set(value, '{ticketChance}', '0.1') where key = 'daily' and (value ->> 'ticketChance')::numeric = 0.3;   -- Tickets sind jetzt Gewinne mit Wert: seltener (nur der alte Standardwert wird angepasst)
insert into public.reward_config (key, value) values
  ('slot_cost',          '100'),
  ('slot_spins_per_day', '60'),     -- Coins kann der Server nicht prüfen: darum höchstens so viele Spins pro Tag und Konto
  ('slot_outcomes',      '[{"kind":"ticket","w":20,"sym":"tiger","prize":{"tickets":1}},{"kind":"code25","w":5,"sym":"anubis","prize":{"percent":25}},{"kind":"code15","w":15,"sym":"kitsune","prize":{"percent":15}},{"kind":"code10","w":40,"sym":"st3g0","prize":{"percent":10}},{"kind":"brand","w":30,"sym":"rabe","prize":{"brand":1}},{"kind":"pack","w":100,"prize":{"packs":1}},{"kind":"coins","w":60,"prize":{"coins":150}},{"kind":"small","w":150,"prize":{"coins":50}},{"kind":"miss","w":580,"prize":{}}]'),
  ('brand_rewards',      '[{"id":"ship","label":"GRATIS-VERSAND","prefix":"SHIP"},{"id":"sticker","label":"STICKER-SET","prefix":"STICKER"}]'),
  ('pack_ticket_chance', '{"first":0.005,"premium":0}'),   -- normales Ticket zusätzlich in Boostern (je geöffnetem Pack); Spezialpacks haben ihre Tickets über daily.ticketChance
  ('pack_bonus_per_day', '40'),     -- höchstens so viele Zusatz-Würfe (pack_bonus) pro Tag und Konto
  ('golden',             '{"active":false,"editions":{"first":0,"premium":0},"from":"","until":"","maxTotal":0,"perPlayer":1}')   -- Golden Ticket: ALLES AUS, Kontingent 0
on conflict (key) do nothing;

-- ---------------------------------------------------------------- interne Helfer
-- Code erzeugen und eintragen (eindeutig, Server-Zufall)
create or replace function public.rw_issue_code(uid uuid, p_prefix text, pct integer, p_tx uuid, k text, lbl text, st text) returns text language plpgsql volatile security definer set search_path = '' as $$
declare c text; i integer; tries integer := 0; alpha constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  loop
    c := p_prefix || '-';
    for i in 1 .. 6 loop c := c || substr(alpha, public.rnd_int(32) + 1, 1); end loop;
    begin
      insert into public.discount_codes (code, user_id, percent, tx, status, kind, label) values (c, uid, pct, p_tx, st, k, lbl);
      return c;
    exception when unique_violation then tries := tries + 1; if tries > 20 then raise exception 'code_space' using errcode = 'P0001'; end if;
    end;
  end loop;
end; $$;

-- Golden-Ticket-Lage: open = darf gerade droppen; why = Grund (off / not_started / expired / stock_empty / player_limit); issued = vergeben (void zählt nicht); mine = Golden Tickets dieses Spielers
create or replace function public.rw_golden_state(uid uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare gc jsonb := public.rw_cfg('golden'); issued integer; mine integer := 0; mx integer := coalesce((gc ->> 'maxTotal')::integer, 0); pp integer := coalesce((gc ->> 'perPlayer')::integer, 0); why text := '';
begin
  select count(*) into issued from public.discount_codes where kind = 'golden' and status <> 'void';
  if uid is not null then select count(*) into mine from public.discount_codes where kind = 'golden' and status <> 'void' and user_id = uid; end if;
  if not coalesce((gc ->> 'active')::boolean, false) then why := 'off';
  elsif coalesce(gc ->> 'from', '') <> '' and now() < ((gc ->> 'from')::timestamp at time zone 'Europe/Berlin') then why := 'not_started';
  elsif coalesce(gc ->> 'until', '') <> '' and now() > ((gc ->> 'until')::timestamp at time zone 'Europe/Berlin') then why := 'expired';
  elsif issued >= mx then why := 'stock_empty';
  elsif pp > 0 and mine >= pp then why := 'player_limit'; end if;
  return jsonb_build_object('open', why = '', 'why', why, 'issued', issued, 'mine', mine);
end; $$;

-- ---------------------------------------------------------------- Öffentliche Funktionen
drop function if exists public.buy_ticket(uuid);   -- Tickets gibt es nicht mehr im Shop

create or replace function public.reward_state() returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); w public.reward_wallet%rowtype;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into w from public.reward_wallet where user_id = uid;
  return jsonb_build_object('ok', true, 'tickets', coalesce(w.tickets, 0), 'specials', coalesce(jsonb_array_length(w.specials), 0), 'held', coalesce(w.held, false), 'rolled_today', coalesce(w.last_roll = public.rw_day(), false),
    'tickets_left_today', greatest(0, coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5) - public.rw_tickets_today(uid)),
    'slot_cost', coalesce((public.rw_cfg('slot_cost'))::text::integer, 100),
    'spins_left_today', greatest(0, coalesce((public.rw_cfg('slot_spins_per_day'))::text::integer, 60) - (select count(*) from public.reward_ledger where user_id = uid and kind = 'spin_slots' and delta ? 'spin' and (created_at at time zone 'Europe/Berlin')::date = public.rw_day())),
    'codes', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'percent', percent, 'kind', kind, 'label', label, 'status', status) order by created_at) from public.discount_codes where user_id = uid), '[]'::jsonb));
end; $$;

-- Slotmaschine: kostet SLOT_COST Coins (die zieht das Spiel selbst ab – der Server kann Coins nicht prüfen, darum slot_spins_per_day und die Ticket-Tagesgrenze).
-- Ergebnis, Walzen, Brand-Reward und Code würfelt der Server. Ticket-Gewinn kommt ins Server-Guthaben (Tagesgrenze: bei Überschreitung Trostpreis in Coins). Packs/Coins schreibt das Spiel lokal gut.
create or replace function public.spin_slots(p_tx uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; outs jsonb := public.rw_cfg('slot_outcomes'); wt integer[]; o jsonb; kd text; prize jsonb; sy text[]; reels text[] := '{}'; s text; t text;
  tk integer; pk integer; co integer; pct integer; capped boolean := false; code text; lbl text; bid text; br jsonb; brs jsonb := public.rw_cfg('brand_rewards'); spins integer; res jsonb; d jsonb;
  lim integer := coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5);
begin
  g := public.rw_gate(uid, p_tx, 'spin_slots'); if g is not null then return g; end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  select count(*) into spins from public.reward_ledger where user_id = uid and kind = 'spin_slots' and delta ? 'spin' and (created_at at time zone 'Europe/Berlin')::date = public.rw_day();
  if spins >= coalesce((public.rw_cfg('slot_spins_per_day'))::text::integer, 60) then
    perform public.rw_event(uid, 'spin_cap', 1, '{}');
    return public.rw_done(uid, p_tx, 'spin_slots', '{}', jsonb_build_object('ok', false, 'reason', 'daily_cap'));
  end if;
  select array_agg((e.value ->> 'w')::integer order by e.ordinality) into wt from jsonb_array_elements(outs) with ordinality as e(value, ordinality);
  o := outs -> (public.rnd_pick(wt) - 1);
  kd := o ->> 'kind'; prize := coalesce(o -> 'prize', '{}'::jsonb);
  select array_agg(value) into sy from jsonb_array_elements_text(public.rw_cfg('slot_symbols'));
  if o ? 'sym' then reels := array[o ->> 'sym', o ->> 'sym', o ->> 'sym'];
  elsif kd = 'miss' then   -- drei verschiedene Symbole
    while coalesce(array_length(reels, 1), 0) < 3 loop s := sy[public.rnd_int(array_length(sy, 1)) + 1]; if not (s = any(reels)) then reels := reels || s; end if; end loop;
  else   -- Paar: zwei gleiche (nie H!T) + ein anderes an zufälliger Stelle
    loop s := sy[public.rnd_int(array_length(sy, 1)) + 1]; exit when s <> 'tiger'; end loop;
    loop t := sy[public.rnd_int(array_length(sy, 1)) + 1]; exit when t <> s; end loop;
    reels := array[s, s, s]; reels[public.rnd_int(3) + 1] := t;
  end if;
  tk := coalesce((prize ->> 'tickets')::integer, 0); pk := coalesce((prize ->> 'packs')::integer, 0); co := coalesce((prize ->> 'coins')::integer, 0); pct := coalesce((prize ->> 'percent')::integer, 0);
  if tk > 0 and (public.rw_tickets_today(uid) + tk > lim or w.tickets + tk > 1000) then   -- Tagesgrenze für Tickets erreicht: Trostpreis statt Ticket
    capped := true; tk := 0;
    co := co + coalesce((select (e.value -> 'prize' ->> 'coins')::integer from jsonb_array_elements(outs) e where e.value ->> 'kind' = 'coins' limit 1), 150);
    perform public.rw_event(uid, 'ticket_cap', 1, jsonb_build_object('rpc', 'spin_slots'));
  end if;
  if pct > 0 then code := public.rw_issue_code(uid, 'KAWAII' || pct, pct, p_tx, 'discount', null, 'issued');
  elsif coalesce((prize ->> 'brand')::integer, 0) = 1 then
    br := brs -> public.rnd_int(jsonb_array_length(brs)); bid := br ->> 'id'; lbl := br ->> 'label';
    code := public.rw_issue_code(uid, br ->> 'prefix', 0, p_tx, 'brand', lbl, 'issued');
  end if;
  update public.reward_wallet set tickets = tickets + tk, updated_at = now() where user_id = uid;
  res := jsonb_build_object('ok', true, 'reels', to_jsonb(reels), 'kind', kd, 'cost', coalesce((public.rw_cfg('slot_cost'))::text::integer, 100), 'capped', capped, 'tickets', w.tickets + tk,
    'prize', jsonb_build_object('tickets', tk, 'packs', pk, 'coins', co, 'percent', pct, 'brand', bid, 'label', lbl, 'code', code));
  d := jsonb_build_object('spin', 1, 'kind', kd, 'code', code); if tk > 0 then d := d || jsonb_build_object('tickets', tk); end if;
  return public.rw_done(uid, p_tx, 'spin_slots', d, res);
end; $$;

-- Zusatz-Drops beim Öffnen eines Boosters: extrem seltenes normales Ticket (nur normale Packs) und GOLDEN TICKET (direkt ein T-Shirt, keine Verlosung).
-- Golden Ticket nur, wenn der Betreiber es erlaubt (golden: Schalter, Pack-Art + Chance, Zeitfenster in Berliner Zeit, Kontingent, Limit je Spieler).
-- Es entsteht sofort ein Gewinnanspruch (prize_claims, 'pending') – die Auszahlung gibt ein Administrator frei. Kontingent wird unter einer globalen Sperre gezählt (kein Überziehen bei gleichzeitigen Aufrufen).
create or replace function public.pack_bonus(p_tx uuid, p_edition text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; gc jsonb := public.rw_cfg('golden'); st jsonb; calls integer; pt numeric; ch numeric; hit_t boolean := false; code text; cid uuid; res jsonb; d jsonb;
  lim integer := coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5);
begin
  g := public.rw_gate(uid, p_tx, 'pack_bonus'); if g is not null then return g; end if;
  if p_edition is null or p_edition not in ('first', 'premium') then
    perform public.rw_event(uid, 'bad_input', 2, jsonb_build_object('rpc', 'pack_bonus'));
    return public.rw_done(uid, p_tx, 'pack_bonus', '{}', jsonb_build_object('ok', false, 'reason', 'bad_input'));
  end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  select count(*) into calls from public.reward_ledger where user_id = uid and kind = 'pack_bonus' and delta ? 'bonus' and (created_at at time zone 'Europe/Berlin')::date = public.rw_day();
  if calls >= coalesce((public.rw_cfg('pack_bonus_per_day'))::text::integer, 40) then
    perform public.rw_event(uid, 'bonus_cap', 1, '{}');
    return public.rw_done(uid, p_tx, 'pack_bonus', '{}', jsonb_build_object('ok', false, 'reason', 'daily_cap'));
  end if;
  pt := coalesce((public.rw_cfg('pack_ticket_chance') ->> p_edition)::numeric, 0);   -- normales Ticket
  if pt > 0 and public.rnd_int(1000000) < round(pt * 1000000) and public.rw_tickets_today(uid) + 1 <= lim and w.tickets + 1 <= 1000 then hit_t := true; end if;
  perform pg_advisory_xact_lock(hashtextextended('golden_stock', 0));   -- Golden Ticket: Kontingent atomar zählen
  st := public.rw_golden_state(uid);
  ch := coalesce((gc -> 'editions' ->> p_edition)::numeric, 0);
  if (st ->> 'open')::boolean and ch > 0 and public.rnd_int(1000000) < round(ch * 1000000) then
    code := public.rw_issue_code(uid, 'GOLD', 0, p_tx, 'golden', 'GOLDEN TICKET · T-SHIRT', 'claimed');
    insert into public.prize_claims (user_id, code) values (uid, code) returning id into cid;
    perform public.rw_event(uid, 'golden_issued', 0, jsonb_build_object('code', code, 'edition', p_edition, 'claim', cid));
  end if;
  if hit_t then update public.reward_wallet set tickets = tickets + 1, updated_at = now() where user_id = uid; end if;
  res := jsonb_build_object('ok', true, 'ticket', hit_t, 'golden', code, 'tickets', w.tickets + case when hit_t then 1 else 0 end);
  d := jsonb_build_object('bonus', 1, 'edition', p_edition); if hit_t then d := d || jsonb_build_object('tickets', 1); end if; if code is not null then d := d || jsonb_build_object('golden', code); end if;
  return public.rw_done(uid, p_tx, 'pack_bonus', d, res);
end; $$;

-- Für den Shop: Code gültig? Rabatt/Brand-Reward sofort (Rabatt ab claim_min_percent erst nach Freigabe), Golden Ticket nur nach Freigabe. Keine Angaben zum Besitzer.
create or replace function public.check_code(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare dc public.discount_codes%rowtype; mn integer := coalesce((public.rw_cfg('claim_min_percent'))::text::integer, 20);
begin
  select * into dc from public.discount_codes where code = upper(coalesce(p_code, ''));
  if not found or not ((dc.status = 'issued' and dc.percent < mn) or dc.status = 'approved') then return jsonb_build_object('valid', false); end if;
  return jsonb_build_object('valid', true, 'percent', dc.percent, 'kind', dc.kind, 'label', dc.label);
end; $$;

-- ---------------------------------------------------------------- Administrator
create or replace function public.admin_claims(p_status text default 'pending') returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  return jsonb_build_object('ok', true, 'claims', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'user', c.user_id, 'code', c.code, 'percent', d.percent, 'kind', d.kind, 'status', c.status, 'requested_at', c.requested_at, 'decided_by', c.decided_by, 'decided_at', c.decided_at, 'note', c.note) order by c.requested_at)
    from public.prize_claims c join public.discount_codes d on d.code = c.code where p_status is null or c.status = p_status), '[]'::jsonb));
end; $$;

-- Golden-Ticket-Übersicht: Einstellungen, aktuelle Lage (open/why, vergeben) und die letzten 50 Golden Tickets
create or replace function public.admin_golden() returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  return jsonb_build_object('ok', true, 'config', public.rw_cfg('golden'), 'state', public.rw_golden_state(null),
    'codes', coalesce((select jsonb_agg(jsonb_build_object('code', q.code, 'user', q.user_id, 'status', q.status, 'created_at', q.created_at) order by q.created_at desc) from (select * from public.discount_codes where kind = 'golden' order by created_at desc limit 50) q), '[]'::jsonb));
end; $$;

create or replace function public.admin_set_config(p_key text, p_value jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate(); n numeric; s numeric; ch jsonb;
begin
  if g is not null then return g; end if;
  if not exists (select 1 from public.reward_config where key = p_key) then return jsonb_build_object('ok', false, 'reason', 'unknown_key'); end if;
  begin   -- jede Prüfung, die an falschen Typen scheitert (SQL wertet OR nicht der Reihe nach aus), gilt als ungültige Eingabe
  if p_key in ('tickets_per_day', 'claim_min_percent', 'risk_hold', 'rate_per_min', 'slot_cost', 'slot_spins_per_day', 'pack_bonus_per_day') then
    if jsonb_typeof(p_value) <> 'number' or (p_value #>> '{}')::numeric < 0 or (p_value #>> '{}')::numeric > 1000 or (p_value #>> '{}')::numeric <> trunc((p_value #>> '{}')::numeric) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    if p_key = 'slot_cost' and (p_value #>> '{}')::numeric < 1 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'boss_ticket_chance' then
    if jsonb_typeof(p_value) <> 'number' or (p_value #>> '{}')::numeric not between 0 and 1 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'daily' then
    if jsonb_typeof(p_value) <> 'object' or (p_value ->> 'chance')::numeric not between 0 and 1 or (p_value ->> 'ticketChance')::numeric not between 0 and 1 or (p_value ->> 'slots')::integer not between 1 and 6
       or (p_value ->> 'coinMin')::integer < 0 or (p_value ->> 'coinMax')::integer < (p_value ->> 'coinMin')::integer or (p_value ->> 'coinMax')::integer > 100000 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'slot_outcomes' then   -- Gewichte in Promille (Summe 1000), je Ergebnis eine eindeutige Art, begrenzte Gewinne, Symbol (falls angegeben) aus slot_symbols
    if jsonb_typeof(p_value) <> 'array' or jsonb_array_length(p_value) not between 2 and 20 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    if exists (select 1 from jsonb_array_elements(p_value) e where jsonb_typeof(e) <> 'object' or not coalesce((e ->> 'kind') ~ '^[a-z0-9]{1,16}$', false) or not coalesce((e ->> 'w') ~ '^[0-9]{1,4}$', false) or coalesce(jsonb_typeof(e -> 'prize'), '') <> 'object'
         or coalesce((e -> 'prize' ->> 'tickets')::integer, 0) not between 0 and 5 or coalesce((e -> 'prize' ->> 'packs')::integer, 0) not between 0 and 10 or coalesce((e -> 'prize' ->> 'coins')::integer, 0) not between 0 and 5000
         or coalesce((e -> 'prize' ->> 'percent')::integer, 0) not between 0 and 50 or coalesce((e -> 'prize' ->> 'brand')::integer, 0) not between 0 and 1
         or ((e ? 'sym') and not (public.rw_cfg('slot_symbols') ? (e ->> 'sym')))) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    select sum((e ->> 'w')::integer), count(distinct e ->> 'kind') into s, n from jsonb_array_elements(p_value) e;
    if s <> 1000 or n <> jsonb_array_length(p_value) or not exists (select 1 from jsonb_array_elements(p_value) e where e ->> 'kind' = 'miss') then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'brand_rewards' then   -- Präfix: 3-12 Großbuchstaben, nicht GOLD/KAWAII
    if jsonb_typeof(p_value) <> 'array' or jsonb_array_length(p_value) not between 1 and 10 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    if exists (select 1 from jsonb_array_elements(p_value) e where jsonb_typeof(e) <> 'object' or not coalesce((e ->> 'id') ~ '^[a-z0-9]{1,16}$', false) or not coalesce(length(e ->> 'label') between 1 and 24, false)
         or not coalesce((e ->> 'prefix') ~ '^[A-Z]{3,12}$', false) or (e ->> 'prefix') in ('GOLD', 'KAWAII')) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    if (select count(distinct e ->> 'id') from jsonb_array_elements(p_value) e) <> jsonb_array_length(p_value) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'pack_ticket_chance' then
    if not coalesce(jsonb_typeof(p_value) = 'object' and (p_value ->> 'first')::numeric between 0 and 0.2 and (p_value ->> 'premium')::numeric between 0 and 0.2, false) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'golden' then   -- Schalter, Chance je Pack-Art, Zeitfenster (Berliner Zeit, '' = ohne Grenze), Kontingent, Limit je Spieler
    if not coalesce(jsonb_typeof(p_value) = 'object' and (p_value - array['active', 'editions', 'from', 'until', 'maxTotal', 'perPlayer']) = '{}'::jsonb
       and jsonb_typeof(p_value -> 'active') = 'boolean' and jsonb_typeof(p_value -> 'editions') = 'object' and ((p_value -> 'editions') - array['first', 'premium']) = '{}'::jsonb
       and (p_value -> 'editions' ->> 'first')::numeric between 0 and 1 and (p_value -> 'editions' ->> 'premium')::numeric between 0 and 1
       and jsonb_typeof(p_value -> 'maxTotal') = 'number' and (p_value ->> 'maxTotal')::numeric between 0 and 99999 and (p_value ->> 'maxTotal')::numeric = trunc((p_value ->> 'maxTotal')::numeric)
       and jsonb_typeof(p_value -> 'perPlayer') = 'number' and (p_value ->> 'perPlayer')::numeric between 0 and 999 and (p_value ->> 'perPlayer')::numeric = trunc((p_value ->> 'perPlayer')::numeric)
       and jsonb_typeof(p_value -> 'from') = 'string' and jsonb_typeof(p_value -> 'until') = 'string', false) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    if (p_value ->> 'from') <> '' then perform (p_value ->> 'from')::timestamp; end if;
    if (p_value ->> 'until') <> '' then perform (p_value ->> 'until')::timestamp; end if;
  else
    return jsonb_build_object('ok', false, 'reason', 'readonly');
  end if;
  exception when others then return jsonb_build_object('ok', false, 'reason', 'invalid');
  end;
  update public.reward_config set value = p_value, updated_at = now(), updated_by = auth.uid() where key = p_key;
  perform public.rw_event(auth.uid(), 'config_changed', 0, jsonb_build_object('key', p_key) || case when p_key = 'golden' then jsonb_build_object('value', p_value) else '{}'::jsonb end);   -- Golden-Änderungen samt Wert protokolliert
  return jsonb_build_object('ok', true);
end; $$;

-- ---------------------------------------------------------------- Rechte
do $$ declare f text; begin
  foreach f in array array['rw_issue_code(uuid,text,integer,uuid,text,text,text)', 'rw_golden_state(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['reward_state()', 'spin_slots(uuid)', 'pack_bonus(uuid,text)', 'admin_claims(text)', 'admin_golden()', 'admin_set_config(text,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke all on function public.check_code(text) from public;
  grant execute on function public.check_code(text) to anon, authenticated;
end $$;
