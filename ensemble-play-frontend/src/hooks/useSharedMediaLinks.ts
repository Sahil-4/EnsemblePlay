import { useEffect } from "react";
import { Linking } from "react-native";
import Toast from "react-native-toast-message";

import { colors } from "@constants/theme.ts";
import { useSharedMediaStore } from "@store/sharedMediaStore.ts";
import { readSharedFile } from "../lib/readSharedFile.ts";
import { parseSharedMedia } from "../lib/sharedMedia.ts";

/**
 * Puts a video or link that another app shares into `sharedMediaStore`, or says in a toast
 * why it can't be used. Mount it once; the screens decide what happens with the media.
 */
export function useSharedMediaLinks(): void {
  useEffect(() => {
    const { setMedia, clearMedia } = useSharedMediaStore.getState();
    let active = true;
    let latest = 0;

    const receive = async (link: string) => {
      const shared = parseSharedMedia(link);
      if (!shared) return;
      if (shared.kind === "error") {
        Toast.show({
          type: "default",
          text1: shared.message,
          props: { icon: "alert", iconColor: colors.danger },
        });
        return;
      }
      latest += 1;
      const current = latest;
      if (shared.kind === "link") {
        setMedia(shared);
        return;
      }
      const file = await readSharedFile(shared.uri);
      // Reading can take longer than sharing the next one.
      if (file && active && current === latest) setMedia({ kind: "file", file });
    };

    const subscription = Linking.addEventListener("url", ({ url }) => receive(url));
    Linking.getInitialURL().then((link) => {
      if (link && active && latest === 0) receive(link);
    });

    return () => {
      active = false;
      subscription.remove();
      // Read access to a shared file ends with the activity that got it.
      clearMedia();
    };
  }, []);
}
