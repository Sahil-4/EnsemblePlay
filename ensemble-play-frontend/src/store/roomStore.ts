import { create } from "zustand";

type RoomInfo = {
  roomId: string;
  displayName: string;
  isHost: boolean;
  participants?: string[];
};

type RoomStore = {
  roomId: string | null;
  displayName: string | null;
  isHost: boolean;
  participants: string[];
  setRoom: (room: RoomInfo) => void;
  clearRoom: () => void;
};

const initialState = {
  roomId: null,
  displayName: null,
  isHost: false,
  participants: [],
};

export const useRoomStore = create<RoomStore>((set) => ({
  ...initialState,

  setRoom: ({ roomId, displayName, isHost, participants = [] }: RoomInfo) =>
    set({ roomId, displayName, isHost, participants }),

  clearRoom: () => set(initialState),
}));
