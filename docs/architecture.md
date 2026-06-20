# FlowCare: Architecture & System Design

FlowCare is a real-time clinic queue management system built for speed, transparency, and clinical efficiency. It helps patients track their wait times dynamically, assists receptionists in scheduling tokens, keeps TV displays synchronized, and monitors doctor availability status.

## High-Level Architecture

The system is designed as a unified monorepo with three logical layers:
1. **Frontend Client (React + Vite + Tailwind CSS)**:
   - **Receptionist Dashboard**: Handles token generation, patient priority management, doctor calls, skip controls, and checkout operations.
   - **TV Display Dashboard**: Shows the active tokens, currently consulting doctors, room numbers, and visual/audio alert triggers.
   - **Patient Tracker Interface**: Mobile-friendly view showing current token position, estimated wait time, and room alerts.
2. **Backend Service (Node.js + Express + Socket.io)**:
   - **REST API Server**: Handles standard CRUD operations (doctor status, configuration updates, queue token creation, analytics compiles).
   - **Real-Time Websocket Coordinator**: Handles live event broadcasting, room subscriptions (`clinic:id`), and targeted notification alerts.
3. **Database & Storage Layer (Supabase PostgreSQL)**:
   - **Data Store**: Manages persistence for clinics, doctors, patients, queue logs, and active consultations.
   - **Real-Time sync**: Provides a relational store with transactions to manage strict sequential order updates.

```mermaid
graph TD
    subgraph Client Apps
        A[Receptionist Dashboard]
        B[TV Display View]
        C[Patient Mobile App]
    end

    subgraph Backend APIs & Websockets
        D[Express REST Endpoints]
        E[Socket.io Broker]
    end

    subgraph Database Layer
        F[(Supabase PostgreSQL)]
    end

    A -->|HTTP POST/PATCH| D
    B -->|WS Subscription| E
    C -->|WS Subscription / HTTP GET| D
    C -.->|WS Alerts| E
    D -->|SQL Queries / Transaction| F
    E -->|Broadcast room events| A
    E -->|Broadcast room events| B
    E -->|Direct alerts| C
```

## System Workflow & Room Segmentation

To optimize throughput and ensure security in a multi-tenant clinic context, real-time messaging is isolated into clinic-level namespaces or rooms.

### 1. Receptionist Check-in Flow
- The Receptionist creates a new patient token via `POST /api/clinics/:id/queue/token`.
- The database creates `patients` and `queue_entries` rows, dynamically placing the token in the queue based on priority weight.
- The server pushes a `queue_updated` event to the `clinic:clinic_id` room.

### 2. TV Display Announcement Flow
- When a doctor selects "Call Next Patient", the system updates the `display_state` table for the clinic.
- A `token_called` event is emitted via Socket.io containing `{ tokenNumber, doctorName, room }`.
- The TV display client receives the packet, highlights the token prominently, and plays an audio-synthesized announcement (Text-to-Speech).

### 3. Patient Tracking Flow
- Patients scan a QR code on their token receipt to open the mobile web view.
- The patient app connects to Socket.io and listens for updates to their position.
- If a patient's position changes and falls below or equals `2`, the server emits a direct `patient_turn_warning` socket message to warn the patient to stand by.
