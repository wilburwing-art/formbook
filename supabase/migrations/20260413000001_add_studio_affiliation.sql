-- Add studio_affiliation to profiles.
-- Potters type their studio name; matching names group together in the feed.
-- Validates demand before building a first-class studio entity (v2).

alter table profiles add column if not exists studio_affiliation text not null default '';
