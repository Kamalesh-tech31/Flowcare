-- Migration: Remove legacy consulting state from queue_entries and normalize global queue schema
-- Use this migration when upgrading to the simplified global queue model.

BEGIN;

-- Drop any consulting entries since the workflow no longer tracks that intermediate state.
UPDATE queue_entries
SET status = 'called'
WHERE status = 'consulting';

-- Update the queue_entries status constraint to remove consulting as a valid status.
ALTER TABLE queue_entries
    DROP CONSTRAINT IF EXISTS queue_entries_status_check;

ALTER TABLE queue_entries
    ADD CONSTRAINT queue_entries_status_check
    CHECK (status IN ('waiting', 'called', 'completed', 'skipped'));

-- If a database trigger or policy references consulting, no action is included here.
-- Review any custom function logic if present.

COMMIT;
