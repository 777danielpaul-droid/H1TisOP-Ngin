-- H!TisOP: Frame-Pool des Charakter-Editors (optional, nur auf Wunsch des Spielers: Knöpfe „Sichern“ / „Laden“).
-- Jede Zeile = ein zugeschnittenes Frame (WebP/PNG als data-URL, höchstens 600 kB) samt Anker (ox, oy). Der Schlüssel ist ein Hash des Bildes -> doppeltes Sichern ändert nichts (idempotent).
-- Sicherheit: Row Level Security, jeder sieht und ändert nur seine eigenen Frames; höchstens 500 Frames je Konto. Beliebig oft ausführbar.

create table if not exists public.framepool (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null check (id ~ '^[a-f0-9]{16}$'),
  label      text not null default '' check (char_length(label) <= 60),
  w          integer not null check (w between 1 and 4096),
  h          integer not null check (h between 1 and 4096),
  ox         integer not null check (ox between -4096 and 4096),
  oy         integer not null check (oy between -4096 and 4096),
  img        text not null check (char_length(img) <= 600000 and img ~ '^data:image/(webp|png);base64,'),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.framepool enable row level security;
revoke all on public.framepool from anon, authenticated;
grant select, insert, update, delete on public.framepool to authenticated;

drop policy if exists "framepool_select_own" on public.framepool;
create policy "framepool_select_own" on public.framepool for select to authenticated using (user_id = auth.uid());
drop policy if exists "framepool_insert_own" on public.framepool;
create policy "framepool_insert_own" on public.framepool for insert to authenticated
  with check (user_id = auth.uid() and (select count(*) from public.framepool f where f.user_id = auth.uid()) < 500);
drop policy if exists "framepool_update_own" on public.framepool;
create policy "framepool_update_own" on public.framepool for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "framepool_delete_own" on public.framepool;
create policy "framepool_delete_own" on public.framepool for delete to authenticated using (user_id = auth.uid());
