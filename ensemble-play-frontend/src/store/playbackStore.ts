import { create } from "zustand";

type PlaybackStore = {
  videoSource: string | null;
  isPlaying: boolean;
  currentTime: number;
  setVideoSource: (videoSource: string) => void;
  setPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (currentTime: number) => void;
};

export const usePlaybackStore = create<PlaybackStore>((set) => ({
  videoSource: null,
  isPlaying: false,
  currentTime: 0,

  setVideoSource: (videoSource: string) => set({ videoSource }),
  setPlaying: (isPlaying: boolean) => set({ isPlaying }),
  setCurrentTime: (currentTime: number) => set({ currentTime }),
}));
