import { useEffect, useState } from "react";

import { useSocket } from "./useSocket.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";
import type { RootStackParamList } from "../navigation/types.ts";

/**
 * Enters the room if the previous screen hasn't already, and clears the room and
 * playback stores on the way out.
 */
export function useRoomEntry({
  roomId,
  displayName,
  actionType,
}: RootStackParamList["Room"]): void {
  const socket = useSocket();
  const clearRoom = useRoomStore((state) => state.clearRoom);
  const clearPlayback = usePlaybackStore((state) => state.clearPlayback);

  // A deep link only carries `roomId`, so fall back to the saved profile name.
  const [resolvedDisplayName, setResolvedDisplayName] = useState<string | null>(
    displayName?.trim() ? displayName : null
  );

  useEffect(() => {
    if (resolvedDisplayName) return;
    getPersistedDisplayName().then((name) => {
      if (name) setResolvedDisplayName(name);
    });
  }, [resolvedDisplayName]);

  useEffect(() => {
    if (!socket || !resolvedDisplayName) return;

    // Usually the room was entered before navigating here, and emitting again would
    // create or join a duplicate. A deep link hasn't entered it yet. A room that
    // already ended is not rejoined; the ended card explains why.
    const { roomId: storedRoomId, endedReason: storedEndedReason } = useRoomStore.getState();
    if (storedRoomId !== roomId && !storedEndedReason) {
      if (actionType === "create") {
        socket.emit("create-room", { displayName: resolvedDisplayName });
      } else {
        socket.emit("join-room", { roomId, displayName: resolvedDisplayName });
      }
    }

    return () => {
      clearRoom();
      clearPlayback();
    };
  }, [socket, actionType, roomId, resolvedDisplayName, clearRoom, clearPlayback]);
}
