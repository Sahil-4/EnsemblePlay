/** Seconds as m:ss, e.g. 65 -> "1:05". Negative values count as 0. */
export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Time left until `expiresAt` as "2h 5m" or "5m"; "--" when the room has no expiry. */
export function formatExpiryRemaining(expiresAt: number | null): string {
  if (!expiresAt) return "--";
  const remainingMs = Math.max(0, expiresAt - Date.now());
  const totalMinutes = Math.floor(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Local wall-clock time as HH:MM. */
export function formatMessageTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
}
