# FlowCare: Database Schema Design

FlowCare uses **Supabase PostgreSQL** to store the global queue state and support fast, consistent queue updates.

## Entity Relationship Diagram

```mermaid
erDiagram
    patients ||--o{ queue_entries : submits
    patients ||--o{ consultations : attends
    queue_entries ||--o{ queue_logs : logs

    patients {
        uuid id PK
        varchar token_number
        varchar name
        varchar priority
        timestamp created_at
        timestamp updated_at
    }

    queue_entries {
        uuid id PK
        uuid patient_id FK
        integer position
        varchar status
        integer estimated_wait_time
        timestamp created_at
        timestamp called_at
        timestamp completed_at
        timestamp updated_at
    }

    consultations {
        uuid id PK
        uuid patient_id FK
        timestamp start_time
        timestamp end_time
        integer duration
        timestamp created_at
        timestamp updated_at
    }

    queue_metrics {
        uuid id PK
        integer avg_wait_time
        integer patients_served
        varchar crowd_status
        timestamp updated_at
    }

    display_state {
        uuid id PK
        varchar current_token_number
        boolean recall_trigger
        jsonb last_called_tokens
        timestamp updated_at
    }

    queue_logs {
        uuid id PK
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

### 1. patients
Stores patients checked in to the global queue.
- `id` (UUID, Primary Key)
- `token_number` (VARCHAR(50), Not Null)
- `name` (VARCHAR(255), Not Null)
- `priority` (VARCHAR(50), Default `'normal'`)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)

### 2. queue_entries
Stores active queue tokens, positions, statuses, and wait time estimates.
- `id` (UUID, Primary Key)
- `patient_id` (UUID, Foreign Key references `patients.id`)
- `position` (INTEGER, Not Null)
- `status` (VARCHAR(50), Default `'waiting'`)
- `estimated_wait_time` (INTEGER, Default `0`)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)
- `called_at` (TIMESTAMP WITH TIME ZONE, Nullable)
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)

### 3. consultations
Records completed consults used for wait-time estimation.
- `id` (UUID, Primary Key)
- `patient_id` (UUID, Foreign Key references `patients.id`)
- `start_time` (TIMESTAMP WITH TIME ZONE, Not Null)
- `end_time` (TIMESTAMP WITH TIME ZONE, Nullable)
- `duration` (INTEGER, Nullable)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)

### 4. queue_metrics
Optional global metrics for reporting.
- `id` (UUID, Primary Key)
- `avg_wait_time` (INTEGER, Default `0`)
- `patients_served` (INTEGER, Default `0`)
- `crowd_status` (VARCHAR(50), Default `'low'`)
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)

### 5. display_state
Optional global screen state for dashboards.
- `id` (UUID, Primary Key)
- `current_token_number` (VARCHAR(50), Nullable)
- `recall_trigger` (BOOLEAN, Default `FALSE`)
- `last_called_tokens` (JSONB, Default `'[]'`)
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)

### 6. queue_logs
Audit log table for queue state transitions.
- `id` (UUID, Primary Key)
- `queue_entry_id` (UUID, Foreign Key references `queue_entries.id`, Nullable)
- `patient_id` (UUID, Foreign Key references `patients.id`, Nullable)
- `action` (VARCHAR(100), Not Null)
- `performed_by` (VARCHAR(100), Not Null)
- `previous_state` (JSONB, Default `'{}'`)
- `new_state` (JSONB, Default `'{}'`)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default `NOW()`)
