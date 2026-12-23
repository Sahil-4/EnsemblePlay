import { useEffect } from "react";
import Toast from "react-native-toast-message";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { colors } from "@constants/theme.ts";
import { useRoomStore, type RoomEndedReason } from "@store/roomStore.ts";
import type { RootStackParamList } from "../navigation/types.ts";

const ENDED_TOASTS: Record<NonNullable<RoomEndedReason>, string> = {
  destroyed: "Room ended",
  kicked: "You were removed",
  "connection-lost": "Connection lost",
};

/**
 * Sends a pre-Room screen back to Home, with a toast saying why, once its room
 * has ended. Only the focused screen reacts: these screens stay mounted under
 * Room, which shows its own ended overlay.
 */
export function useRoomEndedExit(): void {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isFocused = useIsFocused();
  const endedReason = useRoomStore((state) => state.endedReason);
  const clearEndedReason = useRoomStore((state) => state.clearEndedReason);

  useEffect(() => {
    if (!isFocused || !endedReason) return;
    Toast.show({
      type: "default",
      text1: ENDED_TOASTS[endedReason],
      props: { icon: "alert", iconColor: colors.danger },
    });
    clearEndedReason();
    navigation.reset({ index: 0, routes: [{ name: "Home" }] });
  }, [isFocused, endedReason, clearEndedReason, navigation]);
}
