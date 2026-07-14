import { useContext } from "react";
import { Socket } from "socket.io-client";

import { SocketContext } from "@context/SocketContext.tsx";

export const useSocket = (): Socket | null => {
  const context = useContext(SocketContext);

  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }

  return context;
};
