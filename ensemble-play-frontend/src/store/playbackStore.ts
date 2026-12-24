import { create } from "zustand";

import { serverNow } from "../lib/serverClock.ts";
import type { PlaybackData, VideoSourcePayload, VideoSourceType } from "../types/socket.types.ts";

/** A host pick that has been emitted but not yet confirmed by the server echo. */
export type PendingLocalPick = { uri: string; label: string; sizeBytes: number };

type PlaybackStore = {
  sourceType: VideoSourceType;
  remoteURL: string | null;
  label: string | null;
  sizeBytes: number | null;
  /** This device's own picked file URI. Local-only: never synced, never emitted. */
  localUri: string | null;
  /** Host-only: pick waiting for the server to accept it. */
  pendingLocal: PendingLocalPick | null;
  isPlaying: boolean;
  currentTime: number;
  /** When the room was at `currentTime`, in the server's time (ms). */
  lastSynced: number | null;
  setPlayback: (data: PlaybackData) => void;
  setSource: (source: VideoSourcePayload & { serverTime?: number }) => void;
  /** Applies a play, pause or seek of the room as one change. */
  syncTo: (sync: { isPlaying?: boolean; currentTime: number; lastSynced: number }) => void;
  setRemoteURL: (url: string) => void;
  setLocalUri: (uri: string | null) => void;
  setPendingLocal: (pick: PendingLocalPick | null) => void;
  setPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (currentTime: number) => void;
  setLastSynced: (time: number) => void;
  clearPlayback: () => void;
};

const initialState = {
  sourceType: "remote" as VideoSourceType,
  remoteURL: null,
  label: null,
  sizeBytes: null,
  localUri: null,
  pendingLocal: null,
  isPlaying: false,
  currentTime: 0,
  lastSynced: null,
};

type SourceFields = Pick<
  PlaybackStore,
  "sourceType" | "remoteURL" | "label" | "sizeBytes" | "localUri" | "pendingLocal"
>;

/**
 * Applies a server-announced source. The URI never comes from the server:
 * a remote source drops it, a local source keeps this device's own pick only
 * when it is the same file (so the host's own echo does not wipe its pick),
 * and a matching pending host pick is promoted once the server accepts it.
 */
const resolveSource = (
  state: PlaybackStore,
  next: {
    sourceType: VideoSourceType;
    remoteURL: string | null;
    label: string | null;
    sizeBytes: number | null;
  }
): SourceFields => {
  if (next.sourceType === "remote") {
    return { ...next, localUri: null, pendingLocal: null };
  }

  const pending = state.pendingLocal;
  if (pending && pending.label === next.label && pending.sizeBytes === next.sizeBytes) {
    return { ...next, localUri: pending.uri, pendingLocal: null };
  }

  const sameFile =
    state.sourceType === "local" &&
    state.label === next.label &&
    state.sizeBytes === next.sizeBytes;
  return { ...next, localUri: sameFile ? state.localUri : null, pendingLocal: null };
};

export const usePlaybackStore = create<PlaybackStore>((set) => ({
  ...initialState,

  setPlayback: (data: PlaybackData) =>
    set((state) => ({
      ...resolveSource(state, {
        sourceType: data.sourceType ?? "remote",
        remoteURL: data.remoteURL,
        label: data.label ?? null,
        sizeBytes: data.sizeBytes ?? null,
      }),
      isPlaying: data.isPlaying,
      currentTime: data.currentTime,
      lastSynced: data.lastSynced,
    })),

  setSource: (source) =>
    set((state) => {
      const next =
        source.sourceType === "local"
          ? {
              sourceType: "local" as const,
              remoteURL: null,
              label: source.label,
              sizeBytes: source.sizeBytes,
            }
          : {
              sourceType: "remote" as const,
              remoteURL: source.remoteURL,
              label: null,
              sizeBytes: null,
            };
      const changed =
        next.sourceType !== state.sourceType ||
        next.remoteURL !== state.remoteURL ||
        next.label !== state.label ||
        next.sizeBytes !== state.sizeBytes;
      // A new source starts from the top. Without this the previous file's
      // position would be applied to the new one (e.g. a 0:25 position seeking a
      // 10s clip to its end). The same source announced again is not a change.
      return {
        ...resolveSource(state, next),
        ...(changed ? { currentTime: 0, lastSynced: source.serverTime ?? serverNow() } : {}),
      };
    }),

  syncTo: (sync) => set(sync),

  setRemoteURL: (url: string) =>
    set({
      sourceType: "remote",
      remoteURL: url,
      label: null,
      sizeBytes: null,
      localUri: null,
      pendingLocal: null,
    }),

  setLocalUri: (uri: string | null) => set({ localUri: uri }),
  setPendingLocal: (pick: PendingLocalPick | null) => set({ pendingLocal: pick }),
  setPlaying: (isPlaying: boolean) => set({ isPlaying }),
  setCurrentTime: (currentTime: number) => set({ currentTime }),
  setLastSynced: (time: number) => set({ lastSynced: time }),

  clearPlayback: () => set(initialState),
}));
