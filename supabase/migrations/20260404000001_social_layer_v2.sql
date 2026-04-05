-- 1. Likes table (clones bookmarks pattern)
create table likes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references auth.users not null,
  entry_id   uuid references entries(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique (user_id, entry_id)
);

alter table likes enable row level security;

create policy "read likes" on likes for select using (true);
create policy "insert own likes" on likes for insert with check (auth.uid() = user_id);
create policy "delete own likes" on likes for delete using (auth.uid() = user_id);

create index likes_user_entry on likes (user_id, entry_id);
create index likes_entry on likes (entry_id);

-- 2. In-app notifications table
create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users on delete cascade not null,
  type        text not null,
  actor_id    uuid references auth.users on delete cascade not null,
  entry_id    uuid references entries(id) on delete cascade,
  comment_id  uuid references comments(id) on delete cascade,
  body        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now()
);

alter table notifications enable row level security;

create policy "read own notifications" on notifications for select using (auth.uid() = user_id);
create policy "update own notifications" on notifications for update using (auth.uid() = user_id);
create policy "insert notifications" on notifications for insert with check (true);
create policy "delete own notifications" on notifications for delete using (auth.uid() = user_id);

create index notifications_user_unread on notifications (user_id, read, created_at desc);
create index notifications_user_created on notifications (user_id, created_at desc);

-- 3. Notification preference columns
alter table notification_preferences
  add column notify_liked boolean not null default true,
  add column notify_mentioned boolean not null default true;
