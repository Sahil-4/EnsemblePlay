import { create } from "zustand";

import type { MessageData, RoomData, ViewerData } from "../types/socket.types.ts";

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
  setRoom: (room: RoomData, localDisplayName: string, isHost: boolean) => void;
  setLocalDisplayName: (name: string) => void;
  addViewer: (viewer: ViewerData) => void;
  removeViewer: (socketId: string) => void;
  setViewerReady: (socketId: string, ready: boolean) => void;
  setHost: (host: ViewerData) => void;
  addMessage: (message: MessageData) => void;
  setError: (error: string) => void;
  clearError: () => void;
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
    }),

  // Seeds `displayName` ahead of a `create-room`/`join-room` emit, since the
  // `room-created`/`room-join-success` handlers in useRoomSocket read this field
  // back out of the store rather than taking it as an event argument.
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

  clearRoom: () => set(initialState),
}));
