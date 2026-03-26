-- Notification preferences per user
create table notification_preferences (
  user_id uuid primary key references auth.users on delete cascade,

  -- Global toggles
  email_enabled boolean not null default true,
  push_enabled boolean not null default false,

  -- Trigger types
  notify_new_public boolean not null default true,
  notify_bookmarked boolean not null default true,
  notify_followed_artist boolean not null default true,

  -- Category filters (empty array = all categories)
  category_filters text[] not null default '{}',

  -- Saved search matches: [{query: "ramen bowl", notify: true}, ...]
  saved_searches jsonb not null default '[]',

  -- Digest frequency
  digest_frequency text not null default 'instant'
    check (digest_frequency in ('instant', 'daily', 'weekly', 'never')),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table notification_preferences enable row level security;

create policy "Users can read own preferences"
  on notification_preferences for select
  using (auth.uid() = user_id);

create policy "Users can update own preferences"
  on notification_preferences for update
  using (auth.uid() = user_id);

create policy "Users can insert own preferences"
  on notification_preferences for insert
  with check (auth.uid() = user_id);

-- Auto-create preferences row on signup
create or replace function handle_new_user_preferences()
returns trigger as $$
begin
  insert into notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created_preferences
  after insert on auth.users
  for each row execute function handle_new_user_preferences();

-- Follows table for artist-to-artist following
create table follows (
  follower_id uuid not null references auth.users on delete cascade,
  followed_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id)
);

alter table follows enable row level security;

create policy "Users can manage own follows"
  on follows for all
  using (auth.uid() = follower_id);

create policy "Anyone can see follow counts"
  on follows for select
  using (true);

create index on follows (followed_id);

-- Push notification subscriptions
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null,
  keys jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table push_subscriptions enable row level security;

create policy "Users can manage own subscriptions"
  on push_subscriptions for all
  using (auth.uid() = user_id);
