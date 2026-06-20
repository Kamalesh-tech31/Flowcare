# FlowCare: Database Schema Design

FlowCare uses **Supabase PostgreSQL** to store relational entities, ensure consistency during priority queue updates, and track transaction logs for analytics.

## Entity Relationship Diagram

```mermaid
erDiagram
    clinics ||--o{ doctors : employs
    clinics ||--o{ queue_entries : contains
    clinics ||--o{ queue_metrics : tracks
    clinics ||--o{ display_state : configures
    clinics ||--o{ clinic_settings : configures
    clinics ||--o{ queue_logs : logs
    doctors ||--o{ queue_entries : handles
    doctors ||--o{ consultations : conducts
    patients ||--o{ queue_entries : submits
    patients ||--o{ consultations : attends

    clinics {
        uuid id PK
        varchar name
        timestamp created_at
        timestamp updated_at
    }

    clinic_settings {
        uuid id PK
        uuid clinic_id FK
        integer default_consult_duration
        integer warning_threshold
        timestamp created_at
        timestamp updated_at
    }

    doctors {
        uuid id PK
        uuid clinic_id FK
        varchar name
        varchar status
        timestamp created_at
    }

    patients {
        uuid id PK
        varchar token_number
        varchar name
        varchar priority
        timestamp created_at
    }

    queue_entries {
        uuid id PK
        uuid clinic_id FK
        uuid patient_id FK
        uuid doctor_id FK
        integer position
        varchar status
        integer estimated_wait_time
        timestamp created_at
        timestamp called_at
    }

    consultations {
        uuid id PK
        uuid patient_id FK
        uuid doctor_id FK
        timestamp start_time
        timestamp end_time
        integer duration
    }

    queue_metrics {
        uuid id PK
        uuid clinic_id FK
        integer avg_wait_time
        integer patients_served
        varchar crowd_status
        timestamp updated_at
    }

    display_state {
        uuid id PK
        uuid clinic_id FK
        varchar current_token_number
        varchar current_doctor_name
        varchar current_room_number
        boolean recall_trigger
        jsonb last_called_tokens
        timestamp updated_at
    }

    queue_logs {
        uuid id PK
        uuid clinic_id FK
        uuid queue_entry_id FK
        uuid patient_id FK
        varchar action
        varchar performed_by
        jsonb previous_state
        jsonb new_state
        timestamp created_at
    }
```

---

## Tables Definition

### 1. clinics
Tracks clinic branches/locations.
- `id` (UUID, Primary Key): Unique identifier.
- `name` (VARCHAR(255), Not Null): The name of the clinic branch (e.g. "FlowCare Downtown Branch").
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Creation timestamp.
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Modification timestamp.

### 2. clinic_settings
Manages clinic-level behavior configurations and wait time parameters.
- `id` (UUID, Primary Key): Unique identifier.
- `clinic_id` (UUID, Foreign Key references `clinics.id`): Associated clinic.
- `default_consult_duration` (INTEGER, Default `600`): Default consult session duration fallback value in seconds.
- `warning_threshold` (INTEGER, Default `2`): Position threshold (e.g., <= 2) to trigger standby notifications to patients.
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Creation timestamp.
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Modification timestamp.

### 3. doctors
Tracks clinic physicians and availability states.
- `id` (UUID, Primary Key): Unique identifier.
- `clinic_id` (UUID, Foreign Key references `clinics.id`): Associated clinic.
- `name` (VARCHAR(255), Not Null): Doctor's name.
- `status` (VARCHAR(50), Default `'inactive'`): Current operational status:
  - `'active'` (present and conducting consultations)
  - `'on_break'` (temporarily unavailable; queue calculation ignores this doctor)
  - `'away'` (stepped away)
  - `'inactive'` (logged out / shift finished)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Creation timestamp.

### 4. patients
Stores patients checked in for the day.
- `id` (UUID, Primary Key): Unique identifier.
- `token_number` (VARCHAR(50), Not Null): Alphanumeric code printed on tickets:
  - Format: `[PriorityCode]-[Serial]` (e.g., `E-101` for Emergency, `S-102` for Senior, `N-103` for Normal).
