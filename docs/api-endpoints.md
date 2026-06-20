# FlowCare: API Endpoints Specification

All API endpoints must be prefixed with `/api` and communicate using standard JSON formats.

---

## 1. Public & Patient Tracker APIs

### Get Clinics
* **Endpoint**: `GET /api/clinics`
* **Response**: `200 OK`
```json
[
  {
    "id": "7a9b0c2d-1234-5678-90ab-cdef12345678",
    "name": "FlowCare Downtown Branch",
    "created_at": "2026-06-20T10:00:00.000Z"
  }
]
```

### Get Active Clinic Queue (For TV Display & Trackers)
* **Endpoint**: `GET /api/clinics/:clinic_id/queue`
* **Response**: `200 OK`
```json
{
  "display": {
    "current_token_number": "E-105",
    "current_doctor_name": "Dr. Sarah Jenkins",
    "current_room_number": "Room 3",
    "recall_trigger": false,
    "last_called_tokens": [
      { "token": "S-104", "doctor": "Dr. Adam Lee", "room": "Room 1" },
      { "token": "N-101", "doctor": "Dr. Sarah Jenkins", "room": "Room 3" }
    ]
  },
  "waiting_list": [
    {
      "queue_entry_id": "8b0c1d2e-3456-7890-abcd-ef1234567890",
      "token_number": "S-106",
      "patient_name": "Alice Peterson",
      "priority": "senior",
      "position": 1,
      "estimated_wait_time": 420
    },
    {
      "queue_entry_id": "9c1d2e3f-4567-8901-bcde-f12345678901",
      "token_number": "N-102",
      "patient_name": "David Smith",
      "priority": "normal",
      "position": 2,
      "estimated_wait_time": 950
    }
  ]
}
```

### Get Patient Individual Status
* **Endpoint**: `GET /api/patients/:patient_id/status`
* **Response**: `200 OK`
```json
{
  "patient_id": "5f6g7h8i-9012-3456-7890-abcdef123456",
  "name": "David Smith",
  "token_number": "N-102",
  "priority": "normal",
  "queue_status": "waiting",
  "position": 2,
  "estimated_wait_time": 950,
  "assigned_doctor": null
}
```

---

## 2. Receptionist Dashboard APIs

### Issue New Token (Check-in Patient)
* **Endpoint**: `POST /api/clinics/:clinic_id/queue/token`
* **Payload**:
```json
{
  "name": "Jane Doe",
  "priority": "emergency"
}
```
* **Response**: `201 Created`
```json
{
  "patient_id": "e3b0c442-98fc-1c14-9afb-f389203c2001",
  "token_number": "E-106",
  "name": "Jane Doe",
  "priority": "emergency",
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290",
  "position": 1,
  "estimated_wait_time": 180
}
```
* **Side-effects**: 
  - Dynamic queue re-sorting.
  - Updates all `estimated_wait_time` fields in `queue_entries`.
  - Emits `queue_updated` websocket message to clinic room.

### Call Patient Token
* **Endpoint**: `POST /api/queue/:queue_entry_id/call`
* **Payload**:
```json
{
  "doctor_id": "3a4b5c6d-7890-1234-5678-90abcdef1234",
  "room_number": "Room 5"
}
```
* **Response**: `200 OK`
```json
{
  "status": "called",
  "token_number": "E-106",
  "room_number": "Room 5",
  "called_at": "2026-06-20T10:05:00.000Z"
}
```
* **Side-effects**:
  - Updates `queue_entries` row status and sets `called_at`.
  - Updates clinic `display_state` row.
  - Broadcasts `token_called` websocket alert.

### Skip Patient Token (No Show)
* **Endpoint**: `POST /api/queue/:queue_entry_id/skip`
* **Response**: `200 OK`
```json
{
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290",
  "status": "skipped"
}
```
* **Side-effects**:
  - Sets state to `'skipped'`.
  - Shifts remaining patients' positions up.
  - Recalculates remaining wait times and emits `queue_updated`.

---

## 3. Doctor Control APIs

### Update Availability Status
* **Endpoint**: `PATCH /api/doctors/:doctor_id/status`
* **Payload**:
```json
{
  "status": "active"
}
```
* **Response**: `200 OK`
```json
{
  "doctor_id": "3a4b5c6d-7890-1234-5678-90abcdef1234",
  "status": "active"
}
```
* **Side-effects**:
  - Triggers update of estimated wait times (since `ActiveDoctors` changes).
  - Emits `doctor_status_changed` websocket.

### Start Patient Consultation
* **Endpoint**: `POST /api/queue/:queue_entry_id/start-consult`
* **Payload**:
```json
{
  "doctor_id": "3a4b5c6d-7890-1234-5678-90abcdef1234"
}
```
* **Response**: `200 OK`
```json
{
  "consultation_id": "1e2f3g4h-5678-9012-3456-7890abcdef12",
  "status": "consulting",
  "start_time": "2026-06-20T10:06:12.000Z"
}
```

### Complete Consultation (Checkout)
* **Endpoint**: `POST /api/queue/:queue_entry_id/complete-consult`
* **Response**: `200 OK`
```json
{
  "consultation_id": "1e2f3g4h-5678-9012-3456-7890abcdef12",
  "status": "completed",
  "duration_seconds": 580
}
```
* **Side-effects**:
  - Updates `consultations` database record.
  - Updates `queue_metrics` (avg wait time, patients served).
  - Emits `queue_updated`.

---

## 4. Analytics & Insights APIs

### Get Executive Dashboard
* **Endpoint**: `GET /api/analytics/dashboard?clinic_id=:clinic_id`
* **Response**: `200 OK`
```json
{
  "clinic_id": "7a9b0c2d-1234-5678-90ab-cdef12345678",
  "date": "2026-06-20",
  "summary": {
    "total_patients_served": 48,
    "active_doctors_count": 4,
    "current_queue_length": 14,
    "overall_avg_wait_minutes": 15.4
  },
  "priority_distribution": {
    "emergency": 1,
    "senior": 3,
    "normal": 10
  }
}
```

### Get Queue Optimization Insights
* **Endpoint**: `GET /api/queue/insights?clinic_id=:clinic_id`
* **Response**: `200 OK`
```json
{
  "bottleneck_alerts": [
    {
      "type": "HIGH_CROWDING",
      "severity": "warning",
      "message": "Peak check-in activity detected between 10:00 AM and 11:30 AM."
    }
  ],
  "doctor_performance": [
    {
      "doctor_id": "3a4b5c6d-7890-1234-5678-90abcdef1234",
      "doctor_name": "Dr. Sarah Jenkins",
      "avg_consult_duration_seconds": 490,
      "patients_served_today": 16
    }
  ],
  "hourly_throughput": {
    "09:00": 8,
    "10:00": 12,
    "11:00": 10,
    "12:00": 6
  }
}
```
