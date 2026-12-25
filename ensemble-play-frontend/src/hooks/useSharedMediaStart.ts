import { useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useSharedMediaStore, type SharedMedia } from "@store/sharedMediaStore.ts";
import { useSocketStore } from "@store/socketStore.ts";
import { sharedMediaStep } from "../lib/sharedMediaStep.ts";
import type { RootStackParamList } from "../navigation/types.ts";

type SharedMediaStartOptions = {
  /** The saved name, or null without one; undefined until it is read. */
  name: string | null | undefined;
  connected: boolean;
  creating: boolean;
  /** The person is setting up the room (password field open), so they tap Create. */
  manual: boolean;
  create: () => void;
  /** Closes whatever is open on top of Home. */
  onArrive: () => void;
};

type StartStatus = { hasName: boolean; offline: boolean; connected: boolean; needsTap: boolean };

/** What the waiting media is waiting for. `offline`: the phone has no network. */
function startStatus({ hasName, offline, connected, needsTap }: StartStatus): string {
  if (!hasName) return "Add your name to start a room with it";
  if (offline) return "Can't start a room while you're offline";
  if (needsTap) {
    return connected ? "Tap Create a room to start" : "Tap Create a room once you're connected";
  }
  return connected
    ? "Starting your room…"
    : "Starts once the server is awake. That can take a minute.";
}

/**
 * Home's part for media from another app: asks for a missing name, then creates a room
 * once. After a failed try the media keeps waiting and the person taps Create a room.
 */
export function useSharedMediaStart(options: SharedMediaStartOptions) {
  const { name, connected, creating, manual } = options;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const offline = useSocketStore((state) => state.offline) && !connected;
  const media = useSharedMediaStore((state) => state.media);
  const cancel = useSharedMediaStore((state) => state.clearMedia);
  // Media that a room was already requested for, by this hook or by the button.
  const [tried, setTried] = useState<SharedMedia | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    if (!media) return;
    Keyboard.dismiss();
    optionsRef.current.onArrive();
  }, [media]);

  useEffect(() => {
    if (!media || media === tried || name === undefined) return;
    if (creating) {
      setTried(media);
      return;
    }
    // `isFocused` is a render behind right after a room was created.
    if (!isFocused || !navigation.isFocused()) return;

    const step = sharedMediaStep({ screen: "Home", hasName: !!name, connected });
    if (step === "askName") {
      const { nameAsked, setNameAsked } = useSharedMediaStore.getState();
      if (nameAsked) return;
      setNameAsked();
      navigation.navigate("Profile");
    } else if (step === "createRoom" && !manual) {
      setTried(media);
      optionsRef.current.create();
    }
  }, [media, tried, name, creating, connected, manual, isFocused, navigation]);

  const needsTap = !creating && (manual || media === tried);
  const status = startStatus({ hasName: name !== null, offline, connected, needsTap });

  return { media, status, cancel };
}
