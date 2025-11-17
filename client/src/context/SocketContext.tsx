'use client'

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client"
import { chat_service, useAppData } from "./AppContext";


interface SocketContextType {

  socket: Socket | null;
  onlineUsers: string[];
};


const SocketContext = createContext<SocketContextType>({
  socket: null,
  onlineUsers: []
})


interface ProviderProps {
  children: ReactNode
}

export const SocketProvider = ({ children }: ProviderProps) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([])
  const { user } = useAppData();

  console.log("SocketProvider - User ID:", user?._id);
  console.log("SocketProvider - Current onlineUsers:", onlineUsers);

  useEffect(() => {
    if (!user?._id) {
      console.log("SocketProvider - No user ID, skipping socket connection");
      return;
    }

    console.log("SocketProvider - Attempting socket connection for user:", user._id);

    const newSocket = io(chat_service, {
      query: {
        userId: user._id
      }
    });

    setSocket(newSocket);

    // Socket event listeners with logging
    newSocket.on('connect', () => {
      console.log('✅ Socket connected successfully, ID:', newSocket.id);
    });

    newSocket.on('getOnlineUser', (users: string[]) => {
      console.log('📢 getOnlineUser event received:', users);
      setOnlineUsers(users);
    });

    newSocket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
    });

    newSocket.on('connect_error', (error) => {
      console.error('💥 Socket connection error:', error);
    });

    newSocket.on('error', (error) => {
      console.error('💥 Socket error:', error);
    });

    return () => {
      console.log('🔄 Cleaning up socket connection');
      newSocket.disconnect();
    }
  }, [user?._id])

  return <SocketContext.Provider value={{ socket, onlineUsers }}>
    {children}
  </SocketContext.Provider>
};

export const SocketData = () => useContext(SocketContext);