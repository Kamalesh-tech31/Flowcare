# FlowCare

FlowCare is a full-stack health and care coordination application designed to provide real-time care updates, secure communication, and efficient workflows.

## Technology Stack

- **Monorepo Manager**: npm Workspaces
- **Frontend**: React + Vite + Tailwind CSS (v3) + Socket.io-client
- **Backend**: Node.js + Express + Socket.io + Supabase PostgreSQL
- **Database / Auth**: Supabase
- **Language**: TypeScript

## Project Structure

- `frontend/`: React single page application built with Vite and Tailwind CSS.
- `backend/`: Node.js Express server configured with Socket.io for real-time capabilities.
- `shared/`: Shared TypeScript models, interfaces, and helper schemas utilized by both frontend and backend.

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm (v9 or higher recommended)

### Installation
From the root directory, install all dependencies:
```bash
npm install
```

### Running the Application

To run both frontend and backend concurrently in development mode:
```bash
npm run dev
```

Alternatively, run them separately:
- **Frontend Only**: `npm run dev:frontend`
- **Backend Only**: `npm run dev:backend`

### Environment Variables
Duplicate the `.env.example` file in the root, `/frontend`, and `/backend` folders and rename them to `.env` with your credentials:
- **Frontend**: Set Supabase client keys and the API URL.
- **Backend**: Set the server PORT, Socket CORS configs, and Supabase service role keys.
