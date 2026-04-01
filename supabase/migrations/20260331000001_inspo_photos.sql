-- Add inspo_photos array column for inspiration reference photos per entry.

alter table entries add column if not exists inspo_photos text[] default '{}';
