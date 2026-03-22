create table entries (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users not null,
  name        text not null default 'Untitled',
  design      jsonb not null,
  composed_svg text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

alter table entries enable row level security;

create policy "owner access" on entries
  for all using (auth.uid() = user_id);

create index on entries (user_id, updated_at desc);
