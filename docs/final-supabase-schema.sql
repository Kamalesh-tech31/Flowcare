-- FlowCare: Finalized Supabase PostgreSQL Database Schema
-- Production-quality SQL schema setup for a clinic queue management system.

-- Enable standard UUID generation functions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =========================================================================
-- 1. UTILITY FUNCTIONS & TRIGGERS
-- =========================================================================

-- Reusable function to automatically update updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================================================================
-- 2. TABLE DEFINITIONS
-- =========================================================================

-- Table: clinics
CREATE TABLE clinics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_clinics_updated_at
BEFORE UPDATE ON clinics
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: clinic_settings
CREATE TABLE clinic_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE UNIQUE,
    default_consult_duration INTEGER NOT NULL DEFAULT 600 CHECK (default_consult_duration > 0),
    warning_threshold INTEGER NOT NULL DEFAULT 2 CHECK (warning_threshold >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_clinic_settings_updated_at
BEFORE UPDATE ON clinic_settings
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: doctors
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'on_break', 'away', 'inactive')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_doctors_updated_at
BEFORE UPDATE ON doctors
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: patients
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_number VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    priority VARCHAR(50) NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'senior', 'emergency')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_patients_updated_at
BEFORE UPDATE ON patients
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: queue_entries
CREATE TABLE queue_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
    position INTEGER NOT NULL CHECK (position >= 0),
    status VARCHAR(50) NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'called', 'consulting', 'completed', 'skipped')),
    estimated_wait_time INTEGER NOT NULL DEFAULT 0 CHECK (estimated_wait_time >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    called_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_queue_entries_updated_at
BEFORE UPDATE ON queue_entries
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: consultations
CREATE TABLE consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE,
    duration INTEGER CHECK (duration >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_consultations_updated_at
BEFORE UPDATE ON consultations
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: queue_metrics
CREATE TABLE queue_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE UNIQUE,
    avg_wait_time INTEGER NOT NULL DEFAULT 0 CHECK (avg_wait_time >= 0),
    patients_served INTEGER NOT NULL DEFAULT 0 CHECK (patients_served >= 0),
    crowd_status VARCHAR(50) NOT NULL DEFAULT 'low' CHECK (crowd_status IN ('low', 'moderate', 'high')),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_queue_metrics_updated_at
BEFORE UPDATE ON queue_metrics
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: display_state
CREATE TABLE display_state (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE UNIQUE,
    current_token_number VARCHAR(50),
    current_doctor_name VARCHAR(255),
    current_room_number VARCHAR(50),
    recall_trigger BOOLEAN NOT NULL DEFAULT FALSE,
    last_called_tokens JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_display_state_updated_at
BEFORE UPDATE ON display_state
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();


-- Table: queue_logs
-- Audit table: tracks transaction logs. We don't implement an ON UPDATE trigger 
-- on logs to enforce immutability of audit history.
CREATE TABLE queue_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
    queue_entry_id UUID REFERENCES queue_entries(id) ON DELETE SET NULL,
    patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    performed_by VARCHAR(100) NOT NULL,
    previous_state JSONB DEFAULT '{}'::jsonb,
    new_state JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- =========================================================================
-- 3. INDEXES SETUP (Performance Optimization)
-- =========================================================================

-- Optimizes active queue checks filter by clinic branch and status (e.g. waiting list displays)
CREATE INDEX idx_queue_clinic_status ON queue_entries(clinic_id, status);

-- Optimizes sort indexing when calculating next-in-line positions
CREATE INDEX idx_queue_position ON queue_entries(position);

-- Optimizes quick token queries for patients checking wait status via token codes
CREATE INDEX idx_patients_token ON patients(token_number);

-- Optimizes query retrieval for log history associated with specific queue entries
CREATE INDEX idx_logs_queue ON queue_logs(queue_entry_id);

-- Optimizes filtering doctors active in a specific clinic branch
CREATE INDEX idx_doctors_clinic ON doctors(clinic_id);
