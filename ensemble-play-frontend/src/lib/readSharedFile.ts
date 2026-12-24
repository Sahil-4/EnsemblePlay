import { NativeModules } from "react-native";

import { toHostPick } from "./pickHostVideo.ts";
import type { PendingLocalPick } from "@store/playbackStore.ts";

type SharedFileModule = {
  getInfo: (uri: string) => Promise<{ name: string | null; size: number | null }>;
};

/**
 * Reads the name and size of a file another app shared. Resolves to null, with a toast,
 * when they can't be read. Never throws.
 */
export async function readSharedFile(uri: string): Promise<PendingLocalPick | null> {
  try {
    const { SharedFile } = NativeModules as { SharedFile: SharedFileModule };
    return toHostPick({ uri, ...(await SharedFile.getInfo(uri)) });
  } catch {
    return toHostPick({ uri, name: null, size: null });
  }
}
