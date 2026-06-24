-- FlowCare: Global Queue Supabase PostgreSQL Schema
-- This schema defines the current single-instance global queue model.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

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
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position >= 0),
    status VARCHAR(50) NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'called', 'completed', 'skipped')),
    estimated_wait_time INTEGER NOT NULL DEFAULT 0 CHECK (estimated_wait_time >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    called_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_queue_entries_updated_at
BEFORE UPDATE ON queue_entries
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Table: consultations
CREATE TABLE consultations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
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
    current_token_number VARCHAR(50),
    recall_trigger BOOLEAN NOT NULL DEFAULT FALSE,
    last_called_tokens JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

CREATE TRIGGER trigger_update_display_state_updated_at
BEFORE UPDATE ON display_state
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Table: queue_logs
CREATE TABLE queue_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_entry_id UUID REFERENCES queue_entries(id) ON DELETE SET NULL,
    patient_id UUID REFERENCES patients(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    performed_by VARCHAR(100) NOT NULL,
    previous_state JSONB DEFAULT '{}'::jsonb,
    new_state JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX idx_queue_position ON queue_entries(position);
CREATE INDEX idx_patients_token ON patients(token_number);
CREATE INDEX idx_logs_queue ON queue_logs(queue_entry_id);
