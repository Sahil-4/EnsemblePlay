import type { ViewerData } from "../types/socket.types.ts";

/** "1 of 3 ready" for the screen. */
export function readySummary(viewers: ViewerData[]): string {
  return `${viewers.filter((viewer) => viewer.isReady).length} of ${viewers.length} ready`;
}

/** The same with every name and state, for screen readers. */
export function readyDescription(viewers: ViewerData[]): string {
  const people = viewers.map(
    (viewer) => `${viewer.displayName} ${viewer.isReady ? "ready" : "not ready"}`
  );
  return `People, ${readySummary(viewers)}. ${people.join(", ")}`;
}
