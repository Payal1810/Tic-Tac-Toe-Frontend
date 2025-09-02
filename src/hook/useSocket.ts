'use client';
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL ;

export const useSocket = (roomId: string, userId: string) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string>('');

  useEffect(() => {
    // Create socket connection
    console.log('Connecting to Socket.IO server:', SOCKET_URL);

    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      timeout: 5000,
    });

    const socket = socketRef.current;

    // Connection event handlers
    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      setIsConnected(true);
      setConnectionError('');

      // Join the chat room
      socket.emit('chat:join', { roomId, userId });
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setIsConnected(false);
      setConnectionError('Failed to connect to real-time server');
    });

    // Chat event handlers
    socket.on('chat:joined', (data) => {
      console.log('Joined chat room:', data);
    });

    socket.on('chat:error', (error) => {
      console.error('Chat error:', error);
      setConnectionError(error.message);
    });

    // Cleanup on unmount
    return () => {
      console.log('Disconnecting socket');
      socket.disconnect();
    };
  }, [roomId, userId]);

  // Helper functions
  const sendMessage = (message: string) => {
    if (socketRef.current && isConnected) {
      console.log('Sending real-time message:', message);
      socketRef.current.emit('chat:send', {
        roomId,
        userId,
        message
      });
      return true;
    }
    return false;
  };

  const onMessageReceived = (callback: (message: any) => void) => {
    if (socketRef.current) {
      socketRef.current.on('chat:receive', callback);

      // Return cleanup function
      return () => {
        socketRef.current?.off('chat:receive', callback);
      };
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    connectionError,
    sendMessage,
    onMessageReceived,
  };
};