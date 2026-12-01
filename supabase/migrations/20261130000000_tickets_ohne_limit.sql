-- H!TisOP: Ticket-Zuwachs pro Konto nicht mehr begrenzt. Idempotent (create or replace), wird von supabase-setup nach der Härtung eingespielt.
-- Vorher: höchstens 5 neue Tickets je 24 h. Jetzt kaufbar (Shop, 500 Coins) und als Boss-Drop; die Obergrenze von 500 Tickets im Spielstand (sg_loot) und die Grenze für Rabattcodes (6 je 24 h) bleiben.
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
  -- Ticket-Zuwachs ist nicht mehr begrenzt (Tickets gibt es jetzt im Shop für Coins und als Boss-Drops); die Gesamtgrenze (max. 500) prüft sg_loot weiter. Rabattcodes bleiben begrenzt.
  if g.codes_gain + gc > c_codes then raise exception 'invalid_save: codes' using errcode = 'P0001'; end if;
  update public.savegame_guard
     set win_start = g.win_start, tickets_gain = g.tickets_gain + gt, codes_gain = g.codes_gain + gc, tickets = t_new, codes = c_new, last_write = now()
   where user_id = new.user_id;
  return new;
end;
$$;
revoke all on function public.savegames_guard() from public, anon, authenticated;
