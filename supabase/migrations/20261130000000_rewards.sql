
-- H!TisOP: Reward Engine (Gewinnsystem auf dem Server). Idempotent: beliebig oft ausführbar.
-- Alles, was Wert hat (Tickets, Slotmaschine, Rabattcodes, Gewinnansprüche), wird NUR hier vergeben – der Browser kann nichts erzeugen, nur anfragen:
--   * Zufall auf dem Server (gen_random_uuid() = kryptografisch sicherer Zufall des Datenbankservers; Gewichte stehen in reward_config)
--   * jede Anfrage trägt eine Transaktions-ID (p_tx): dieselbe ID liefert dasselbe Ergebnis (idempotent, kein doppeltes Auszahlen), eine ID für eine andere Aktion gilt als Manipulationsversuch
--   * pro Spieler seriell (Advisory-Lock) und atomar (eine Datenbank-Transaktion); Rechte nur über die Funktionen unten, Tabellen sind für Clients unsichtbar
--   * Limits: höchstens tickets_per_day Tickets pro Tag (Berliner Tag), Käufe/Boss-Tickets begrenzt, Anfragen pro Minute begrenzt
--   * Hauptgewinne (Rabatt >= claim_min_percent) brauchen einen Gewinnanspruch (prize_claims) und die manuelle Freigabe eines Administrators; Freigabe wird protokolliert
--   * security_events = Protokoll (nur anhängen); Risikopunkte -> bei Überschreitung werden Belohnungen zurückgehalten (held) und ein Administrator prüft; es wird nie automatisch gesperrt
-- Der Browser ruft diese Funktionen über /rest/v1/rpc/<name> auf (src/core/cloud.js, folgt in der Client-Anbindung).

-- ---------------------------------------------------------------- Tabellen
create table if not exists public.admin_users (user_id uuid primary key references auth.users (id) on delete cascade, created_at timestamptz not null default now());
create table if not exists public.reward_config (key text primary key, value jsonb not null, updated_at timestamptz not null default now(), updated_by uuid);
create table if not exists public.reward_wallet (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  tickets     integer not null default 0 check (tickets between 0 and 1000),
  specials    jsonb not null default '[]'::jsonb,        -- ungeöffnete Spezialpacks; Inhalt steht schon beim Tageswurf fest
  last_roll   date,                                      -- Berliner Tag des letzten Tageswurfs
  held        boolean not null default false,            -- Belohnungen zurückgehalten (Administratorprüfung)
  held_reason text,
  updated_at  timestamptz not null default now()
);
create table if not exists public.reward_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  tx uuid not null, kind text not null,
  delta jsonb not null default '{}'::jsonb, result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (user_id, tx)
);
create index if not exists reward_ledger_user_idx on public.reward_ledger (user_id, created_at desc);
create index if not exists reward_ledger_kind_idx on public.reward_ledger (kind, created_at desc);
create table if not exists public.discount_codes (
  code text primary key check (code ~ '^KAWAII[0-9]{1,2}-[A-Z0-9]{6}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  percent integer not null check (percent between 1 and 50),
  tx uuid not null,
  status text not null default 'issued' check (status in ('issued', 'claimed', 'approved', 'redeemed', 'void')),
  created_at timestamptz not null default now(), redeemed_at timestamptz
);
create index if not exists discount_codes_user_idx on public.discount_codes (user_id, created_at desc);
create table if not exists public.prize_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  code text not null unique references public.discount_codes (code),   -- ein Gewinn kann nur einmal beansprucht werden
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'paid')),
  requested_at timestamptz not null default now(), decided_by uuid, decided_at timestamptz, note text
);
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), user_id uuid, kind text not null, severity integer not null default 1, detail jsonb not null default '{}'::jsonb
);
create index if not exists security_events_at_idx on public.security_events (at desc);
create index if not exists security_events_user_idx on public.security_events (user_id, at desc);
create table if not exists public.rate_counters (user_id uuid not null, kind text not null, win_start timestamptz not null default now(), n integer not null default 0, primary key (user_id, kind));

