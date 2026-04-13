-- Add studio_affiliation field to user profiles (v1).
-- Potters type their studio name; matching names group together in the feed.

alter table profiles add column if not exists studio_affiliation text not null default '';

-- Index for feed grouping/filtering (only index non-empty values).
create index if not exists profiles_studio_affiliation
  on profiles (studio_affiliation)
  where studio_affiliation != '';
