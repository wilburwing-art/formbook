-- Add forked_from column to track form lineage
ALTER TABLE entries ADD COLUMN forked_from uuid REFERENCES entries(id) ON DELETE SET NULL;

CREATE INDEX idx_entries_forked_from ON entries (forked_from) WHERE forked_from IS NOT NULL;