- `name` (VARCHAR(255), Not Null): Patient's name or code.
- `priority` (VARCHAR(50), Default `'normal'`): Priority category (`'normal'`, `'senior'`, `'emergency'`).
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Check-in timestamp.

### 5. queue_entries
Stores active wait states, token ordering, and time estimates.
- `id` (UUID, Primary Key): Unique identifier.
- `clinic_id` (UUID, Foreign Key references `clinics.id`): Associated clinic.
- `patient_id` (UUID, Foreign Key references `patients.id`): Checked-in patient.
- `doctor_id` (UUID, Foreign Key references `doctors.id`, Nullable): Assigned doctor. Set when called or consulting.
- `position` (INTEGER, Not Null): Active queue placement (e.g. 1 represents next-in-line). Defaults to end of queue and gets recalculated on priority shifts.
- `status` (VARCHAR(50), Default `'waiting'`): Active state of the token:
  - `'waiting'` (in queue, wait-time recalculation applies)
  - `'called'` (called to room, flashing on TV)
  - `'consulting'` (actively inside consulting room with doctor)
  - `'completed'` (consultation finished, checked out)
  - `'skipped'` (marked absent during call)
- `estimated_wait_time` (INTEGER, Default `0`): Latest estimated wait time in seconds calculated for this patient.
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Position creation timestamp.
- `called_at` (TIMESTAMP WITH TIME ZONE, Nullable): Time when status updated to `'called'`.

### 6. consultations
Details actual consulting sessions used for calculating wait times.
- `id` (UUID, Primary Key): Unique identifier.
- `patient_id` (UUID, Foreign Key references `patients.id`): Associated patient.
- `doctor_id` (UUID, Foreign Key references `doctors.id`): Doctor conducting consultation.
- `start_time` (TIMESTAMP WITH TIME ZONE, Not Null): Time the consultation began.
- `end_time` (TIMESTAMP WITH TIME ZONE, Nullable): Time the consultation concluded.
- `duration` (INTEGER, Nullable): Session duration in seconds (`end_time` - `start_time`).

### 7. queue_metrics
Maintains computed running aggregates for quick dashboard loads.
- `id` (UUID, Primary Key): Unique identifier.
- `clinic_id` (UUID, Foreign Key references `clinics.id`): Associated clinic.
- `avg_wait_time` (INTEGER, Default `0`): Historical rolling average wait time in seconds.
- `patients_served` (INTEGER, Default `0`): Total completed consultations today.
- `crowd_status` (VARCHAR(50), Default `'low'`): Load state: `'low'`, `'moderate'`, or `'high'`.
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Last refresh.

### 8. display_state
Stores the current screen output state of the clinic's TV Display.
- `id` (UUID, Primary Key): Unique identifier.
- `clinic_id` (UUID, Foreign Key references `clinics.id`, Unique): Active clinic link.
- `current_token_number` (VARCHAR(50), Nullable): The token currently flashing.
- `current_doctor_name` (VARCHAR(255), Nullable): Doctor calling the patient.
- `current_room_number` (VARCHAR(50), Nullable): Location room number.
- `recall_trigger` (BOOLEAN, Default `false`): Flips to trigger audio chime replay on active screens.
- `last_called_tokens` (JSONB, Default `'[]'`): Array of recently called tokens for history sidebar.
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Update timestamp.

### 9. queue_logs
Maintains a log history for auditing queue actions and loading metrics analytics.
- `id` (UUID, Primary Key): Unique identifier.
- `clinic_id` (UUID, Foreign Key references `clinics.id`): Clinic context.
- `queue_entry_id` (UUID, Foreign Key references `queue_entries.id`, Nullable): Action subject.
- `patient_id` (UUID, Foreign Key references `patients.id`, Nullable): Associated patient.
- `action` (VARCHAR(100), Not Null): Transition action keyword (`'token_created'`, `'called'`, `'consult_started'`, `'consult_completed'`, `'skipped'`).
- `performed_by` (VARCHAR(100), Not Null): Identifies executor (e.g. `'receptionist'`, `'doctor:uuid'`, `'system'`).
- `previous_state` (JSONB, Nullable): Pre-update row state snapshot.
- `new_state` (JSONB, Nullable): Post-update row state snapshot.
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`): Log timestamp.
