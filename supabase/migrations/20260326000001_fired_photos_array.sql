-- Add fired_photos array column for multiple fired result photos per entry.
-- Keeps fired_photo_path for backwards compat (first photo / thumbnail).

alter table entries add column if not exists fired_photos text[] default '{}';

-- Backfill: copy existing single photo into the array
update entries
  set fired_photos = array[fired_photo_path]
  where fired_photo_path is not null
    and (fired_photos is null or fired_photos = '{}');
