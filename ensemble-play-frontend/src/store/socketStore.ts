import { create } from "zustand";
import { io, Socket } from "socket.io-client";
import NetInfo from "@react-native-community/netinfo";

type SocketStore = {
  socket: Socket | null;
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
    });

    set({ socket });
  },

  disconnect: () => {
    get().socket?.disconnect();
    set({ socket: null });
  },
}));
