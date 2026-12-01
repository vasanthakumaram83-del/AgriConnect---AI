import React, { createContext, useContext, useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { createSocketConnection } from '../config/socket';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface SocketContextValue {
  socket: Socket | null;
  connected: boolean;
  joinProduct: (productId: string) => void;
  leaveProduct: (productId: string) => void;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  connected: false,
  joinProduct: () => undefined,
  leaveProduct: () => undefined,
});

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = createSocketConnection(token);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('notification:new', (payload: { notification?: { title?: string } }) => {
      if (payload?.notification?.title) {
        toast.success(payload.notification.title, { icon: '🔔' });
      }
    });
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [token]);

  const joinProduct = (productId: string) => {
    socket?.emit('join:product', productId);
  };

  const leaveProduct = (productId: string) => {
    socket?.emit('leave:product', productId);
  };

  return (
    <SocketContext.Provider value={{ socket, connected, joinProduct, leaveProduct }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
