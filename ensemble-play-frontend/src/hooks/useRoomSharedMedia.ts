import { useEffect, useRef, useState } from "react";
import Toast from "react-native-toast-message";

import { useSocketConnected } from "./useSocketConnected.ts";
import { useSourceSubmit } from "./useSourceSubmit.ts";
import { colors } from "@constants/theme.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { useSharedMediaStore, type SharedMedia } from "@store/sharedMediaStore.ts";
import { sharedMediaStep } from "../lib/sharedMediaStep.ts";
import type { RootStackParamList } from "../navigation/types.ts";

type RoomSharedMediaOptions = {
  /** Leaves full screen and closes every sheet and dialog, so the question stands alone. */
  closeOverlays: () => void;
  exitToHome: () => void;
  /** Leaves the room, or ends it as its host, and goes Home. */
  leaveNow: () => void;
};

const showError = (message: string) =>
  Toast.show({
    type: "default",
    text1: message,
    props: { icon: "alert", iconColor: colors.danger },
  });

const ignoreDone = () => {};

/**
 * Room's part for media from another app: asks first, because both answers change
 * something for others. `question` is the media being asked about, or null.
 */
export function useRoomSharedMedia(
  { roomId, entered }: RootStackParamList["Room"],
  { closeOverlays, exitToHome, leaveNow }: RoomSharedMediaOptions
) {
  const connected = useSocketConnected();
  const { submit, error, clearError } = useSourceSubmit(roomId, ignoreDone);
  const media = useSharedMediaStore((state) => state.media);
  const clearMedia = useSharedMediaStore((state) => state.clearMedia);
  const room = useRoomStore((state) =>
    state.endedReason ? "ended" : state.roomId !== roomId ? "none" : state.isHost ? "host" : "guest"
  );
  const [asked, setAsked] = useState<SharedMedia | null>(null);

  // An invite link opened after the media replaces it.
  const openedByLinkRef = useRef(!entered);
  useEffect(() => {
    if (openedByLinkRef.current) clearMedia();
  }, [clearMedia]);

  useEffect(() => {
    // Asked about already: if the room ends meanwhile, its ended card comes first.
    if (!media || media === asked) return;
    const step = sharedMediaStep({ screen: "Room", room });
    if (step === "goHome") {
      exitToHome();
    } else if (step === "askHost" || step === "askGuest") {
      closeOverlays();
      setAsked(media);
    }
  }, [media, asked, room, closeOverlays, exitToHome]);

  useEffect(() => {
    if (!error) return;
    showError(error);
    clearError();
  }, [error, clearError]);

  const changeVideo = () => {
    if (!media) return;
    if (!connected) {
      showError("Connection lost. Try again.");
      return;
    }
    clearMedia();
    submit(media.kind === "link" ? media.url : media.file);
  };

  const question = media === asked && (room === "host" || room === "guest") ? media : null;

  return { question, changeVideo, startNewRoom: leaveNow, cancel: clearMedia };
}
