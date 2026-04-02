create table comments (
  id         uuid primary key default gen_random_uuid(),
  entry_id   uuid references entries(id) on delete cascade not null,
  user_id    uuid references auth.users on delete cascade not null,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table comments enable row level security;

-- Anyone can read comments on public entries
create policy "read comments on public entries"
  on comments for select
  using (
    exists (
      select 1 from entries where entries.id = comments.entry_id and entries.is_public = true
    )
  );

-- Authenticated users can insert their own comments
create policy "insert own comments"
  on comments for insert
  with check (auth.uid() = user_id);

-- Users can delete their own comments
create policy "delete own comments"
  on comments for delete
  using (auth.uid() = user_id);

-- Entry owners can delete any comment on their entry
create policy "entry owner deletes comments"
  on comments for delete
  using (
    exists (
      select 1 from entries where entries.id = comments.entry_id and entries.user_id = auth.uid()
    )
  );

-- Fetch comments for an entry chronologically
create index comments_entry_created on comments (entry_id, created_at asc);

-- Add notification preference for comments
alter table notification_preferences
  add column notify_commented boolean not null default true;
