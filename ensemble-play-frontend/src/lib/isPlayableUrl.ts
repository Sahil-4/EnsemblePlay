// Syntactic-only check: a non-empty, well-formed http(s) URL. This is
// deliberately not a "can this actually be played" check — nothing in this
// app can determine format/codec/duration without fetching and probing the
// file, which is out of scope. Shared by SetSource (create-time) and Room's
// HostUrlBar (mid-room source changes) — both need the identical,
// already-debugged logic, not a second copy.
//
// Explicit whitespace rejection: Hermes's `URL` (unlike Node's, which this
// logic was first checked against) doesn't reject embedded spaces — on-device
// review caught IME autocorrect inserting spaces after periods while typing
// (e.g. "https://files. example. com/movie. mp4"), and `new URL()` let it
// through silently on-device. Don't rely on the platform URL constructor's
// strictness for this; check for whitespace directly first.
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
