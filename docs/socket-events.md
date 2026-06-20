# FlowCare: Real-Time Socket.io Events Blueprint

Socket.io enables real-time synchronization between the receptionist deck, consulting doctors, the TV display dashboard, and waiting patients.

---

## 1. Connection & Room Setup

To partition messages by facility, clients subscribe to clinic rooms immediately after establishing a socket connection.

```javascript
// Patient, TV Display, or Desk connects:
const socket = io("http://localhost:5000");

// Subscribe to clinic updates
socket.emit("join_clinic", { clinicId: "7a9b0c2d-1234-5678-90ab-cdef12345678" });
```

---

## 2. Client-to-Server Events

### `join_clinic`
Enrolls the socket into a room for targeted broadcasts.
* **Payload**:
```json
{
  "clinicId": "uuid"
}
```

---

## 3. Server-to-Client Events (Broadcast within Clinic Room)

### `queue_updated`
Broadcast to all subscribers in the clinic room whenever a token status changes, a new patient checks in, or a consultation starts/stops. Tells applications to reload queue tables.
* **Payload**:
```json
{
  "clinicId": "uuid",
  "waitingList": [
    {
      "queue_entry_id": "8b0c1d2e-...",
      "token_number": "S-106",
      "patient_name": "Alice Peterson",
      "position": 1,
      "estimated_wait_time": 420
    }
  ]
}
```

### `token_called`
Broadcast to the room when a patient is called. TV displays catch this event to chime, display visual alerts, and play a text-to-speech announcement.
* **Payload**:
```json
{
  "tokenNumber": "E-106",
  "doctorName": "Dr. Sarah Jenkins",
  "roomNumber": "Room 5"
}
```

### `doctor_status_changed`
Emitted to update the doctor status board in real time.
* **Payload**:
```json
{
  "doctorId": "3a4b5c6d-...",
  "doctorName": "Dr. Adam Lee",
  "status": "on_break"
}
```

---

## 4. Server-to-Client Events (Targeted Patient Delivery)

### `patient_turn_warning`
Sent privately to a patient client via their individual Socket ID when their queue position gets close to the head (`position <= 2`). This tells the patient's phone to vibrate/alert them to walk to the waiting lobby.
* **Trigger condition**: Recalculated after queue alterations. The server inspects if any client socket associated with a patient has their `position` updated to `2` or `1`.
* **Payload**:
```json
{
  "patientId": "5f6g7h8i-9012-3456-7890-abcdef123456",
  "position": 2,
  "message": "Your turn is approaching! Please stand by the designated consulting room."
}
```
* **Implementation Note**: In order for the server to send this message to the individual client, the server must keep a map of `patientId` -> `socket.id` inside its memory space upon initial connection or token status requests.
