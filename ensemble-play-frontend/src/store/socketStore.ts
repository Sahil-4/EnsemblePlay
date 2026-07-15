import { create } from "zustand";
import { io } from "socket.io-client";
import NetInfo from "@react-native-community/netinfo";

import type { SocketClientT } from "../types/socket.types.ts";

type SocketStore = {
  socket: SocketClientT | null;
  connect: (url: string) => Promise<void>;
  disconnect: () => void;
};

export const useSocketStore = create<SocketStore>((set, get) => ({
  socket: null,

  connect: async (url: string) => {
    if (get().socket) return;

    const netState = await NetInfo.fetch();
    if (!netState.isConnected) return;

    const socket = io(url, {
      transports: ["websocket"],
      reconnection: true,
    }) as SocketClientT;

    set({ socket });
  },

  disconnect: () => {
    get().socket?.disconnect();
    set({ socket: null });
  },
}));
