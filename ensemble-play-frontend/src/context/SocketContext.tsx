import { createContext, ReactNode, useEffect } from "react";
import { Socket } from "socket.io-client";

import { useSocketStore } from "@store/socketStore.ts";
import { API_URL } from "@config/api.ts";

export const SocketContext = createContext<Socket | null | undefined>(undefined);

type SocketProviderProps = {
  children: ReactNode;
};

export const SocketProvider = ({ children }: SocketProviderProps) => {
  const socket = useSocketStore((state) => state.socket);
  const connect = useSocketStore((state) => state.connect);
  const disconnect = useSocketStore((state) => state.disconnect);

  useEffect(() => {
    connect(API_URL);
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
};
