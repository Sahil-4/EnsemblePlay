import { useEffect, useRef } from "react";
import { useIsFocused } from "@react-navigation/native";

import { useSharedMediaStore, type SharedMedia } from "@store/sharedMediaStore.ts";
import { sharedMediaStep } from "../lib/sharedMediaStep.ts";

type SharedMediaFillOptions = {
  enabled: boolean;
  /** A video is being set: media that arrives now waits for the room. */
  busy: boolean;
  onFill: (media: SharedMedia) => void;
};

/** Hands waiting media from another app to Pick a video, which then owns it. */
export function useSharedMediaFill({ enabled, busy, onFill }: SharedMediaFillOptions): void {
  const isFocused = useIsFocused();
  const media = useSharedMediaStore((state) => state.media);

  const onFillRef = useRef(onFill);
  useEffect(() => {
    onFillRef.current = onFill;
  });

  useEffect(() => {
    if (!media || !enabled || !isFocused) return;
    if (sharedMediaStep({ screen: "SetSource", busy }) !== "fillIn") return;
    useSharedMediaStore.getState().clearMedia();
    onFillRef.current(media);
  }, [media, enabled, isFocused, busy]);
}
