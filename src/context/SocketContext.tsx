import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { useToast } from './ToastContext.js';
import { useAuth } from './AuthContext.js';

type SocketListener = (data: any) => void;

interface SocketContextType {
  isConnected: boolean;
  subscribe: (event: string, callback: SocketListener) => () => void;
  sendPing: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);
  const listenersRef = useRef<Map<string, Set<SocketListener>>>(new Map());
  const { toast, info } = useToast();
  const { currentUser } = useAuth();

  const connect = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    try {
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        console.log('[WS] Connected to African Ideas realtime server');
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          const { type, data } = parsed;

          // Dispatch to subscribers
          const handlers = listenersRef.current.get(type);
          if (handlers) {
            handlers.forEach((fn) => fn(data));
          }

          // Special global popups for incoming customer messages or SLA breaches
          if (type === 'NEW_MESSAGE' && data?.message?.sender_type === 'customer') {
            info(`💬 WhatsApp from ${data.message.sender_name || 'Customer'}`, data.message.content?.slice(0, 70));
          } else if (type === 'NOTIFICATION_ADDED' && data?.type === 'sla_breached') {
            toast({
              type: 'error',
              title: data.title,
              message: data.message,
              duration: 6000,
            });
          }
        } catch (e) {
          // ignore
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        // Attempt reconnect after 3 seconds
        setTimeout(connect, 3000);
      };

      ws.onerror = () => {
        setIsConnected(false);
      };
    } catch {
      // ignore
    }
  }, [info, toast]);

  useEffect(() => {
    connect();
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [connect]);

  const subscribe = useCallback((event: string, callback: SocketListener) => {
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set());
    }
    listenersRef.current.get(event)!.add(callback);

    return () => {
      const set = listenersRef.current.get(event);
      if (set) {
        set.delete(callback);
      }
    };
  }, []);

  const sendPing = useCallback(() => {
    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ type: 'PING' }));
    }
  }, []);

  return (
    <SocketContext.Provider value={{ isConnected, subscribe, sendPing }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
};
