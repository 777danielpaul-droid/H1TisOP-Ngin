
-- H!TisOP: Härtung der Cloud-Datenbank. Idempotent: beliebig oft ausführbar (supabase-setup spielt alle Migrationen der Reihe nach ein).
-- 1) Rechte auf das Nötigste (kein TRUNCATE/TRIGGER/REFERENCES/DELETE auf den Spielstand, keine offenen Hilfsfunktionen)
-- 2) Der Server prüft jeden Spielstand selbst (Form, Typen, Grenzen) – der Client wird nie als vertrauenswürdig behandelt
-- 3) Wertvolle Zähler (Tickets = Verlosung/Slotmaschine, Rabattcodes) dürfen pro Konto nur begrenzt schnell wachsen; die Buchführung liegt in einer Tabelle, an die kein Client heran kommt
-- Grenzen unten (c_*) sind absichtlich großzügig: sie stoppen Erfundenes, nicht echtes Spielen. Neue Felder im Spielstand sind erlaubt (werden nur allgemein geprüft); die Felder, die Wert haben, prüft sg_loot streng.

-- ---------------------------------------------------------------- 1) Rechte
revoke all on public.savegames from public, anon, authenticated;
grant select, insert, update on public.savegames to authenticated;
revoke all on function public.savegames_touch() from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;   -- Supabase gibt neuen Funktionen sonst automatisch Rechte für anon/authenticated (PUBLIC-Rechte entzieht jede Funktion unten einzeln)

alter table public.savegames drop constraint if exists savegames_data_max_size;
alter table public.savegames add constraint savegames_data_max_size check (pg_column_size(data) < 32768);   -- echte Spielstände sind ~1-5 KB

