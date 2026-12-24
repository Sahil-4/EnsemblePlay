import { useEffect, useState } from "react";

import { useRoomJoin, type JoinFailure } from "./useRoomJoin.ts";
import { useSocket } from "./useSocket.ts";
import { useSocketConnected } from "./useSocketConnected.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";
import { addRecentRoom } from "../lib/recentRoomsStorage.ts";
import type { RootStackParamList } from "../navigation/types.ts";

/**
 * Joins the room when Room was opened by an invite link and adds it to recent rooms.
 * Clears the room and playback stores on the way out. A link that can't join as it is
 * (no saved name, a password, no such room) calls `onBlocked`, which must be stable.
 */
export function useRoomEntry(
  { roomId, entered }: RootStackParamList["Room"],
  onBlocked: (failure?: JoinFailure) => void
): void {
  const socket = useSocket();
  const connected = useSocketConnected();
  const clearRoom = useRoomStore((state) => state.clearRoom);
  const clearEndedReason = useRoomStore((state) => state.clearEndedReason);
  const clearPlayback = usePlaybackStore((state) => state.clearPlayback);
  const { failure, join } = useRoomJoin(addRecentRoom);

  // Read while rendering: the Room this one replaced clears the store before any
  // effect here runs.
  const [previousRoomId] = useState(() => {
    const heldRoomId = useRoomStore.getState().roomId;
    return heldRoomId === roomId ? null : heldRoomId;
  });

  // The server keeps a socket in every room it entered, so the old one is left first.
  useEffect(() => {
    if (!previousRoomId || !socket?.connected) return;
    socket.emit("leave-room", { roomId: previousRoomId });
    clearRoom();
    clearPlayback();
  }, [previousRoomId, socket, clearRoom, clearPlayback]);

  // How an earlier room ended says nothing about the one this link opens.
  useEffect(() => {
    if (!entered) clearEndedReason();
  }, [entered, clearEndedReason]);

  useEffect(() => {
    if (!connected) return;
    let active = true;
    // Already in it, or it ended and the ended card explains why.
    const isSettled = () => {
      const { roomId: heldRoomId, endedReason } = useRoomStore.getState();
      return heldRoomId === roomId || endedReason !== null;
    };
    if (isSettled()) return;

    getPersistedDisplayName().then((savedName) => {
      if (!active || isSettled()) return;
      const displayName = savedName?.trim();
      if (displayName) join({ roomId, displayName });
      else onBlocked();
    });
    return () => {
      active = false;
    };
  }, [connected, roomId, entered, join, onBlocked]);

  useEffect(() => {
    if (failure) onBlocked(failure);
  }, [failure, onBlocked]);

  useEffect(
    () => () => {
      clearRoom();
      clearPlayback();
    },
    [clearRoom, clearPlayback]
  );
}
