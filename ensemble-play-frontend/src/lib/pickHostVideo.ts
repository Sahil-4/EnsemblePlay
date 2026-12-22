import Toast from "react-native-toast-message";

import { pickLocalVideo, type PickedVideo } from "./pickLocalVideo.ts";
import type { PendingLocalPick } from "@store/playbackStore.ts";

/**
 * Lets the host pick a video to share with the room. Only the label and size are
 * ever sent to the server, so a file without both can't be shared.
 * Resolves to null when the picker is dismissed, fails, or the file is
 * unshareable; the last two show a toast. Never throws.
 */
export async function pickHostVideo(): Promise<PendingLocalPick | null> {
  let file: PickedVideo | null;
  try {
    file = await pickLocalVideo();
  } catch {
    Toast.show({ type: "default", text1: "Couldn't open the file picker" });
    return null;
  }
  if (!file) return null;
  if (!file.name || !file.size || file.size <= 0) {
    Toast.show({
      type: "default",
      text1: "Can't share this file",
      text2: "Its name or size couldn't be read.",
    });
    return null;
  }
  return { uri: file.uri, label: file.name, sizeBytes: file.size };
}

/** Human-readable size in binary units, e.g. 1536 -> "1.5 KB". */
export function formatFileSize(bytes: number): string {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}
