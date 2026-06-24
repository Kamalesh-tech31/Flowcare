-- Migration: Add completed_at column to queue_entries
-- Required for completed patient workflow tracking in FlowCare.

BEGIN;

ALTER TABLE IF EXISTS queue_entries
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

COMMIT;
