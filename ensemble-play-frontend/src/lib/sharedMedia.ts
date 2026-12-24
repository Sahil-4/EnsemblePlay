import { isPlayableUrl } from "./isPlayableUrl.ts";

/** What another app sent, as read from the link that MainActivity makes of it. */
export type SharedMediaLink =
  | { kind: "file"; uri: string }
  | { kind: "link"; url: string }
  | { kind: "error"; message: string };

export const YOUTUBE_MESSAGE = "YouTube links aren't supported yet";
export const UNREADABLE_FILE_MESSAGE = "Can't share this file";
const NO_LINK_MESSAGE = "No link found in what you shared";

const YOUTUBE_HOSTS = ["youtube.com", "youtu.be", "youtube-nocookie.com"];

/** Whether `url` is an http(s) link to YouTube or one of its subdomains. */
export function isYouTubeLink(url: string): boolean {
  const [, host = ""] = url.trim().match(/^https?:\/\/(?:[^/?#@]*@)?([^/?#:]+)/i) ?? [];
  const name = host.toLowerCase();
  return YOUTUBE_HOSTS.some((known) => name === known || name.endsWith(`.${known}`));
}

/** Drops what belongs to the sentence around a link: "(see https://a.b/c)." */
function trimSentenceEnd(link: string): string {
  let trimmed = link;
  for (;;) {
    const last = trimmed.slice(-1);
    const unopened =
      (last === ")" && trimmed.split("(").length < trimmed.split(")").length) ||
      (last === "]" && trimmed.split("[").length < trimmed.split("]").length);
    if (!unopened && !/[.,;:!?…*]/.test(last)) return trimmed;
    trimmed = trimmed.slice(0, -1);
  }
}

/** The first http(s) link in a text, or null. People share "Title https://...". */
export function findLink(text: string): string | null {
  const candidates = text.match(/https?:\/\/[^\s<>"“”]+/gi) ?? [];
  return candidates.map(trimSentenceEnd).find(isPlayableUrl) ?? null;
}

/** Reads an `ensembleplay-media://` link. Null for any other link, such as an invite. */
export function parseSharedMedia(link: string): SharedMediaLink | null {
  const [, kind, encoded] =
    link.match(/^ensembleplay-media:\/\/(file|text)(?:\?(?:uri|text)=(.*))?$/i) ?? [];
  if (!kind) return null;

  let value = "";
  try {
    value = decodeURIComponent(encoded ?? "");
  } catch {
    // Damaged: handled as empty below.
  }

  if (kind.toLowerCase() === "file") {
    return value.startsWith("content://")
      ? { kind: "file", uri: value }
      : { kind: "error", message: UNREADABLE_FILE_MESSAGE };
  }
  const url = findLink(value);
  if (!url) return { kind: "error", message: NO_LINK_MESSAGE };
  if (isYouTubeLink(url)) return { kind: "error", message: YOUTUBE_MESSAGE };
  return { kind: "link", url };
}
