import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './env';

let io: Server | null = null;
const connectedUsers = new Map<string, Set<string>>();

export function initSocket(httpServer: HttpServer): Server {
  const allowedOrigins = [
    env.clientUrl,
    'http://localhost',
    'https://localhost',
    'capacitor://localhost',
    'http://localhost:5173',
  ];
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (typeof token === 'string' && token.length > 0) {
      try {
        const decoded = jwt.verify(token, env.jwtSecret) as { userId: string; role: string };
        socket.data.userId = decoded.userId;
        socket.data.role = decoded.role;
      } catch {
        // Allow anonymous read-only viewing of public bidding rooms
      }
    }
    next();
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      if (!connectedUsers.has(userId)) {
        connectedUsers.set(userId, new Set());
      }
      connectedUsers.get(userId)!.add(socket.id);
      socket.join(`user:${userId}`);
    }

    socket.on('join:product', (productId: string) => {
      if (typeof productId === 'string' && productId.trim()) {
        socket.join(`product:${productId}`);
      }
    });

    socket.on('leave:product', (productId: string) => {
      if (typeof productId === 'string' && productId.trim()) {
        socket.leave(`product:${productId}`);
      }
    });

    socket.on('disconnect', () => {
      if (userId && connectedUsers.has(userId)) {
        const sockets = connectedUsers.get(userId)!;
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          connectedUsers.delete(userId);
        }
      }
    });
  });

  return io;
}

export function getIO(): Server | null {
  return io;
}

export function emitToProduct(productId: string, event: string, payload: unknown): void {
  io?.to(`product:${productId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit(event, payload);
}

export function emitMarketUpdate(event: 'market:updated' | 'market:locations_updated', payload?: unknown): void {
  io?.emit(event, payload ?? { timestamp: new Date().toISOString() });
}
