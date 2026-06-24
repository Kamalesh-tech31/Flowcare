# FlowCare: Global Queue Socket Events

FlowCare now operates as a single global queue with real-time broadcasts sent to all connected clients. There are no clinic rooms or room-specific subscriptions in this deployment.

---

## 1. Connection

Clients connect to Socket.io using the backend socket host:

```javascript
const socket = io("http://localhost:5000");
```

## 2. Server-to-Client Events

### `queue_updated`
Broadcast when the global queue state changes — new check-ins, reorders, skips, recalls, or token calls.
* **Payload**: Optional. Clients should refresh queue state when they receive this event.

### `token_called`
Broadcast whenever a new token is called in the global queue.
* **Payload**:
```json
{
  "tokenNumber": "E-106"
}
```

---

## 3. Client Behavior

- All clients receive the same global queue broadcasts.
- No `join_clinic` or `join_doctor` event is required.
- UI clients should reload their queue state on `queue_updated` and trigger sound/visual alerts on `token_called`.
