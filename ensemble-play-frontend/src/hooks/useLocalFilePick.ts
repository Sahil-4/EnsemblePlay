import { useState } from "react";
import Toast from "react-native-toast-message";

import { useSocket } from "./useSocket.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { pickHostVideo } from "../lib/pickHostVideo.ts";
import { pickLocalVideo, type PickedVideo } from "../lib/pickLocalVideo.ts";

/**
 * Picking a video on this device: the host's file to share with the room, or a
 * viewer's own copy of it. `sizeMismatch` holds a copy awaiting confirmation.
 */
export function useLocalFilePick(roomId: string) {
  const socket = useSocket();
  const sizeBytes = usePlaybackStore((state) => state.sizeBytes);
  const setLocalUri = usePlaybackStore((state) => state.setLocalUri);
  const setPendingLocal = usePlaybackStore((state) => state.setPendingLocal);

  // The URI never leaves this device: only label and size are sent, and the pick
  // stays pending until the server's echo accepts it.
  const handleHostPickFile = async () => {
    const pick = await pickHostVideo();
    if (!pick) return;
    setPendingLocal(pick);
    socket?.emit("set-video-source", {
      roomId,
      sourceType: "local",
      label: pick.label,
      sizeBytes: pick.sizeBytes,
    });
  };

  // A different size usually means a different encode, so warn but never block.
  const [sizeMismatch, setSizeMismatch] = useState<PickedVideo | null>(null);

  const handlePickOwnCopy = async () => {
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
  };

  const handleUseAnyway = () => {
    if (sizeMismatch) setLocalUri(sizeMismatch.uri);
    setSizeMismatch(null);
  };

  const handlePickAgain = () => {
    setSizeMismatch(null);
    handlePickOwnCopy();
  };

  return { sizeMismatch, handleHostPickFile, handlePickOwnCopy, handleUseAnyway, handlePickAgain };
}
