create table bookmarks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users not null,
  entry_id   uuid references entries(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, entry_id)
);

alter table bookmarks enable row level security;

create policy "read own" on bookmarks for select using (auth.uid() = user_id);
create policy "insert own" on bookmarks for insert with check (auth.uid() = user_id);
create policy "delete own" on bookmarks for delete using (auth.uid() = user_id);

create index bookmarks_user_entry on bookmarks (user_id, entry_id);
create index bookmarks_user_created on bookmarks (user_id, created_at desc);
