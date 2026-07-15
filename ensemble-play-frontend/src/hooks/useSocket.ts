import { useContext } from "react";

import { SocketContext } from "@context/SocketContext.tsx";
import type { SocketClientT } from "../types/socket.types.ts";

export const useSocket = (): SocketClientT | null => {
  const context = useContext(SocketContext);

  if (context === undefined) {
    throw new Error("useSocket must be used within a SocketProvider");
  }

  return context;
};
