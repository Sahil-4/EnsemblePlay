import { useCallback, useEffect, useRef, useState } from "react";

import { useSocket } from "./useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { listenOnce } from "../lib/listenOnce.ts";

/** Why a join didn't work. Plain data, so it can travel as a navigation param. */
export type JoinFailure = {
  message: string;
  needsPassword: boolean;
};

type JoinRequest = {
  roomId: string;
  displayName: string;
  password?: string;
};

type FailureResponse = { error?: string; code?: string; data?: { message?: string } };

function describeFailure(response: FailureResponse, hadPassword: boolean): JoinFailure {
  if (response.code === "WRONG_PASSWORD") {
    return {
      message: hadPassword ? "Wrong password. Try again." : "This room needs a password",
      needsPassword: true,
    };
  }
  if (response.code === "ROOM_NOT_FOUND") {
    return { message: "No room with this code. It may have ended.", needsPassword: false };
  }
  return {
    message: response.error ?? response.data?.message ?? "Couldn't join the room",
    needsPassword: hadPassword,
  };
}

/**
 * Joins a room and reports the server's answer: `onJoined` when it lets us in,
 * `failure` when it doesn't or the connection drops first. `needsPassword` stays on
 * during a new try, until `reset`.
 */
export function useRoomJoin(
  onJoined: (roomId: string) => void,
  initialFailure: JoinFailure | null = null
) {
  const socket = useSocket();
  const setLocalDisplayName = useRoomStore((state) => state.setLocalDisplayName);
  const [joining, setJoining] = useState(false);
  const [failure, setFailure] = useState(initialFailure);
  const [needsPassword, setNeedsPassword] = useState(initialFailure?.needsPassword ?? false);

  const onJoinedRef = useRef(onJoined);
  useEffect(() => {
    onJoinedRef.current = onJoined;
  }, [onJoined]);

  const stopRef = useRef<(() => void) | null>(null);
  useEffect(() => () => stopRef.current?.(), []);

  const join = useCallback(
    ({ roomId, displayName, password }: JoinRequest) => {
      // Offline, the emit would be buffered and join some time later.
      if (!socket?.connected || stopRef.current) return;
      setJoining(true);
      setFailure(null);
      setLocalDisplayName(displayName);

      const finish = () => {
        stopRef.current = null;
        setJoining(false);
      };
      const fail = (response: FailureResponse) => {
        finish();
        const nextFailure = describeFailure(response, !!password);
        setFailure(nextFailure);
        setNeedsPassword(nextFailure.needsPassword);
        // `useRoomSocket` got the same event first and stored it for a toast.
        useRoomStore.getState().clearError();
      };

      // Its own listeners, not `roomStore.roomId`: rejoining the room already in the
      // store changes nothing there.
      stopRef.current = listenOnce(socket, {
        "room-join-success": () => {
          finish();
          onJoinedRef.current(roomId);
        },
        "room-join-failed": fail,
        error: fail,
        disconnect: () => fail({ error: "Connection lost. Try again." }),
      });
      socket.emit("join-room", { roomId, displayName, ...(password && { password }) });
    },
    [socket, setLocalDisplayName]
  );

  /** Forgets the last answer, e.g. because the code changed. */
  const reset = useCallback(() => {
    setFailure(null);
    setNeedsPassword(false);
  }, []);

  return { joining, failure, needsPassword, join, reset };
}
