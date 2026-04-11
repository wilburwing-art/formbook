-- Add studio_affiliation field to profiles
-- Potters type their studio name; matching names group together.
-- No unique constraint — multiple users can share a studio.

alter table profiles
  add column if not exists studio_affiliation text not null default '';
