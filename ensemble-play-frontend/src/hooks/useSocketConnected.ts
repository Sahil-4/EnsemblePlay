import { useCallback, useSyncExternalStore } from "react";

import { useSocket } from "./useSocket.ts";

/**
 * Whether the socket is connected right now, re-rendering the caller when that
 * changes. `socket.connected` alone is a plain field React never hears about.
 * Returns false when there is no socket.
 */
export const useSocketConnected = (): boolean => {
  const socket = useSocket();

  const subscribe = useCallback(
    (onChange: () => void) => {
      socket?.on("connect", onChange);
      socket?.on("disconnect", onChange);
      socket?.on("connect_error", onChange);
      return () => {
        socket?.off("connect", onChange);
        socket?.off("disconnect", onChange);
        socket?.off("connect_error", onChange);
      };
    },
    [socket]
  );

  return useSyncExternalStore(subscribe, () => socket?.connected ?? false);
};
