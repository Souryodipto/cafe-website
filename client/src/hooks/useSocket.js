import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

export const useSocket = (restaurantId) => {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!restaurantId) return;

    socketRef.current = io(window.location.origin, {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    socketRef.current.on('connect', () => {
      console.log('🔌 Socket connected');
      socketRef.current.emit('join-restaurant', restaurantId);
    });

    socketRef.current.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('leave-restaurant', restaurantId);
        socketRef.current.disconnect();
      }
    };
  }, [restaurantId]);

  const onNewOrder = useCallback((callback) => {
    if (socketRef.current) {
      socketRef.current.on('new-order', callback);
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.off('new-order', callback);
      }
    };
  }, []);

  const onOrderUpdate = useCallback((callback) => {
    if (socketRef.current) {
      socketRef.current.on('order-updated', callback);
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.off('order-updated', callback);
      }
    };
  }, []);

  return { socket: socketRef.current, onNewOrder, onOrderUpdate };
};
