import { createContext, ReactNode, useEffect } from "react";

import { useServerClock } from "@hooks/useServerClock.ts";
import { useSocketStore } from "@store/socketStore.ts";
import { API_URL } from "@config/api.ts";
import type { SocketClientT } from "../types/socket.types.ts";

export const SocketContext = createContext<SocketClientT | null | undefined>(undefined);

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

  useServerClock(socket);

  return <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>;
};
