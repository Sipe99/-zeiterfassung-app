-- Phase 2: Konten, Cloud-Sync und Herstellerrolle
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen.
-- Das Skript kann gefahrlos erneut ausgeführt werden.

------------------------------------------------------------
-- Profile: ein Datensatz pro Konto, ohne Arbeitszeit-Inhalte
------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz,
  app_version  text
);

------------------------------------------------------------
-- Sync-Speicher: dieselben Schlüssel wie der lokale App-Speicher
------------------------------------------------------------
create table if not exists public.user_kv (
  user_id    uuid not null references auth.users (id) on delete cascade,
  key        text not null check (key like 'zeiterfassung:%' and length(key) <= 200),
  value      text not null check (length(value) <= 2000000),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

------------------------------------------------------------
-- Herstellerrolle: getrennt von allen Nutzer- und Admin-Daten.
-- Kein Client darf diese Tabelle lesen oder schreiben. Eintrag nur
-- über den SQL Editor (siehe unten).
------------------------------------------------------------
create table if not exists public.manufacturers (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.manufacturer_audit_log (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  action     text not null check (length(action) <= 100),
  details    jsonb,
  created_at timestamptz not null default now()
);

------------------------------------------------------------
-- Prüffunktion für die Herstellerrolle
------------------------------------------------------------
create or replace function public.is_manufacturer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.manufacturers m where m.user_id = auth.uid());
$$;

revoke all on function public.is_manufacturer() from public, anon;
grant execute on function public.is_manufacturer() to authenticated;

------------------------------------------------------------
-- Profil automatisch bei Registrierung anlegen
------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

------------------------------------------------------------
-- Zeilenrechte (Row Level Security)
------------------------------------------------------------
alter table public.profiles               enable row level security;
alter table public.user_kv                enable row level security;
alter table public.manufacturers          enable row level security;
alter table public.manufacturer_audit_log enable row level security;

-- Profile: jeder nur sein eigenes; Hersteller darf alle lesen
drop policy if exists "profil lesen" on public.profiles;
create policy "profil lesen" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_manufacturer()));

drop policy if exists "profil anlegen" on public.profiles;
create policy "profil anlegen" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "profil aendern" on public.profiles;
create policy "profil aendern" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Sync-Daten: ausschließlich eigene Zeilen. Auch der Hersteller sieht
-- keine Arbeitszeit-Inhalte anderer Nutzer.
drop policy if exists "eigene daten" on public.user_kv;
create policy "eigene daten" on public.user_kv
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- manufacturers: absichtlich keine Policy, also kein Zugriff für Clients

-- Protokoll: nur Hersteller schreibt und liest
drop policy if exists "hersteller protokoll lesen" on public.manufacturer_audit_log;
create policy "hersteller protokoll lesen" on public.manufacturer_audit_log
  for select to authenticated
  using ((select public.is_manufacturer()));

drop policy if exists "hersteller protokoll schreiben" on public.manufacturer_audit_log;
create policy "hersteller protokoll schreiben" on public.manufacturer_audit_log
  for insert to authenticated
  with check ((select public.is_manufacturer()) and user_id = (select auth.uid()));

------------------------------------------------------------
-- Rechte für die Daten-API (neue Supabase-Projekte vergeben sie
-- nicht mehr automatisch)
------------------------------------------------------------
revoke all on public.profiles, public.user_kv, public.manufacturers, public.manufacturer_audit_log from anon;
revoke all on public.manufacturers from authenticated;
grant select, insert, update          on public.profiles               to authenticated;
grant select, insert, update, delete  on public.user_kv                to authenticated;
grant select, insert                  on public.manufacturer_audit_log to authenticated;

------------------------------------------------------------
-- NACH deiner eigenen Registrierung in der App einmal ausführen,
-- E-Mail-Adresse anpassen (Zeile ohne die zwei Bindestriche):
--
-- insert into public.manufacturers (user_id)
--   select id from auth.users where email = 'deine@email.at';
------------------------------------------------------------
