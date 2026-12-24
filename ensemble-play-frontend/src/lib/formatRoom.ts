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

/** How long ago, e.g. "Just now", "5m ago", "17h ago", "Yesterday", "3d ago". */
export function formatRelativeTime(timestamp: number): string {
  const minutes = Math.floor((Date.now() - timestamp) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}

/** Local wall-clock time as HH:MM. */
export function formatMessageTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
}
