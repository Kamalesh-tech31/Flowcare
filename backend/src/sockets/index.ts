import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { TokenCalledPayload } from '../types/socket';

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

    socket.on('disconnect', () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): Server => {
  if (!io) {
    throw new Error('Socket.io has not been initialized. Please call initSocket(server) first.');
  }
  return io;
};

export const emitQueueUpdated = (): void => {
  getIO().emit('queue_updated');
};

export const emitTokenCalled = (payload: TokenCalledPayload): void => {
  getIO().emit('token_called', payload);
};
