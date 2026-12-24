import { Share } from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";
import Toast from "react-native-toast-message";

import { colors } from "@constants/theme.ts";

/** The invite text for a room: its code, then a link that opens it. */
export function buildInviteMessage(roomId: string): string {
  return `Watch with me on EnsemblePlay. Room code: ${roomId}\nensembleplay://room/${roomId}`;
}

/** Opens the system share menu with the room's invite. Shows a toast if it can't open. */
export async function shareInvite(roomId: string): Promise<void> {
  try {
    // Dismissing the menu resolves too, so only a real failure reaches the catch.
    await Share.share({ message: buildInviteMessage(roomId) });
  } catch {
    Toast.show({
      type: "default",
      text1: "Couldn't open the share menu",
      props: { icon: "alert", iconColor: colors.danger },
    });
  }
}

/** Copies the room code and says so in a toast. */
export function copyRoomCode(roomId: string): void {
  Clipboard.setString(roomId);
  Toast.show({
    type: "default",
    text1: "Room code copied",
    props: { icon: "check", iconColor: colors.online },
  });
}
