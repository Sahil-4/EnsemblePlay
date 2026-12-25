import { create } from "zustand";
import { io } from "socket.io-client";

import type { SocketClientT } from "../types/socket.types.ts";

type SocketStore = {
  /** Exists from `connect` to `disconnect`, also while there is no connection. */
  socket: SocketClientT | null;
  /** The phone itself has no network. */
  offline: boolean;
  connect: (url: string) => void;
  disconnect: () => void;
  setOffline: (offline: boolean) => void;
};

export const useSocketStore = create<SocketStore>((set, get) => ({
  socket: null,
  offline: false,

  connect: (url: string) => {
    if (get().socket) return;

    const socket = io(url, {
      transports: ["websocket"],
      reconnection: true,
    }) as SocketClientT;

    // Socket.IO retries by itself, except when the server ends the connection, as it
    // does after removing someone from a room.
    socket.on("disconnect", (reason) => {
      if (reason === "io server disconnect") socket.connect();
    });

    set({ socket });
  },

  disconnect: () => {
    get().socket?.disconnect();
    set({ socket: null });
  },

  setOffline: (offline: boolean) => set({ offline }),
}));