do $$ declare t text; begin
  foreach t in array array['admin_users','reward_config','reward_wallet','reward_ledger','discount_codes','prize_claims','security_events','rate_counters'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- Protokolle sind nur zum Anhängen: Ändern ist verboten (Löschen nur durch Kontolöschung/Eigentümer)
create or replace function public.rw_append_only() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'append_only: % darf nicht geändert werden', tg_table_name using errcode = 'P0001'; end; $$;
revoke all on function public.rw_append_only() from public, anon, authenticated;
drop trigger if exists reward_ledger_append_only on public.reward_ledger;
create trigger reward_ledger_append_only before update on public.reward_ledger for each row execute function public.rw_append_only();
drop trigger if exists security_events_append_only on public.security_events;
create trigger security_events_append_only before update on public.security_events for each row execute function public.rw_append_only();

-- Standardwerte (zu den Zahlen in src/core/loot.js; tests/sql-rewards.test.mjs gleicht sie ab). Änderungen nur über admin_set_config()
insert into public.reward_config (key, value) values
  ('daily',              '{"chance":0.5,"slots":3,"ticketChance":0.3,"coinMin":60,"coinMax":140}'),
  ('tickets_per_day',    '5'),
  ('buy_ticket_per_day', '2'),
  ('boss_ticket_chance', '0.5'),
  ('slot_symbols',       '["tiger","st3g0","kitsune","anubis","rabe"]'),
  ('slot_weights',       '[8,24,24,22,22]'),
  ('slot_prizes',        '{"jackpot":{"packs":5,"coins":600,"percent":25},"triple":{"packs":1,"coins":150,"percent":{"st3g0":10,"kitsune":10,"anubis":15,"rabe":15},"default":10},"near_tiger":{"packs":1,"coins":60},"near_rabe":{"coins":40,"percent":5},"pair":{"coins":25},"miss":{"coins":5}}'),
  ('claim_min_percent',  '20'),
  ('risk_hold',          '40'),
  ('rate_per_min',       '30')
on conflict (key) do nothing;

-- ---------------------------------------------------------------- interne Helfer (kein Zugriff für Clients)
create or replace function public.rw_cfg(k text) returns jsonb language sql stable set search_path = '' as $$ select value from public.reward_config where key = k $$;
create or replace function public.rw_day() returns date language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Berlin')::date $$;
-- gleichverteilte Ganzzahl 0..n-1 aus 32 zufälligen Bits (Rejection Sampling gegen Modulo-Verzerrung)
create or replace function public.rnd_int(n integer) returns integer language plpgsql volatile set search_path = '' as $$
declare lim bigint; v bigint;
begin
  if n is null or n < 1 or n > 1000000 then raise exception 'rnd_int: ungültig' using errcode = 'P0001'; end if;
  lim := 4294967296 - (4294967296 % n);
  loop
    v := ('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint;   -- die ersten 32 Bit einer UUID v4 sind vollständig zufällig
    exit when v < lim;
  end loop;
  return (v % n)::integer;
end; $$;
create or replace function public.rnd_pick(w integer[]) returns integer language plpgsql volatile set search_path = '' as $$
declare total integer := 0; x integer; acc integer := 0; i integer;
begin
  for i in 1 .. coalesce(array_length(w, 1), 0) loop total := total + w[i]; end loop;
  x := public.rnd_int(total);
  for i in 1 .. array_length(w, 1) loop acc := acc + w[i]; if x < acc then return i; end if; end loop;
  return array_length(w, 1);
end; $$;
create or replace function public.rw_is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;

-- Ereignis protokollieren; Risikopunkte der letzten 24 h >= risk_hold -> Belohnungen zurückhalten + Prüf-Ereignis (nie automatisch sperren)
create or replace function public.rw_event(uid uuid, k text, sev integer, d jsonb default '{}'::jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare risk integer; lim integer := coalesce((public.rw_cfg('risk_hold'))::text::integer, 40);
begin
  insert into public.security_events (user_id, kind, severity, detail) values (uid, k, sev, d);
  if uid is not null and sev > 0 then
    select coalesce(sum(severity), 0) into risk from public.security_events where user_id = uid and at > now() - interval '24 hours' and kind <> 'review_needed';
    if risk >= lim then
      update public.reward_wallet set held = true, held_reason = 'risk ' || risk, updated_at = now() where user_id = uid and not held;
      if found then insert into public.security_events (user_id, kind, severity, detail) values (uid, 'review_needed', 0, jsonb_build_object('risk', risk)); end if;
    end if;
  end if;
end; $$;

create or replace function public.rw_rate(uid uuid, k text, mx integer, secs integer) returns boolean language plpgsql security definer set search_path = '' as $$
declare c integer;
begin
  insert into public.rate_counters as r (user_id, kind, win_start, n) values (uid, k, now(), 1)
  on conflict (user_id, kind) do update
    set win_start = case when r.win_start < now() - make_interval(secs => secs) then now() else r.win_start end,
        n = case when r.win_start < now() - make_interval(secs => secs) then 1 else r.n + 1 end
  returning n into c;
  return c <= mx;
end; $$;

-- Eingang jeder Belohnungs-Anfrage: angemeldet? Transaktions-ID? Anfragen pro Minute? schon bekannt (idempotent)? zurückgehalten?  Rückgabe: fertige Antwort oder null = weitermachen
create or replace function public.rw_gate(uid uuid, p_tx uuid, k text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare old public.reward_ledger%rowtype; w public.reward_wallet%rowtype;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if p_tx is null then return jsonb_build_object('ok', false, 'reason', 'no_tx'); end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if not public.rw_rate(uid, 'rpc', coalesce((public.rw_cfg('rate_per_min'))::text::integer, 30), 60) then
    perform public.rw_event(uid, 'rate_limit', 2, jsonb_build_object('rpc', k));
    return jsonb_build_object('ok', false, 'reason', 'rate');
  end if;
  select * into old from public.reward_ledger where user_id = uid and tx = p_tx;
  if found then
    if old.kind <> k then perform public.rw_event(uid, 'tx_reuse', 4, jsonb_build_object('tx', p_tx, 'was', old.kind, 'now', k)); return jsonb_build_object('ok', false, 'reason', 'tx_reuse'); end if;
    return old.result || jsonb_build_object('replayed', true);
  end if;
  insert into public.reward_wallet (user_id) values (uid) on conflict (user_id) do nothing;
  select * into w from public.reward_wallet where user_id = uid;
  if w.held then return jsonb_build_object('ok', false, 'reason', 'held'); end if;
  return null;
end; $$;

create or replace function public.rw_done(uid uuid, p_tx uuid, k text, d jsonb, res jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  insert into public.reward_ledger (user_id, tx, kind, delta, result) values (uid, p_tx, k, d, res);
  update public.reward_wallet set updated_at = now() where user_id = uid;
  return res;
end; $$;

-- Tickets heute (Berliner Tag) laut Protokoll und Gutschrift unter Beachtung der Tagesgrenze: gibt die tatsächlich gutgeschriebene Zahl zurück
create or replace function public.rw_tickets_today(uid uuid) returns integer language sql stable security definer set search_path = '' as $$
  select coalesce(sum((delta ->> 'tickets')::integer), 0)::integer from public.reward_ledger
   where user_id = uid and (created_at at time zone 'Europe/Berlin')::date = public.rw_day() and delta ? 'tickets' and (delta ->> 'tickets')::integer > 0 $$;

do $$ declare f text; begin
  foreach f in array array['rw_cfg(text)','rw_day()','rnd_int(integer)','rnd_pick(integer[])','rw_event(uuid,text,integer,jsonb)','rw_rate(uuid,text,integer,integer)','rw_gate(uuid,uuid,text)','rw_done(uuid,uuid,text,jsonb,jsonb)','rw_tickets_today(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------------- Öffentliche Funktionen (angemeldeter Spieler)
-- Stand abfragen (nur lesen)
create or replace function public.reward_state() returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); w public.reward_wallet%rowtype;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  select * into w from public.reward_wallet where user_id = uid;
  return jsonb_build_object('ok', true, 'tickets', coalesce(w.tickets, 0), 'specials', coalesce(jsonb_array_length(w.specials), 0), 'held', coalesce(w.held, false), 'rolled_today', coalesce(w.last_roll = public.rw_day(), false),
    'tickets_left_today', greatest(0, coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5) - public.rw_tickets_today(uid)),
    'codes', coalesce((select jsonb_agg(jsonb_build_object('code', code, 'percent', percent, 'status', status) order by created_at) from public.discount_codes where user_id = uid), '[]'::jsonb));
end; $$;

-- Tageswurf (einmal pro Berliner Tag): Treffer = Spezialpack; der Inhalt (Tickets/Coins) wird jetzt ausgewürfelt und liegt auf dem Server
create or replace function public.daily_roll(p_tx uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; c jsonb := public.rw_cfg('daily'); hit boolean := false; pack jsonb := '[]'::jsonb; i integer; res jsonb;
begin
  g := public.rw_gate(uid, p_tx, 'daily_roll'); if g is not null then return g; end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  if w.last_roll = public.rw_day() then
    res := jsonb_build_object('ok', false, 'reason', 'already');
    perform public.rw_event(uid, 'daily_repeat', 1, '{}');
    return public.rw_done(uid, p_tx, 'daily_roll', '{}', res);
  end if;
  hit := public.rnd_int(10000) < round((c ->> 'chance')::numeric * 10000);
  if hit then
    for i in 1 .. (c ->> 'slots')::integer loop
      pack := pack || jsonb_build_array(case when public.rnd_int(10000) < round((c ->> 'ticketChance')::numeric * 10000) then jsonb_build_object('type', 'ticket', 'n', 1)
        else jsonb_build_object('type', 'coins', 'n', (c ->> 'coinMin')::integer + public.rnd_int((c ->> 'coinMax')::integer - (c ->> 'coinMin')::integer + 1)) end);
    end loop;
    update public.reward_wallet set specials = specials || jsonb_build_array(pack), last_roll = public.rw_day(), updated_at = now() where user_id = uid;
  else
    update public.reward_wallet set last_roll = public.rw_day(), updated_at = now() where user_id = uid;
  end if;
  res := jsonb_build_object('ok', true, 'hit', hit, 'specials', coalesce(jsonb_array_length(w.specials), 0) + case when hit then 1 else 0 end);
  return public.rw_done(uid, p_tx, 'daily_roll', jsonb_build_object('hit', hit), res);
end; $$;

-- Spezialpack öffnen: Tickets werden gutgeschrieben (Tagesgrenze!), Coins nennt der Server dem Spiel; geht das wegen der Tagesgrenze nicht, bleibt das Pack ungeöffnet
create or replace function public.open_special(p_tx uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; pack jsonb; t integer := 0; coins integer := 0; r jsonb; lim integer := coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5); res jsonb;
begin
  g := public.rw_gate(uid, p_tx, 'open_special'); if g is not null then return g; end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  if coalesce(jsonb_array_length(w.specials), 0) = 0 then
    perform public.rw_event(uid, 'open_special_none', 2, '{}');
    return public.rw_done(uid, p_tx, 'open_special', '{}', jsonb_build_object('ok', false, 'reason', 'none'));
  end if;
  pack := w.specials -> 0;
  for r in select value from jsonb_array_elements(pack) loop
    if r ->> 'type' = 'ticket' then t := t + (r ->> 'n')::integer; else coins := coins + (r ->> 'n')::integer; end if;
  end loop;
  if public.rw_tickets_today(uid) + t > lim or w.tickets + t > 1000 then
    return jsonb_build_object('ok', false, 'reason', 'daily_cap');   -- nicht im Protokoll: Pack bleibt, später erneut versuchen
  end if;
  update public.reward_wallet set tickets = tickets + t, specials = specials - 0, updated_at = now() where user_id = uid;   -- jsonb - 0 = erstes Element der Liste entfernen
  res := jsonb_build_object('ok', true, 'pack', pack, 'tickets', t, 'coins', coins, 'tickets_total', w.tickets + t);
  return public.rw_done(uid, p_tx, 'open_special', jsonb_build_object('tickets', t, 'coins', coins), res);
end; $$;

-- Ticket kaufen (Coins zieht das Spiel selbst ab – der Server kann Coins nicht prüfen, darum: höchstens buy_ticket_per_day pro Tag und die Tagesgrenze für alle Tickets)
create or replace function public.buy_ticket(p_tx uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; bought integer; res jsonb;
begin
  g := public.rw_gate(uid, p_tx, 'buy_ticket'); if g is not null then return g; end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  select count(*) into bought from public.reward_ledger where user_id = uid and kind = 'buy_ticket' and (delta ->> 'tickets')::integer > 0 and (created_at at time zone 'Europe/Berlin')::date = public.rw_day();
  if bought >= coalesce((public.rw_cfg('buy_ticket_per_day'))::text::integer, 2) or public.rw_tickets_today(uid) + 1 > coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5) then
    perform public.rw_event(uid, 'ticket_cap', 1, jsonb_build_object('rpc', 'buy_ticket'));
    return public.rw_done(uid, p_tx, 'buy_ticket', jsonb_build_object('tickets', 0), jsonb_build_object('ok', false, 'reason', 'daily_cap'));
  end if;
  update public.reward_wallet set tickets = tickets + 1, updated_at = now() where user_id = uid;
  res := jsonb_build_object('ok', true, 'tickets', w.tickets + 1);
  return public.rw_done(uid, p_tx, 'buy_ticket', jsonb_build_object('tickets', 1), res);
end; $$;

-- Story-Boss besiegt: Chance auf 1 Ticket (Würfel auf dem Server); je Boss und Tag höchstens ein Wurf, Tagesgrenze für alle Tickets
create or replace function public.boss_ticket(p_tx uuid, p_boss text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; hit boolean; res jsonb; done integer;
begin
  g := public.rw_gate(uid, p_tx, 'boss_ticket'); if g is not null then return g; end if;
  if p_boss is null or p_boss !~ '^[A-Za-z0-9_]{1,24}$' then
    perform public.rw_event(uid, 'bad_input', 2, jsonb_build_object('rpc', 'boss_ticket'));
    return public.rw_done(uid, p_tx, 'boss_ticket', '{}', jsonb_build_object('ok', false, 'reason', 'bad_input'));
  end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  select count(*) into done from public.reward_ledger where user_id = uid and kind = 'boss_ticket' and delta ->> 'boss' = p_boss and (created_at at time zone 'Europe/Berlin')::date = public.rw_day();
  if done >= 1 or public.rw_tickets_today(uid) + 1 > coalesce((public.rw_cfg('tickets_per_day'))::text::integer, 5) then
    perform public.rw_event(uid, 'ticket_cap', 1, jsonb_build_object('rpc', 'boss_ticket'));
    return public.rw_done(uid, p_tx, 'boss_ticket', jsonb_build_object('boss', p_boss, 'tickets', 0), jsonb_build_object('ok', false, 'reason', 'daily_cap'));
  end if;
  hit := public.rnd_int(10000) < round((public.rw_cfg('boss_ticket_chance'))::text::numeric * 10000);
  if hit then update public.reward_wallet set tickets = tickets + 1, updated_at = now() where user_id = uid; end if;
  res := jsonb_build_object('ok', true, 'hit', hit, 'tickets', w.tickets + case when hit then 1 else 0 end);
  return public.rw_done(uid, p_tx, 'boss_ticket', jsonb_build_object('boss', p_boss, 'tickets', case when hit then 1 else 0 end), res);
end; $$;

-- Slotmaschine: kostet 1 Ticket (vom Server-Guthaben), Walzen und Preis würfelt der Server. Rabattcodes entstehen nur hier. Packs/Coins aus dem Preis schreibt das Spiel lokal gut (Ersatzwährung ohne Außenwert).
create or replace function public.spin_slots(p_tx uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; w public.reward_wallet%rowtype; sy text[]; wt integer[]; reels text[] := '{}'; i integer; tri boolean; n_tiger integer; n_rabe integer; maxc integer;
  pz jsonb := public.rw_cfg('slot_prizes'); kind text; prize jsonb; pct integer := 0; code text; res jsonb; tries integer := 0; alpha constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  g := public.rw_gate(uid, p_tx, 'spin_slots'); if g is not null then return g; end if;
  select * into w from public.reward_wallet where user_id = uid for update;
  if w.tickets < 1 then
    perform public.rw_event(uid, 'spin_no_ticket', 2, '{}');
    return public.rw_done(uid, p_tx, 'spin_slots', '{}', jsonb_build_object('ok', false, 'reason', 'no_ticket'));
  end if;
  select array_agg(value) into sy from jsonb_array_elements_text(public.rw_cfg('slot_symbols'));
  select array_agg(value::integer) into wt from jsonb_array_elements_text(public.rw_cfg('slot_weights'));
  for i in 1 .. 3 loop reels := reels || sy[public.rnd_pick(wt)]; end loop;
  tri := reels[1] = reels[2] and reels[2] = reels[3];
  select count(*) into n_tiger from unnest(reels) s where s = 'tiger';
  select count(*) into n_rabe from unnest(reels) s where s = 'rabe';
  select max(c) into maxc from (select count(*) c from unnest(reels) s group by s) q;
  if tri and reels[1] = 'tiger' then kind := 'jackpot'; prize := pz -> 'jackpot'; pct := (prize ->> 'percent')::integer;
  elsif tri then kind := 'triple'; prize := pz -> 'triple'; pct := coalesce((prize -> 'percent' ->> reels[1])::integer, (prize ->> 'default')::integer);
  elsif n_tiger = 2 then kind := 'near'; prize := pz -> 'near_tiger';
  elsif n_rabe = 2 then kind := 'near'; prize := pz -> 'near_rabe'; pct := coalesce((prize ->> 'percent')::integer, 0);
  elsif maxc >= 2 then kind := 'pair'; prize := pz -> 'pair';
  else kind := 'miss'; prize := pz -> 'miss'; end if;
  update public.reward_wallet set tickets = tickets - 1, updated_at = now() where user_id = uid;
  if pct > 0 then
    loop
      code := 'KAWAII' || pct || '-';
      for i in 1 .. 6 loop code := code || substr(alpha, public.rnd_int(32) + 1, 1); end loop;
      begin insert into public.discount_codes (code, user_id, percent, tx) values (code, uid, pct, p_tx); exit;
      exception when unique_violation then tries := tries + 1; if tries > 20 then raise exception 'code_space' using errcode = 'P0001'; end if; end;
    end loop;
  end if;
  res := jsonb_build_object('ok', true, 'reels', to_jsonb(reels), 'kind', kind, 'tickets', w.tickets - 1,
    'prize', jsonb_build_object('packs', coalesce((prize ->> 'packs')::integer, 0), 'coins', coalesce((prize ->> 'coins')::integer, 0), 'percent', pct, 'code', code));
  return public.rw_done(uid, p_tx, 'spin_slots', jsonb_build_object('tickets', -1, 'kind', kind, 'code', code), res);
end; $$;

-- Gewinnanspruch für einen Hauptgewinn-Code (Rabatt >= claim_min_percent): legt einen Anspruch an, den ein Administrator freigeben muss. Pro Code nur einmal.
create or replace function public.claim_prize(p_tx uuid, p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g jsonb; dc public.discount_codes%rowtype; cid uuid; res jsonb;
begin
  g := public.rw_gate(uid, p_tx, 'claim_prize'); if g is not null then return g; end if;
  select * into dc from public.discount_codes where code = upper(coalesce(p_code, '')) for update;
  if not found or dc.user_id <> uid or dc.status <> 'issued' or dc.percent < coalesce((public.rw_cfg('claim_min_percent'))::text::integer, 20) then
    perform public.rw_event(uid, 'claim_invalid', 3, jsonb_build_object('code', left(coalesce(p_code, ''), 16)));
    return public.rw_done(uid, p_tx, 'claim_prize', '{}', jsonb_build_object('ok', false, 'reason', 'invalid'));
  end if;
  insert into public.prize_claims (user_id, code) values (uid, dc.code) returning id into cid;
  update public.discount_codes set status = 'claimed' where code = dc.code;
  res := jsonb_build_object('ok', true, 'claim', cid, 'status', 'pending');
  return public.rw_done(uid, p_tx, 'claim_prize', jsonb_build_object('code', dc.code), res);
end; $$;

-- Für den Shop (auch ohne Anmeldung): ist der Code gültig und wie viel Prozent? Keine Angaben zum Besitzer. Hauptgewinne zählen erst nach Freigabe.
create or replace function public.check_code(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare dc public.discount_codes%rowtype; mn integer := coalesce((public.rw_cfg('claim_min_percent'))::text::integer, 20);
begin
  select * into dc from public.discount_codes where code = upper(coalesce(p_code, ''));
  if not found or not ((dc.status = 'issued' and dc.percent < mn) or dc.status = 'approved') then return jsonb_build_object('valid', false); end if;
  return jsonb_build_object('valid', true, 'percent', dc.percent);
end; $$;

-- ---------------------------------------------------------------- Administrator-Funktionen (nur wer in admin_users steht; Fremde: abgelehnt + Ereignis)
create or replace function public.rw_admin_gate() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not public.rw_is_admin() then perform public.rw_event(auth.uid(), 'admin_forbidden', 5, '{}'); return jsonb_build_object('ok', false, 'reason', 'forbidden'); end if;
  return null;
end; $$;
revoke all on function public.rw_admin_gate() from public, anon, authenticated;

create or replace function public.admin_overview() returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  return jsonb_build_object('ok', true,
    'wallets', (select count(*) from public.reward_wallet), 'held', (select count(*) from public.reward_wallet where held),
    'codes', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) n from public.discount_codes group by status) q), '{}'::jsonb),
    'claims_pending', (select count(*) from public.prize_claims where status = 'pending'),
    'ledger_24h', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.reward_ledger where created_at > now() - interval '24 hours' group by kind) q), '{}'::jsonb),
    'events_24h', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.security_events where at > now() - interval '24 hours' group by kind) q), '{}'::jsonb),
    'risky', coalesce((select jsonb_agg(jsonb_build_object('user', user_id, 'risk', risk) order by risk desc) from (select user_id, sum(severity) risk from public.security_events where at > now() - interval '24 hours' and user_id is not null group by user_id having sum(severity) > 0 order by 2 desc limit 20) q), '[]'::jsonb));
