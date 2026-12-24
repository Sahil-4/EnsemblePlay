import { useCallback, useEffect, useState } from "react";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useSharedMediaStore } from "@store/sharedMediaStore.ts";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";
import { sharedMediaStep } from "../lib/sharedMediaStep.ts";
import type { RootStackParamList } from "../navigation/types.ts";

/**
 * Takes Join or Profile back to Home, which starts the room, when media arrives while
 * the screen is open. Media that was already waiting doesn't count: the person opened
 * this screen anyway. Returns a function that drops that older media.
 */
export function useSharedMediaExit(screen: "JoinRoom" | "Profile", busy = false): () => void {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const media = useSharedMediaStore((state) => state.media);
  const [older] = useState(media);

  useEffect(() => {
    if (!media || media === older || !isFocused) return;
    let active = true;
    getPersistedDisplayName().then((name) => {
      if (!active) return;
      const step = sharedMediaStep({ screen, busy, hasName: !!name?.trim() });
      if (step === "goHome") navigation.popToTop();
    });
    return () => {
      active = false;
    };
  }, [media, older, isFocused, screen, busy, navigation]);

  // Leaving Profile without a name is an answer too: Home must not open it again.
  useEffect(() => {
    if (screen !== "Profile") return;
    return () => useSharedMediaStore.getState().setNameAsked();
  }, [screen]);

  return useCallback(() => {
    const { media: waiting, clearMedia } = useSharedMediaStore.getState();
    if (waiting === older) clearMedia();
  }, [older]);
}
