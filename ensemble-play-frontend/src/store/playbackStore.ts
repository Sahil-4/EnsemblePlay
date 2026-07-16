import { create } from "zustand";

import type { PlaybackData } from "../types/socket.types.ts";

type PlaybackStore = {
  remoteURL: string | null;
  isPlaying: boolean;
  currentTime: number;
  lastSynced: number | null;
  setPlayback: (data: PlaybackData) => void;
  setRemoteURL: (url: string) => void;
  setPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (currentTime: number) => void;
  setLastSynced: (time: number) => void;
  clearPlayback: () => void;
};

const initialState = {
  remoteURL: null,
  isPlaying: false,
  currentTime: 0,
  lastSynced: null,
};

export const usePlaybackStore = create<PlaybackStore>((set) => ({
  ...initialState,

  setPlayback: (data: PlaybackData) =>
    set({
      remoteURL: data.remoteURL,
      isPlaying: data.isPlaying,
      currentTime: data.currentTime,
      lastSynced: data.lastSynced,
    }),

  setRemoteURL: (url: string) => set({ remoteURL: url }),
  setPlaying: (isPlaying: boolean) => set({ isPlaying }),
  setCurrentTime: (currentTime: number) => set({ currentTime }),
  setLastSynced: (time: number) => set({ lastSynced: time }),

  clearPlayback: () => set(initialState),
}));
