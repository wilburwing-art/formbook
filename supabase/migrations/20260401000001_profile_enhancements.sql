-- Add profile fields: avatar, website, location, Instagram, Etsy.

alter table profiles add column if not exists avatar_path text;
alter table profiles add column if not exists website_url text;
alter table profiles add column if not exists location text not null default '';
alter table profiles add column if not exists instagram text not null default '';
alter table profiles add column if not exists etsy_url text;

-- Dedicated bucket for profile avatars (public, 2MB limit).
insert into storage.buckets (id, name, public, file_size_limit)
  values ('profile-avatars', 'profile-avatars', true, 2097152)
  on conflict (id) do nothing;

-- Users can upload their own avatar.
create policy "users can upload own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'profile-avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Avatars are publicly readable.
create policy "avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'profile-avatars');

-- Users can update their own avatar.
create policy "users can update own avatar"
  on storage.objects for update
  using (
    bucket_id = 'profile-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Users can delete their own avatar.
create policy "users can delete own avatar"
  on storage.objects for delete
  using (
    bucket_id = 'profile-avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
