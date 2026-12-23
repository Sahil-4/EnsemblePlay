/**
 * Whether `value` is a well-formed http(s) URL; doesn't check that it can be played.
 * Whitespace is rejected explicitly because Hermes's `URL` accepts it.
 */
function isPlayableUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export { isPlayableUrl };
