import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import { useSocket } from "@hooks/useSocket.ts";
import Icon from "../Icon/Icon.tsx";

/** Says that there is no connection. Show it only while that is so. */
function ConnStatus() {
  // Without a network at the start there is no socket, so nothing is being tried.
  const connecting = useSocket() !== null;

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      {connecting ? (
        <View style={styles.dot} />
      ) : (
        <Icon name="wifiOff" size={16} color={colors.text2} />
      )}
      <Text style={styles.label}>{connecting ? "Connecting…" : "You're offline"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.warn,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
  },
});

export default ConnStatus;
