import { useEffect } from "react";
import { AppState } from "react-native";

import { measureServerClock } from "../lib/serverClock.ts";
import type { SocketClientT } from "../types/socket.types.ts";

/** Measures the server's clock on every connect and whenever the app is opened again. */
export function useServerClock(socket: SocketClientT | null): void {
  useEffect(() => {
    if (!socket) return;
    const measure = () => measureServerClock(socket);
    measure();
    socket.on("connect", measure);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") measure();
    });
    return () => {
      socket.off("connect", measure);
      appState.remove();
    };
  }, [socket]);
}
