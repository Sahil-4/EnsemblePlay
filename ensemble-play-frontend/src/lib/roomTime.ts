type RoomPlayback = {
  isPlaying: boolean;
  currentTime: number;
  lastSynced: number | null;
};

/** Where the room is in the video now, in seconds, at most `duration`. */
export function roomTime(
  { isPlaying, currentTime, lastSynced }: RoomPlayback,
  duration: number,
  now: number = Date.now()
): number {
  const elapsed = isPlaying && lastSynced !== null ? (now - lastSynced) / 1000 : 0;
  return Math.min(currentTime + Math.max(0, elapsed), duration);
}