end; $$;

create or replace function public.admin_claims(p_status text default 'pending') returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  return jsonb_build_object('ok', true, 'claims', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'user', c.user_id, 'code', c.code, 'percent', d.percent, 'status', c.status, 'requested_at', c.requested_at, 'decided_by', c.decided_by, 'decided_at', c.decided_at, 'note', c.note) order by c.requested_at)
    from public.prize_claims c join public.discount_codes d on d.code = c.code where p_status is null or c.status = p_status), '[]'::jsonb));
end; $$;

-- Freigabe/Ablehnung eines Gewinnanspruchs (protokolliert, nur einmal entscheidbar)
create or replace function public.admin_decide_claim(p_id uuid, p_approve boolean, p_note text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate(); c public.prize_claims%rowtype;
begin
  if g is not null then return g; end if;
  select * into c from public.prize_claims where id = p_id for update;
  if not found or c.status <> 'pending' then return jsonb_build_object('ok', false, 'reason', 'not_pending'); end if;
  update public.prize_claims set status = case when p_approve then 'approved' else 'rejected' end, decided_by = auth.uid(), decided_at = now(), note = left(p_note, 200) where id = p_id;
  update public.discount_codes set status = case when p_approve then 'approved' else 'void' end where code = c.code;
  perform public.rw_event(c.user_id, case when p_approve then 'claim_approved' else 'claim_rejected' end, 0, jsonb_build_object('claim', p_id, 'by', auth.uid(), 'code', c.code));
  return jsonb_build_object('ok', true, 'status', case when p_approve then 'approved' else 'rejected' end);
end; $$;

-- Code im Shop einlösen (einmalig, atomar). Aufruf nur durch Administratoren/den Shop-Betreiber, nie durch Spieler.
create or replace function public.admin_redeem_code(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate(); dc public.discount_codes%rowtype; mn integer := coalesce((public.rw_cfg('claim_min_percent'))::text::integer, 20);
begin
  if g is not null then return g; end if;
  update public.discount_codes set status = 'redeemed', redeemed_at = now()
   where code = upper(coalesce(p_code, '')) and ((status = 'issued' and percent < mn) or status = 'approved') returning * into dc;
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  update public.prize_claims set status = 'paid' where code = dc.code;
  perform public.rw_event(dc.user_id, 'code_redeemed', 0, jsonb_build_object('code', dc.code, 'by', auth.uid()));
  return jsonb_build_object('ok', true, 'percent', dc.percent);
end; $$;

create or replace function public.admin_events(p_limit integer default 100) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  return jsonb_build_object('ok', true, 'events', coalesce((select jsonb_agg(to_jsonb(e)) from (select id, at, user_id, kind, severity, detail from public.security_events order by id desc limit least(greatest(coalesce(p_limit, 100), 1), 500)) e), '[]'::jsonb));
end; $$;

create or replace function public.admin_ledger(p_user uuid, p_limit integer default 100) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  return jsonb_build_object('ok', true, 'ledger', coalesce((select jsonb_agg(to_jsonb(l)) from (select id, tx, kind, delta, result, created_at from public.reward_ledger where user_id = p_user order by id desc limit least(greatest(coalesce(p_limit, 100), 1), 500)) l), '[]'::jsonb));
end; $$;

-- Zurückgehaltene Belohnungen eines Spielers nach Prüfung freigeben
create or replace function public.admin_release(p_user uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate();
begin
  if g is not null then return g; end if;
  update public.reward_wallet set held = false, held_reason = null, updated_at = now() where user_id = p_user;
  perform public.rw_event(p_user, 'released', 0, jsonb_build_object('by', auth.uid()));
  return jsonb_build_object('ok', true);
end; $$;

-- Wahrscheinlichkeiten/Grenzen ändern (geprüft; protokolliert)
create or replace function public.admin_set_config(p_key text, p_value jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g jsonb := public.rw_admin_gate(); n numeric; s numeric;
begin
  if g is not null then return g; end if;
  if not exists (select 1 from public.reward_config where key = p_key) then return jsonb_build_object('ok', false, 'reason', 'unknown_key'); end if;
  begin   -- jede Prüfung, die an falschen Typen scheitert (SQL wertet OR nicht der Reihe nach aus), gilt als ungültige Eingabe
  if p_key in ('tickets_per_day', 'buy_ticket_per_day', 'claim_min_percent', 'risk_hold', 'rate_per_min') then
    if jsonb_typeof(p_value) <> 'number' or (p_value #>> '{}')::numeric < 0 or (p_value #>> '{}')::numeric > 1000 or (p_value #>> '{}')::numeric <> trunc((p_value #>> '{}')::numeric) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'boss_ticket_chance' then
    if jsonb_typeof(p_value) <> 'number' or (p_value #>> '{}')::numeric not between 0 and 1 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'daily' then
    if jsonb_typeof(p_value) <> 'object' or (p_value ->> 'chance')::numeric not between 0 and 1 or (p_value ->> 'ticketChance')::numeric not between 0 and 1 or (p_value ->> 'slots')::integer not between 1 and 6
       or (p_value ->> 'coinMin')::integer < 0 or (p_value ->> 'coinMax')::integer < (p_value ->> 'coinMin')::integer or (p_value ->> 'coinMax')::integer > 100000 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'slot_weights' then
    if jsonb_typeof(p_value) <> 'array' or jsonb_array_length(p_value) <> jsonb_array_length(public.rw_cfg('slot_symbols')) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    select sum(value::numeric), min(value::numeric) into s, n from jsonb_array_elements_text(p_value);
    if s <> 100 or n < 0 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  elsif p_key = 'slot_prizes' then
    if jsonb_typeof(p_value) <> 'object' or not (p_value ?& array['jackpot', 'triple', 'near_tiger', 'near_rabe', 'pair', 'miss']) then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
    if exists (select 1 from jsonb_each(p_value) e where (e.value ->> 'percent') ~ '^[0-9]+$' and (e.value ->> 'percent')::integer > 50) or coalesce((p_value #>> '{triple,default}')::integer, 0) > 50 then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  else
    return jsonb_build_object('ok', false, 'reason', 'readonly');
  end if;
  exception when others then return jsonb_build_object('ok', false, 'reason', 'invalid');
  end;
  update public.reward_config set value = p_value, updated_at = now(), updated_by = auth.uid() where key = p_key;
  perform public.rw_event(auth.uid(), 'config_changed', 0, jsonb_build_object('key', p_key));
  return jsonb_build_object('ok', true);
end; $$;

-- ---------------------------------------------------------------- Rechte
do $$ declare f text; begin
  foreach f in array array['reward_state()','daily_roll(uuid)','open_special(uuid)','buy_ticket(uuid)','boss_ticket(uuid,text)','spin_slots(uuid)','claim_prize(uuid,text)',
    'admin_overview()','admin_claims(text)','admin_decide_claim(uuid,boolean,text)','admin_redeem_code(text)','admin_events(integer)','admin_ledger(uuid,integer)','admin_release(uuid)','admin_set_config(text,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  revoke all on function public.check_code(text) from public;
  grant execute on function public.check_code(text) to anon, authenticated;
  revoke all on function public.rw_is_admin() from public, anon;
  grant execute on function public.rw_is_admin() to authenticated;
end $$;
