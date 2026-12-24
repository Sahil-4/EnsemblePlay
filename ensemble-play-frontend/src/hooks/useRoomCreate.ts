import { useCallback, useEffect, useRef, useState } from "react";

import { useSocket } from "./useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { listenOnce } from "../lib/listenOnce.ts";

type RoomCreateCallbacks = {
  onCreated: (roomId: string) => void;
  onFailed: (message: string) => void;
};

/** Creates a room and reports the server's answer, or that the connection dropped. */
export function useRoomCreate(callbacks: RoomCreateCallbacks) {
  const socket = useSocket();
  const setLocalDisplayName = useRoomStore((state) => state.setLocalDisplayName);
  const [creating, setCreating] = useState(false);

  const callbacksRef = useRef(callbacks);
  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);

  const create = useCallback(
    (displayName: string, password?: string) => {
      // Offline, the emit would be buffered and create the room some time later.
      if (!socket?.connected || stopRef.current) return;
      setCreating(true);
      setLocalDisplayName(displayName);

      const finish = () => {
        stopRef.current = null;
        setCreating(false);
      };
      const fail = (message: string) => {
        finish();
        // `useRoomSocket` got the same event first and stored it for a toast.
        useRoomStore.getState().clearError();
        callbacksRef.current.onFailed(message);
      };

      stopRef.current = listenOnce(socket, {
        "room-created": (response) => {
          if (!response.data) return fail("Couldn't create the room");
          finish();
          callbacksRef.current.onCreated(response.data.room._id);
        },
        error: (response) =>
          fail(response.error ?? response.data?.message ?? "Couldn't create the room"),
        disconnect: () => fail("Connection lost. Try again."),
      });
      socket.emit("create-room", { displayName, ...(password && { password }) });
    },
    [socket, setLocalDisplayName]
  );

  return { creating, create };
}
