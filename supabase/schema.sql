-- ============================================================
-- RAF SPACE — Supabase schema
-- ------------------------------------------------------------
-- Run this ENTIRE file once in your Supabase project's SQL Editor
-- (Dashboard -> SQL Editor -> New query -> paste this whole file -> Run).
-- It is safe to re-run: every statement uses IF NOT EXISTS / OR REPLACE
-- where possible, but if you're starting fresh just run it top to bottom.
--
-- See SUPABASE_SETUP.md for the full step-by-step walkthrough of
-- creating the project and connecting it to the website.
-- ============================================================

-- Needed for gen_random_uuid()
create extension if not exists pgcrypto;

-- ============================================================
-- 1) PROFILES — one row per user, id = auth.users.id
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique not null,
  bio text default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 2) SETTINGS — one row per user (theme, view preference, etc.)
-- ============================================================
create table if not exists public.settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'system',
  view text not null default 'grid',
  notifications_asked boolean not null default false,
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 3) TOPICS — the core "workspace" object everything else hangs off
-- ============================================================
create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Untitled Topic',
  icon text default '📁',
  color text default '#4F46E5',
  description text default '',
  tags text[] default '{}',
  pinned boolean not null default false,
  favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists topics_user_id_idx on public.topics(user_id);

-- ============================================================
-- 4) NOTES
-- ============================================================
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  title text not null default 'Untitled note',
  body text default '',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_user_id_idx on public.notes(user_id);
create index if not exists notes_topic_id_idx on public.notes(topic_id);

-- ============================================================
-- 5) TASKS (Planner)
-- ============================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  title text not null default 'Untitled task',
  priority text default 'medium',
  status text not null default 'todo',
  due_date date,
  due_time time,
  recurring text,
  progress int not null default 0,
  subtasks jsonb not null default '[]',
  is_reminder boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tasks_user_id_idx on public.tasks(user_id);
create index if not exists tasks_topic_id_idx on public.tasks(topic_id);
create index if not exists tasks_due_date_idx on public.tasks(due_date);

-- ============================================================
-- 6) LOCATIONS
-- ============================================================
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  name text not null default 'Untitled location',
  type text default 'Other',
  maps_url text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists locations_user_id_idx on public.locations(user_id);
create index if not exists locations_topic_id_idx on public.locations(topic_id);

-- ============================================================
-- 7) MEDIA (images, screenshots, videos, documents — files live in Storage,
--    this table just points at them)
-- ============================================================
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  type text not null default 'image', -- image | screenshot | video | document
  name text,
  url text,       -- public URL in Supabase Storage, or an external video link
  caption text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_user_id_idx on public.media(user_id);
create index if not exists media_topic_id_idx on public.media(topic_id);

-- ============================================================
-- 8) LINKS
-- ============================================================
create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  url text not null,
  title text,
  platform text default 'Website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists links_user_id_idx on public.links(user_id);
create index if not exists links_topic_id_idx on public.links(topic_id);

-- ============================================================
-- 9) BUDGET ENTRIES
-- ============================================================
create table if not exists public.budget_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  type text not null default 'expense', -- income | expense
  category text not null default 'Other',
  amount numeric not null default 0,
  note text,
  date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists budget_entries_user_id_idx on public.budget_entries(user_id);
create index if not exists budget_entries_topic_id_idx on public.budget_entries(topic_id);

-- ============================================================
-- 10) CONTACTS (can be linked to multiple topics)
-- ============================================================
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Unnamed contact',
  phone text,
  email text,
  whatsapp text,
  instagram text,
  notes text,
  topic_ids uuid[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists contacts_user_id_idx on public.contacts(user_id);

-- ============================================================
-- 11) TIMELINE (auto-logged activity feed per topic)
-- ============================================================
create table if not exists public.timeline (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  type text,
  text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists timeline_user_id_idx on public.timeline(user_id);
create index if not exists timeline_topic_id_idx on public.timeline(topic_id);

-- ============================================================
-- 12) AI NOTES
-- ============================================================
create table if not exists public.ai_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  title text default 'Untitled',
  body text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ai_notes_user_id_idx on public.ai_notes(user_id);
create index if not exists ai_notes_topic_id_idx on public.ai_notes(topic_id);

-- ============================================================
-- 13) VOICE NOTES
-- ============================================================
create table if not exists public.voice_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  name text default 'Voice note',
  url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists voice_notes_user_id_idx on public.voice_notes(user_id);
create index if not exists voice_notes_topic_id_idx on public.voice_notes(topic_id);

-- ============================================================
-- 14) REMINDERS — date/time/repeat/priority, drives browser notifications
-- ============================================================
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null default 'Reminder',
  date date,
  time time,
  priority text default 'medium',
  repeat text, -- null | 'Daily' | 'Weekly' | 'Monthly'
  notified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists reminders_user_id_idx on public.reminders(user_id);
create index if not exists reminders_topic_id_idx on public.reminders(topic_id);
create index if not exists reminders_date_idx on public.reminders(date);

-- ============================================================
-- 15) SEARCH HISTORY
-- ============================================================
create table if not exists public.search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  term text not null,
  created_at timestamptz not null default now()
);
create index if not exists search_history_user_id_idx on public.search_history(user_id);

