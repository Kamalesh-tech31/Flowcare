# FlowCare: API Endpoints Specification

All API endpoints are prefixed with `/api` and operate against the global queue.

---

## 1. Queue Status & Tracking APIs

### Get Global Queue State
* **Endpoint**: `GET /api/queue/current`
* **Description**: Retrieves the current global queue, including waiting, called, and skipped entries.
* **Response**: `200 OK`
```json
[
  {
    "id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290",
    "patient_id": "e3b0c442-98fc-1c14-9afb-f389203c2001",
    "position": 1,
    "status": "waiting",
    "estimated_wait_time": 180,
    "created_at": "2026-06-20T10:00:00.000Z",
    "called_at": null,
    "updated_at": "2026-06-20T10:00:00.000Z",
    "patients": {
      "id": "e3b0c442-98fc-1c14-9afb-f389203c2001",
      "token_number": "E-106",
      "name": "Jane Doe",
      "priority": "emergency"
    }
  }
]
```

### Get Patient Tracking by Token
* **Endpoint**: `GET /api/queue/track/:token`
* **Description**: Returns the tracking status for a specific token number.
* **Response**: `200 OK`
```json
{
  "token": "N-102",
  "name": "David Smith",
  "priority": "normal",
  "status": "waiting",
  "position": 2,
  "patientsAhead": 1,
  "estimatedWaitMinutes": 16,
  "expectedTurn": "2026-06-20T10:25:00.000Z",
  "queueProgress": 80
}
```

---

## 2. Receptionist & Operator APIs

### Add Patient to Queue
* **Endpoint**: `POST /api/queue/add`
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

### Call Next Patient
* **Endpoint**: `POST /api/queue/call-next`
* **Description**: Calls the next waiting patient in the global queue.
* **Response**: `200 OK`
```json
{
  "status": "called",
  "token_number": "E-106",
  "called_at": "2026-06-20T10:05:00.000Z",
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290"
}
```

### Undo Last Call
* **Endpoint**: `POST /api/queue/undo-call`
* **Description**: Reverts the most recent called entry back into the waiting queue.
* **Response**: `200 OK`
```json
{
  "status": "undone",
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290"
}
```

### Recall Patient
* **Endpoint**: `POST /api/queue/recall`
* **Payload**:
```json
{
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290"
}
```
* **Response**: `200 OK`
```json
{
  "status": "recalled",
  "token": "E-106"
}
```

### Mark Patient as Missed
* **Endpoint**: `POST /api/queue/mark-missed`
* **Payload**:
```json
{
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290"
}
```
* **Response**: `200 OK`
```json
{
  "status": "skipped",
  "queue_entry_id": "d7a4f5b2-38e2-47ef-802b-2fcd62a6b290",
  "token_number": "E-106"
}
```

---

## 3. Global Queue Notes

- The API operates against a single global queue.
- Real-time updates are broadcast globally using `queue_updated` and `token_called` events.
- There are no room-specific subscriptions in this version.
