/** Shortens the middle of a long text, so a file name keeps its ending. */
export function shortenMiddle(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const tail = Math.floor((maxLength - 1) / 3);
  return `${text.slice(0, maxLength - 1 - tail)}…${text.slice(-tail)}`;
}

/**
 * Name to show for the room's video: the shared file's label, or the last part of
 * a link's path, or its host. Null when nothing is set.
 */
export function sourceTitle(label: string | null, remoteURL: string | null): string | null {
  if (label) return label;
  if (!remoteURL) return null;
  const [, host = remoteURL, path = ""] = remoteURL.match(/^https?:\/\/([^/?#]+)([^?#]*)/i) ?? [];
  const lastPart = path.split("/").filter(Boolean).pop();
  if (!lastPart) return host;
  try {
    return decodeURIComponent(lastPart);
  } catch {
    return lastPart;
  }
}
