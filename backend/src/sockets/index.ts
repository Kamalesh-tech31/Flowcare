import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { TokenCalledPayload, QueueUpdatedPayload, PatientTurnWarningPayload, DoctorStatusChangedPayload } from '../types/socket';

let io: Server;

export const initSocket = (server: HttpServer): Server => {
  io = new Server(server, {
    cors: {
      origin: '*', // Customize this for production configurations
      methods: ['GET', 'POST', 'PATCH'],
    },
  });

  io.on('connection', (socket: Socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Join a room specific to a clinic to isolate broadcast data
    socket.on('join_clinic', ({ clinicId }: { clinicId: string }) => {
      if (clinicId) {
        const roomName = `clinic:${clinicId}`;
        socket.join(roomName);
        console.log(`[Socket.io] Client ${socket.id} joined room: ${roomName}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

// Returns initialized Socket.io instance
export const getIO = (): Server => {
  if (!io) {
    throw new Error('Socket.io has not been initialized. Please call initSocket(server) first.');
  }
  return io;
};

// Utilities to emit events back to rooms/clients
export const emitQueueUpdated = (clinicId: string, payload: QueueUpdatedPayload): void => {
  getIO().to(`clinic:${clinicId}`).emit('queue_updated', payload);
};

export const emitTokenCalled = (clinicId: string, payload: TokenCalledPayload): void => {
  getIO().to(`clinic:${clinicId}`).emit('token_called', payload);
};

export const emitDoctorStatusChanged = (clinicId: string, payload: DoctorStatusChangedPayload): void => {
  getIO().to(`clinic:${clinicId}`).emit('doctor_status_changed', payload);
};

// In real applications, the server holds a map of patientId -> client socket ID
// to send targeted warnings privately.
export const emitPatientWarning = (clientSocketId: string, payload: PatientTurnWarningPayload): void => {
  getIO().to(clientSocketId).emit('patient_turn_warning', payload);
};
