import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env.js';

let io: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean);

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    socket.emit('connected', {
      status: 'live',
      timestamp: new Date().toISOString(),
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export function emitEvent(event: string, payload: unknown): void {
  if (io) {
    io.emit(event, payload);
  }
}