-- ============================================================
-- AUTO-UPDATE `updated_at` ON EVERY UPDATE (defense in depth — the
-- client also sets this explicitly, but a trigger guarantees it)
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles','settings','topics','notes','tasks','locations','media','links',
                            'budget_entries','contacts','timeline','ai_notes','voice_notes','reminders']
  loop
    execute format('drop trigger if exists set_updated_at on public.%I;', t);
    execute format('create trigger set_updated_at before update on public.%I
                     for each row execute function public.set_updated_at();', t);
  end loop;
end $$;

-- ============================================================
-- ROW LEVEL SECURITY — every table is locked to its owner (auth.uid()).
-- This is what actually guarantees User A can never see User B's data,
-- no matter what the client-side code does or a browser dev-tools user
-- tries — Postgres itself enforces it on every query.
-- ============================================================
alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.topics enable row level security;
alter table public.notes enable row level security;
alter table public.tasks enable row level security;
alter table public.locations enable row level security;
alter table public.media enable row level security;
alter table public.links enable row level security;
alter table public.budget_entries enable row level security;
alter table public.contacts enable row level security;
alter table public.timeline enable row level security;
alter table public.ai_notes enable row level security;
alter table public.voice_notes enable row level security;
alter table public.reminders enable row level security;
alter table public.search_history enable row level security;

-- profiles: id IS the user id
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
-- profiles are also readable by any authenticated user by username lookup is NOT enabled —
-- RAF SPACE is single-tenant per user, so we keep this fully private.

-- settings: user_id
drop policy if exists "own settings" on public.settings;
create policy "own settings" on public.settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Every remaining table follows the same "own rows only" pattern.
do $$
declare t text;
begin
  foreach t in array array['topics','notes','tasks','locations','media','links','budget_entries',
                            'contacts','timeline','ai_notes','voice_notes','reminders','search_history']
  loop
    execute format('drop policy if exists "own rows" on public.%I;', t);
    execute format('create policy "own rows" on public.%I
                     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);
  end loop;
end $$;

-- ============================================================
-- email_exists(text) — lets the Login page show the exact copy the
-- brief asks for ("Incorrect password" vs "Account not found") without
-- exposing anything else about an account. SECURITY DEFINER lets this
-- one function peek at auth.users just to check existence; it returns
-- ONLY a boolean, nothing else, and has no side effects.
-- ============================================================
create or replace function public.email_exists(check_email text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(select 1 from auth.users where lower(email) = lower(check_email));
$$;
grant execute on function public.email_exists(text) to anon, authenticated;

-- ============================================================
-- Automatically create a profile row the moment someone confirms
-- signup (covers the "email confirmation ON" path — belt & braces
-- alongside the client-side ensureProfileExists() in supabase-client.js).
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  chosen_username text;
begin
  chosen_username := nullif(trim(new.raw_user_meta_data->>'username'), '');
  if chosen_username is null then
    chosen_username := split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 4);
  end if;

  insert into public.profiles (id, full_name, username, bio)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    chosen_username,
    coalesce(new.raw_user_meta_data->>'bio', '')
  )
  on conflict (id) do nothing;
  insert into public.settings (user_id) values (new.id) on conflict (user_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- STORAGE BUCKETS — "avatars" (profile photos) and "media" (uploaded
-- images, screenshots, videos, documents, voice notes).
--
-- NOTE ON PRIVACY: both buckets are created PUBLIC below, so getPublicUrl()
-- works with a plain <img src="..."> with no extra requests — the
-- trade-off is that anyone with the exact file URL (a random UUID path)
-- can view that one file, even signed out. Paths are per-user and
-- unguessable, but this is not the same as true per-row privacy. If you
-- want stricter privacy, flip `public` to false below and switch the
-- app to Supabase's createSignedUrl() instead of getPublicUrl() — ask
-- for that follow-up change if you'd like it.
-- ============================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

-- Anyone can READ (see note above); only the owner can write into their
-- own folder (files are always uploaded to `${auth.uid()}/...`).
drop policy if exists "public read avatars" on storage.objects;
create policy "public read avatars" on storage.objects
  for select using (bucket_id = 'avatars');
drop policy if exists "own avatar writes" on storage.objects;
create policy "own avatar writes" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "own avatar updates" on storage.objects;
create policy "own avatar updates" on storage.objects
  for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "own avatar deletes" on storage.objects;
create policy "own avatar deletes" on storage.objects
  for delete using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "public read media" on storage.objects;
create policy "public read media" on storage.objects
  for select using (bucket_id = 'media');
drop policy if exists "own media writes" on storage.objects;
create policy "own media writes" on storage.objects
  for insert with check (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "own media updates" on storage.objects;
create policy "own media updates" on storage.objects
  for update using (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "own media deletes" on storage.objects;
create policy "own media deletes" on storage.objects
  for delete using (bucket_id = 'media' and auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================
-- REALTIME — lets RAF SPACE push live updates to every open tab/device.
-- ============================================================
do $$
declare t text;
begin
  foreach t in array array['topics','notes','tasks','locations','media','links','budget_entries',
                            'contacts','timeline','ai_notes','voice_notes','reminders']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I;', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ============================================================
-- Done. Next: Authentication -> Providers -> make sure Email is
-- enabled, then see SUPABASE_SETUP.md for connecting the site.
-- ============================================================
