import { create } from "zustand";

import type { MessageData, RoomData, ViewerData } from "../types/socket.types.ts";

export type RoomEndedReason = "destroyed" | "kicked" | "connection-lost" | null;

type RoomStore = {
  roomId: string | null;
  displayName: string | null;
  isHost: boolean;
  host: ViewerData | null;
  viewers: ViewerData[];
  messages: MessageData[];
  error: string | null;
  expiresAt: number | null;
  hasPassword: boolean;
  // Not reset by `clearRoom()`, so Room can still say why the room ended.
  endedReason: RoomEndedReason;
  setRoom: (room: RoomData, localDisplayName: string, isHost: boolean) => void;
  setLocalDisplayName: (name: string) => void;
  addViewer: (viewer: ViewerData) => void;
  removeViewer: (socketId: string) => void;
  setViewerReady: (socketId: string, ready: boolean) => void;
  setHost: (host: ViewerData) => void;
  addMessage: (message: MessageData) => void;
  setError: (error: string) => void;
  clearError: () => void;
  setEndedReason: (reason: RoomEndedReason) => void;
  clearEndedReason: () => void;
  clearRoom: () => void;
};

const initialState = {
  roomId: null,
  displayName: null,
  isHost: false,
  host: null,
  viewers: [],
  messages: [],
  error: null,
  expiresAt: null,
  hasPassword: false,
};

export const useRoomStore = create<RoomStore>((set) => ({
  ...initialState,
  endedReason: null,

  setRoom: (room: RoomData, localDisplayName: string, isHost: boolean) =>
    set({
      roomId: room._id,
      displayName: localDisplayName,
      isHost,
      host: room.host,
      viewers: room.viewers,
      messages: room.messages,
      error: null,
      expiresAt: room.expiresAt,
      hasPassword: room.hasPassword,
      // Entering a room supersedes why an earlier one ended.
      endedReason: null,
    }),

  // Set before a `create-room`/`join-room` emit: useRoomSocket reads the name back
  // from here when the server replies.
  setLocalDisplayName: (name: string) => set({ displayName: name }),

  addViewer: (viewer: ViewerData) => set((state) => ({ viewers: [...state.viewers, viewer] })),

  removeViewer: (socketId: string) =>
    set((state) => ({
      viewers: state.viewers.filter((viewer) => viewer.socketId !== socketId),
    })),

  setViewerReady: (socketId: string, ready: boolean) =>
    set((state) => ({
      viewers: state.viewers.map((viewer) =>
        viewer.socketId === socketId ? { ...viewer, isReady: ready } : viewer
      ),
    })),

  setHost: (host: ViewerData) => set({ host }),

  addMessage: (message: MessageData) =>
    set((state) => ({ messages: [...state.messages, message] })),

  setError: (error: string) => set({ error }),
  clearError: () => set({ error: null }),

  setEndedReason: (reason: RoomEndedReason) => set({ endedReason: reason }),
  clearEndedReason: () => set({ endedReason: null }),

  // Intentionally doesn't reset `endedReason` — it's not part of `initialState`.
  clearRoom: () => set(initialState),
}));
