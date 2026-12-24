import { create } from "zustand";

import type { PendingLocalPick } from "./playbackStore.ts";

/** A video that another app opened or shared, ready to be put into a room. */
export type SharedMedia = { kind: "file"; file: PendingLocalPick } | { kind: "link"; url: string };

type SharedMediaStore = {
  /** Waits here until it is used or cancelled. A newer one replaces it. */
  media: SharedMedia | null;
  /** Home opens Profile only once per media, so leaving it without a name is possible. */
  nameAsked: boolean;
  setMedia: (media: SharedMedia) => void;
  setNameAsked: () => void;
  clearMedia: () => void;
};

export const useSharedMediaStore = create<SharedMediaStore>((set) => ({
  media: null,
  nameAsked: false,
  setMedia: (media: SharedMedia) => set({ media, nameAsked: false }),
  setNameAsked: () => set({ nameAsked: true }),
  clearMedia: () => set({ media: null, nameAsked: false }),
}));
