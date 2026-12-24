import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "@constants/theme.ts";
import type { RoomEndedReason } from "@store/roomStore.ts";
import BlockingOverlay from "../BlockingOverlay/BlockingOverlay.tsx";

const CARDS = {
  destroyed: {
    tone: "brand",
    icon: "door",
    title: "Room ended",
    body: "The host ended this watch party.",
  },
  kicked: {
    tone: "danger",
    icon: "userX",
    title: "You were removed",
    body: "The host removed you from this room.",
  },
  "connection-lost": {
    tone: "danger",
    icon: "wifiOff",
    title: "Connection lost",
    body: "You were disconnected from the room.",
  },
} as const;

type RoomEndedCardProps = {
  reason: NonNullable<RoomEndedReason>;
  onGoHome: () => void;
};

/** Replaces the room once it is over: there is no room data left to show. */
function RoomEndedCard({ reason, onGoHome }: RoomEndedCardProps) {
  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <BlockingOverlay {...CARDS[reason]} cta="Back to home" onCtaPress={onGoHome} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

export default RoomEndedCard;
