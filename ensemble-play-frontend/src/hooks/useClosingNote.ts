import { useEffect, useReducer } from "react";

import { formatExpiryRemaining } from "../lib/formatRoom.ts";

/** "Closes in 2h 59m", kept up to date; undefined without an expiry or after it. */
export function useClosingNote(expiresAt: number | null): string | undefined {
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    const interval = setInterval(refresh, 60_000);
    return () => clearInterval(interval);
  }, []);

  if (!expiresAt || expiresAt <= Date.now()) return undefined;
  return `Closes in ${formatExpiryRemaining(expiresAt)}`;
}
