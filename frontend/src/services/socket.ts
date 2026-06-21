import { io, Socket } from 'socket.io-client';
import { env } from '../config/env';

let socket: Socket | null = null;

export const socketService = {
  // Connect to the socket server
  connectSocket: (clinicId?: string): Socket => {
    if (!socket) {
      console.log(`[Socket] Connecting to socket server at: ${env.SOCKET_URL}`);
      socket = io(env.SOCKET_URL, {
        transports: ['websocket', 'polling'],
        autoConnect: true,
      });

      socket.on('connect', () => {
        console.log(`[Socket] Connected to server, ID: ${socket?.id}`);
        if (clinicId) {
          socketService.joinClinic(clinicId);
        }
      });

      socket.on('disconnect', (reason) => {
        console.log(`[Socket] Disconnected from server. Reason: ${reason}`);
      });

      socket.on('connect_error', (err) => {
        console.error('[Socket] Connection error:', err);
      });
    } else if (clinicId) {
      socketService.joinClinic(clinicId);
    }
    return socket;
  },

  // Disconnect from the socket server
  disconnectSocket: (): void => {
    if (socket) {
      console.log('[Socket] Disconnecting socket connection...');
      socket.disconnect();
      socket = null;
    }
  },

  // Join a clinic channel
  joinClinic: (clinicId: string): void => {
    if (socket && socket.connected) {
      console.log(`[Socket] Joining clinic channel: clinic:${clinicId}`);
      socket.emit('join_clinic', { clinicId });
    } else {
      console.warn('[Socket] Cannot join clinic: socket not connected. Connecting first...');
      socketService.connectSocket(clinicId);
    }
  },

  // Subscribe to queue updates
  subscribeToQueueUpdated: (callback: (payload: any) => void): (() => void) => {
    const activeSocket = socket || socketService.connectSocket();
    console.log('[Socket] Subscribing to queue_updated');
    activeSocket.on('queue_updated', callback);
    return () => {
      console.log('[Socket] Unsubscribing from queue_updated');
      activeSocket.off('queue_updated', callback);
    };
  },

  // Subscribe to token calls (for TV Announcement sound/speech)
  subscribeToTokenCalled: (callback: (payload: { tokenNumber: string; doctorName: string; roomNumber: string }) => void): (() => void) => {
    const activeSocket = socket || socketService.connectSocket();
    console.log('[Socket] Subscribing to token_called');
    activeSocket.on('token_called', callback);
    return () => {
      console.log('[Socket] Unsubscribing from token_called');
      activeSocket.off('token_called', callback);
    };
  }
};
