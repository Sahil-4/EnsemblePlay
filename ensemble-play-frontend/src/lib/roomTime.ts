import { serverNow } from "./serverClock.ts";

type RoomPlayback = {
  isPlaying: boolean;
  currentTime: number;
  /** Server time in ms. */
  lastSynced: number | null;
};

/** Where the room is in the video at `now` (server time), in seconds, at most `duration`. */
export function roomTime(
  { isPlaying, currentTime, lastSynced }: RoomPlayback,
  duration: number,
  now: number = serverNow()
): number {
  const elapsed = isPlaying && lastSynced !== null ? (now - lastSynced) / 1000 : 0;
  return Math.min(currentTime + Math.max(0, elapsed), duration);
}
