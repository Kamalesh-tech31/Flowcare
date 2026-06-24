-- Migration: Convert clinic/doctor multi-tenant schema to a global queue schema
-- NOTE: Run this against the existing schema to remove clinic and doctor references.

BEGIN;

-- Remove cross-table references first.
ALTER TABLE IF EXISTS queue_entries DROP CONSTRAINT IF EXISTS queue_entries_clinic_id_fkey;
ALTER TABLE IF EXISTS queue_entries DROP CONSTRAINT IF EXISTS queue_entries_doctor_id_fkey;
ALTER TABLE IF EXISTS consultations DROP CONSTRAINT IF EXISTS consultations_doctor_id_fkey;
ALTER TABLE IF EXISTS queue_logs DROP CONSTRAINT IF EXISTS queue_logs_clinic_id_fkey;
ALTER TABLE IF EXISTS queue_metrics DROP CONSTRAINT IF EXISTS queue_metrics_clinic_id_fkey;
ALTER TABLE IF EXISTS display_state DROP CONSTRAINT IF EXISTS display_state_clinic_id_fkey;

-- Drop legacy columns no longer used by the global queue model.
ALTER TABLE IF EXISTS queue_entries DROP COLUMN IF EXISTS clinic_id;
ALTER TABLE IF EXISTS queue_entries DROP COLUMN IF EXISTS doctor_id;
ALTER TABLE IF EXISTS consultations DROP COLUMN IF EXISTS doctor_id;
ALTER TABLE IF EXISTS queue_logs DROP COLUMN IF EXISTS clinic_id;
ALTER TABLE IF EXISTS queue_metrics DROP COLUMN IF EXISTS clinic_id;
ALTER TABLE IF EXISTS display_state DROP COLUMN IF EXISTS clinic_id;

-- Remove legacy clinic and doctor tables.
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS clinic_settings CASCADE;
DROP TABLE IF EXISTS clinics CASCADE;

COMMIT;
