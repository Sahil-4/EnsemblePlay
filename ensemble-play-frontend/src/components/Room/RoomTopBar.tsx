import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";

type RoomTopBarProps = {
  roomId: string;
  hasPassword: boolean;
  expiryLabel: string;
  onCopy: () => void;
  onMorePress: () => void;
};

function RoomTopBar({ roomId, hasPassword, expiryLabel, onCopy, onMorePress }: RoomTopBarProps) {
  return (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Copy room code"
        accessibilityHint="Copies the room code to your clipboard"
        onPress={onCopy}
        style={styles.codeChip}
      >
        {hasPassword && <Icon name="lock" size={13} color={colors.warn} />}
        <Text style={styles.codeText}>{roomId}</Text>
        <Icon name="copy" size={14} color={colors.text3} />
      </Pressable>

      <View style={styles.topBarSpacer} />

      <View style={styles.expiryPill}>
        <Icon name="clock" size={12} color={colors.text3} />
        <Text style={styles.expiryText}>{expiryLabel}</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Room options"
        accessibilityHint="Opens a confirm dialog to end or leave this room"
        onPress={onMorePress}
        style={styles.moreButton}
      >
        <Icon name="more" size={20} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  codeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeText: {
    fontFamily: fonts.mono,
    fontSize: 15,
    color: colors.brand,
    letterSpacing: 1.6,
  },
  topBarSpacer: {
    flex: 1,
  },
  expiryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 100,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  expiryText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text2,
  },
  moreButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default RoomTopBar;
