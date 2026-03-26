-- Piece lifecycle tracking: stage + history timeline

alter table entries add column if not exists lifecycle_stage text not null default 'throwing';
alter table entries add column if not exists lifecycle_history jsonb not null default '[]';

-- Index for filtering by stage
create index if not exists entries_lifecycle_stage_idx on entries (user_id, lifecycle_stage);
