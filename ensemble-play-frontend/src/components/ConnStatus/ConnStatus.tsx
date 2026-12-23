import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";

type ConnStatusState = "connected" | "connecting" | "offline";

type ConnStatusProps = {
  state: ConnStatusState;
};

const LABEL: Record<ConnStatusState, string> = {
  connected: "Connected",
  connecting: "Connecting…",
  offline: "Offline",
};

const DOT_COLOR: Record<ConnStatusState, string> = {
  connected: colors.online,
  connecting: colors.warn,
  offline: colors.text4,
};

function ConnStatus({ state }: ConnStatusProps) {
  return (
    <View style={styles.row}>
      {state === "offline" ? (
        <Icon name="wifiOff" size={12} color={DOT_COLOR[state]} />
      ) : (
        <View style={[styles.dot, { backgroundColor: DOT_COLOR[state] }]} />
      )}
      <Text style={styles.label}>{LABEL[state]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text3,
    letterSpacing: 0.4,
  },
});

export default ConnStatus;
export type { ConnStatusProps, ConnStatusState };
