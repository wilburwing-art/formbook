-- Add FK from entries.user_id to profiles.id so PostgREST can join them.
-- profiles.id already references auth.users.id, and entries.user_id references
-- auth.users.id, but PostgREST needs a direct FK to discover the relationship.

alter table entries
  add constraint entries_profile_id_fkey
  foreign key (user_id) references profiles (id);