-- ---------------------------------------------------------------- 2) Prüfung der Form
create or replace function public.sg_int(v jsonb, hi bigint, what text)
returns bigint language plpgsql immutable set search_path = '' as $$
begin
  if v is null or jsonb_typeof(v) <> 'number' or (v #>> '{}') !~ '^[0-9]{1,15}$' or (v #>> '{}')::bigint > hi then
    raise exception 'invalid_save: %', what using errcode = 'P0001';
  end if;
  return (v #>> '{}')::bigint;
end;
$$;

-- Allgemeine Prüfung für alles ohne eigene Regel (z. B. neue Felder späterer Spielversionen): nur Zahlen/Texte/Wahrheitswerte/Listen/Objekte, begrenzte Größe und Tiefe, sichere Schlüssel
create or replace function public.sg_generic(v jsonb, depth integer, what text)
returns void language plpgsql immutable set search_path = '' as $$
declare k text; x jsonb; n integer := 0;
begin
  case jsonb_typeof(v)
    when 'number' then
      if (v #>> '{}') !~ '^[0-9]{1,15}$' then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
    when 'string' then
      if char_length(v #>> '{}') > 64 then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
    when 'boolean' then
      null;
    when 'array' then
      if depth > 5 or jsonb_array_length(v) > 256 then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
      for x in select value from jsonb_array_elements(v) loop perform public.sg_generic(x, depth + 1, what); end loop;
    when 'object' then
      if depth > 5 then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
      for k, x in select key, value from jsonb_each(v) loop
        n := n + 1;
        if n > 256 or k !~ '^[A-Za-z0-9_.-]{1,48}$' or k in ('__proto__', 'constructor', 'prototype') then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
        perform public.sg_generic(x, depth + 1, what);
      end loop;
    else
      raise exception 'invalid_save: %', what using errcode = 'P0001';
  end case;
end;
$$;

-- Ordnung der Schlüsselnamen für Sammlungen: Objekt mit höchstens p_max Einträgen, Schlüssel nur [A-Za-z0-9_], Werte Ganzzahlen bis p_hi (oder p_kind = 'bool' / 'list')
create or replace function public.sg_map(v jsonb, p_max integer, p_hi bigint, p_kind text, what text)
returns void language plpgsql immutable set search_path = '' as $$
declare k text; x jsonb; y jsonb; n integer := 0;
begin
  if jsonb_typeof(v) <> 'object' then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
  for k, x in select key, value from jsonb_each(v) loop
    n := n + 1;
    if n > p_max or k !~ '^[A-Za-z0-9_]{1,24}$' or k in ('__proto__', 'constructor', 'prototype') then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
    if p_kind = 'int' then
      perform public.sg_int(x, p_hi, what);
    elsif p_kind = 'bool' then
      if jsonb_typeof(x) <> 'boolean' then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
    elsif p_kind = 'list' then
      if jsonb_typeof(x) <> 'array' or jsonb_array_length(x) > 16 then raise exception 'invalid_save: %', what using errcode = 'P0001'; end if;
      for y in select value from jsonb_array_elements(x) loop perform public.sg_int(y, p_hi, what); end loop;
    end if;
  end loop;
end;
$$;

create or replace function public.sg_loot(v jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare k text; x jsonb; z jsonb; pct integer;
begin
  if jsonb_typeof(v) <> 'object' then raise exception 'invalid_save: loot' using errcode = 'P0001'; end if;
  for k, x in select key, value from jsonb_each(v) loop
    if k !~ '^[A-Za-z0-9_.-]{1,48}$' or k in ('__proto__', 'constructor', 'prototype') then raise exception 'invalid_save: loot key' using errcode = 'P0001'; end if;
    case k
      when 'packs'    then perform public.sg_int(x, 9999, 'packs');
      when 'specials' then perform public.sg_int(x, 9999, 'specials');
      when 'coins'    then perform public.sg_int(x, 9999999, 'coins');
      when 'tickets'  then perform public.sg_int(x, 500, 'tickets');
      when 'chatDay'  then
        if jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})?$' then raise exception 'invalid_save: chatDay' using errcode = 'P0001'; end if;
      when 'cards'     then perform public.sg_map(x, 200, 9999, 'int', 'cards');
      when 'items'     then perform public.sg_map(x, 32, 9999, 'int', 'items');
      when 'skins'     then perform public.sg_map(x, 32, 99, 'list', 'skins');
      when 'abilities' then perform public.sg_map(x, 32, 0, 'bool', 'abilities');
      when 'stages' then
        if jsonb_typeof(x) <> 'array' or jsonb_array_length(x) > 16 then raise exception 'invalid_save: stages' using errcode = 'P0001'; end if;
        for z in select value from jsonb_array_elements(x) loop perform public.sg_int(z, 99, 'stages'); end loop;
      when 'codes' then   -- Rabattcodes (KAWAII<Prozent>-XXXX): Form + Prozentzahl im Code muss zur Prozentzahl passen
        if jsonb_typeof(x) <> 'array' or jsonb_array_length(x) > 50 then raise exception 'invalid_save: codes' using errcode = 'P0001'; end if;
        for z in select value from jsonb_array_elements(x) loop
          if jsonb_typeof(z) <> 'object' or jsonb_typeof(z -> 'code') <> 'string' or (z ->> 'code') !~ '^KAWAII[0-9]{1,2}-[A-Z0-9]{1,6}$' then raise exception 'invalid_save: codes' using errcode = 'P0001'; end if;
          pct := public.sg_int(z -> 'percent', 50, 'codes');
          if pct < 1 or split_part(substr(z ->> 'code', 7), '-', 1)::integer <> pct then raise exception 'invalid_save: codes' using errcode = 'P0001'; end if;
          if z ? 'at' then perform public.sg_int(z -> 'at', 9007199254740991, 'codes'); end if;
        end loop;
      else
        perform public.sg_generic(x, 0, k);
    end case;
  end loop;
end;
$$;

create or replace function public.savegame_check(d jsonb)
returns void language plpgsql immutable set search_path = '' as $$
declare k text; k2 text; v jsonb; x jsonb;
begin
  if d is null or jsonb_typeof(d) <> 'object' then raise exception 'invalid_save: root' using errcode = 'P0001'; end if;
  for k, v in select key, value from jsonb_each(d) loop
    if k !~ '^[A-Za-z0-9_.-]{1,48}$' or k in ('__proto__', 'constructor', 'prototype') then raise exception 'invalid_save: key' using errcode = 'P0001'; end if;
    case k
      when 'v'      then perform public.sg_int(v, 99, 'v');
      when 'clears' then perform public.sg_int(v, 9999, 'clears');
      when 'loot'   then perform public.sg_loot(v);
      when 'unlocks' then
        if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 32 then raise exception 'invalid_save: unlocks' using errcode = 'P0001'; end if;
        for x in select value from jsonb_array_elements(v) loop
          if jsonb_typeof(x) <> 'string' or (x #>> '{}') !~ '^[A-Za-z0-9_-]{1,24}$' then raise exception 'invalid_save: unlocks' using errcode = 'P0001'; end if;
        end loop;
      when 'skins' then   -- Farbwahl: { skins: {figur: nr}, s1, s2 }
        if jsonb_typeof(v) <> 'object' then raise exception 'invalid_save: skins' using errcode = 'P0001'; end if;
        for k2, x in select key, value from jsonb_each(v) loop
          if k2 = 'skins' then perform public.sg_map(x, 32, 99, 'int', 'skins');
          elsif k2 in ('s1', 's2') then perform public.sg_int(x, 99, 'skins');
          else perform public.sg_generic(x, 1, 'skins');
          end if;
        end loop;
      else
        perform public.sg_generic(v, 0, k);
    end case;
  end loop;
end;
$$;

-- Hilfsfunktionen sind nur für die Trigger-Funktion gedacht (PUBLIC hat auf neue Funktionen standardmäßig EXECUTE – das wird hier ausdrücklich entzogen)
revoke all on function public.sg_int(jsonb, bigint, text), public.sg_generic(jsonb, integer, text), public.sg_map(jsonb, integer, bigint, text, text),
                       public.sg_loot(jsonb), public.savegame_check(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3) Buchführung für wertvolle Zähler (kein Zugriff für Clients)
create table if not exists public.savegame_guard (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  win_start    timestamptz not null default now(),   -- Beginn des 24-Stunden-Fensters
  tickets_gain integer not null default 0,           -- im Fenster dazugekommene Tickets
  codes_gain   integer not null default 0,           -- im Fenster dazugekommene Rabattcodes
  tickets      integer not null default 0,           -- Stand beim letzten akzeptierten Speichern (Grundlage für den Vergleich, auch wenn die Zeile gelöscht/neu angelegt wird)
  codes        integer not null default 0,
  last_write   timestamptz
);
alter table public.savegame_guard enable row level security;   -- bewusst ohne Policy: nur die Trigger-Funktion (Eigentümer) kommt heran
revoke all on public.savegame_guard from public, anon, authenticated;

create or replace function public.savegames_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  g public.savegame_guard%rowtype;
  known boolean;
  t_new integer; c_new integer; gt integer; gc integer;
  c_gap     constant interval := interval '1 second';    -- Mindestabstand zwischen zwei Speichervorgängen (das Spiel wartet ohnehin ~3,5 s)
  c_window  constant interval := interval '24 hours';
  c_tickets constant integer := 5;                       -- max. neue Tickets je Fenster (24 h)
  c_first_tickets constant integer := 10;                -- beim allerersten Speichern eines Kontos (vorher offline gesammelt, vor dem Anmelden) etwas mehr, sonst käme ein echter Spieler nie in die Cloud
  c_codes   constant integer := 6;                       -- max. neue Rabattcodes je Fenster
  lim_t integer;
begin
  perform public.savegame_check(new.data);
  -- Upsert (INSERT ... ON CONFLICT DO UPDATE): der INSERT-Zweig prüft nur die Form, gezählt wird im UPDATE-Zweig (sonst doppelt)
  if tg_op = 'INSERT' and exists (select 1 from public.savegames s where s.user_id = new.user_id) then
    return new;
  end if;
  t_new := coalesce((new.data #>> '{loot,tickets}')::integer, 0);
  c_new := case when jsonb_typeof(new.data #> '{loot,codes}') = 'array' then jsonb_array_length(new.data #> '{loot,codes}') else 0 end;
  select * into g from public.savegame_guard where user_id = new.user_id for update;
  known := found;
  if not known then
    insert into public.savegame_guard (user_id) values (new.user_id) returning * into g;
  end if;
  lim_t := case when known then c_tickets else c_first_tickets end;
  if g.last_write is not null and g.last_write > now() - c_gap then
    raise exception 'invalid_save: too fast' using errcode = 'P0001';
  end if;
  if now() - g.win_start > c_window then
    g.win_start := now(); g.tickets_gain := 0; g.codes_gain := 0;
  end if;
  gt := greatest(0, t_new - g.tickets);
  gc := greatest(0, c_new - g.codes);
  if g.tickets_gain + gt > lim_t then raise exception 'invalid_save: tickets' using errcode = 'P0001'; end if;
  if g.codes_gain + gc > c_codes then raise exception 'invalid_save: codes' using errcode = 'P0001'; end if;
  update public.savegame_guard
     set win_start = g.win_start, tickets_gain = g.tickets_gain + gt, codes_gain = g.codes_gain + gc, tickets = t_new, codes = c_new, last_write = now()
   where user_id = new.user_id;
  return new;
end;
$$;
revoke all on function public.savegames_guard() from public, anon, authenticated;

drop trigger if exists savegames_guard on public.savegames;
create trigger savegames_guard before insert or update on public.savegames
  for each row execute function public.savegames_guard();

-- Bestehende Spielstände als Ausgangsstand übernehmen (sonst zählte der erste Speichervorgang nach dem Einspielen als „Zuwachs“)
insert into public.savegame_guard (user_id, tickets, codes)
select s.user_id,
       case when (s.data #>> '{loot,tickets}') ~ '^[0-9]{1,3}$' then (s.data #>> '{loot,tickets}')::integer else 0 end,
       case when jsonb_typeof(s.data #> '{loot,codes}') = 'array' then jsonb_array_length(s.data #> '{loot,codes}') else 0 end
  from public.savegames s
on conflict (user_id) do nothing;
