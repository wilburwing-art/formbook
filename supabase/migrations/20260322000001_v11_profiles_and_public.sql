-- v1.1: Profiles table and public entry support

-- Profiles table
create table profiles (
  id           uuid primary key references auth.users on delete cascade,
  username     text unique not null,
  display_name text not null default '',
  bio          text not null default '',
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

alter table profiles enable row level security;

create policy "profiles are publicly readable"
  on profiles for select using (true);

create policy "users can insert own profile"
  on profiles for insert with check (auth.uid() = id);

create policy "users can update own profile"
  on profiles for update using (auth.uid() = id);

-- Entries table additions
alter table entries add column if not exists is_public boolean default false;
alter table entries add column if not exists inspiration_url text;
alter table entries add column if not exists fired_photo_path text;

-- Public entries readable by anyone
create policy "public entries readable"
  on entries for select using (is_public = true);

-- Index for feed queries
create index entries_public_feed
  on entries (is_public, updated_at desc)
  where is_public = true;

-- Storage bucket for entry attachments (fired photos)
insert into storage.buckets (id, name, public)
  values ('entry-attachments', 'entry-attachments', true)
  on conflict (id) do nothing;

-- Storage policies
create policy "users can upload own attachments"
  on storage.objects for insert
  with check (
    bucket_id = 'entry-attachments'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "attachments are publicly readable"
  on storage.objects for select
  using (bucket_id = 'entry-attachments');

create policy "users can delete own attachments"
  on storage.objects for delete
  using (
    bucket_id = 'entry-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
