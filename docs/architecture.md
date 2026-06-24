# FlowCare: Global Queue Architecture

FlowCare now operates as one consolidated global queue system. All clients connect to a shared queue backend and receive the same real-time updates from `queue_updated` and `token_called` broadcasts.

## High-Level Architecture

1. **Frontend Client (React + Vite + Tailwind)**
   - Receptionist Portal for check-ins, calls, recalls, and queue control.
   - TV Display Board for live token announcements.
   - Patient Tracker for live token progress and estimated wait times.

2. **Backend Service (Node.js + Express + Socket.io)**
   - REST API server for queue interactions and status queries.
   - Socket.io broadcaster for global real-time events.
   - Supabase/PostgreSQL persistence for patients, queue entries, consultations, and global queue state.

3. **Database Layer**
   - Stores patient records, queue entries, consultations, and optional global metrics/log state.

## System Workflow

### 1. Patient Check-In
- Receptionist adds a patient via `POST /api/queue/add`.
- The backend stores a patient record, creates a queue entry, recalculates positions, and updates estimated wait times.
- The backend emits `queue_updated` to all clients.

### 2. Calling the Next Patient
- Receptionist triggers `POST /api/queue/call-next`.
- The backend marks the next waiting queue entry as `called`, recalculates the queue, and emits both `queue_updated` and `token_called`.

### 3. Queue Tracking
- Patient tracker clients poll `GET /api/queue/track/:token` for token progress.
- All connected clients listen for `queue_updated` to refresh the displayed queue state.

## Real-Time Broadcasts
- `queue_updated` signals that queue state has changed.
- `token_called` signals that a token was recently called.
- Both events are broadcast globally to every connected client.
