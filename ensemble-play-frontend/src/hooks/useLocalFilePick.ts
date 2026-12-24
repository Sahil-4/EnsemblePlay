import { useCallback, useState } from "react";
import Toast from "react-native-toast-message";

import { usePlaybackStore } from "@store/playbackStore.ts";
import { pickLocalVideo, type PickedVideo } from "../lib/pickLocalVideo.ts";

/**
 * Picking this device's own copy of the file the host is playing. `sizeMismatch`
 * holds a copy awaiting confirmation.
 */
export function useLocalFilePick() {
  const sizeBytes = usePlaybackStore((state) => state.sizeBytes);
  const setLocalUri = usePlaybackStore((state) => state.setLocalUri);

  // A different size usually means a different encode, so warn but never block.
  const [sizeMismatch, setSizeMismatch] = useState<PickedVideo | null>(null);

  const handlePickOwnCopy = useCallback(async () => {
    let file: PickedVideo | null;
    try {
      file = await pickLocalVideo();
    } catch {
      Toast.show({ type: "default", text1: "Couldn't open the file picker" });
      return;
    }
    if (!file) return;
    // An unknown size can't be compared, so it proceeds without a warning.
    if (file.size !== null && sizeBytes !== null && file.size !== sizeBytes) {
      setSizeMismatch(file);
      return;
    }
    setLocalUri(file.uri);
  }, [sizeBytes, setLocalUri]);

  const handleUseAnyway = () => {
    if (sizeMismatch) setLocalUri(sizeMismatch.uri);
    setSizeMismatch(null);
  };

  const handlePickAgain = () => {
    setSizeMismatch(null);
    handlePickOwnCopy();
  };

  const dismissSizeMismatch = useCallback(() => setSizeMismatch(null), []);

  return {
    sizeMismatch,
    dismissSizeMismatch,
    handlePickOwnCopy,
    handleUseAnyway,
    handlePickAgain,
  };
}
