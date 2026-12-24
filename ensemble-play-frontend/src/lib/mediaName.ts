import type { SharedMedia } from "@store/sharedMediaStore.ts";

/** What to call media from another app: its file name, or its link without "https://". */
export function mediaName(media: SharedMedia): string {
  return media.kind === "file" ? media.file.label : media.url.replace(/^https?:\/\//i, "");
}
