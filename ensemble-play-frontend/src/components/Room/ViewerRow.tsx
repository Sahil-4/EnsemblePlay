import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import Avatar from "../Avatar/Avatar.tsx";
import Chip from "../Chip/Chip.tsx";
import type { ViewerData } from "../../types/socket.types.ts";

type ViewerRowProps = {
  viewer: ViewerData;
  isHostRow: boolean;
  isYou: boolean;
  canKick: boolean;
  onKick?: () => void;
};

function ViewerRow({ viewer, isHostRow, isYou, canKick, onKick }: ViewerRowProps) {
  return (
    <View style={styles.viewerRow}>
      <Avatar name={viewer.displayName} size={40} host={isHostRow} />
      <View style={styles.viewerInfo}>
        <View style={styles.viewerNameRow}>
          <Text style={styles.viewerName} numberOfLines={1}>
            {viewer.displayName}
          </Text>
          {isHostRow && <Chip tone="brand">HOST</Chip>}
          {isYou && <Chip tone="default">YOU</Chip>}
        </View>
        <Text style={[styles.viewerStatus, viewer.isReady && styles.viewerStatusReady]}>
          {viewer.isReady ? "Ready to watch" : "Not ready yet"}
        </Text>
      </View>
      {viewer.isReady && (
        <View style={styles.readyCheckCircle}>
          <Icon name="check" size={14} color={colors.online} />
        </View>
      )}
      {canKick && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${viewer.displayName}`}
          accessibilityHint="Opens a confirm dialog to remove this viewer from the room"
          onPress={onKick}
          style={styles.kickButton}
        >
          <Icon name="userX" size={16} color={colors.danger} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  viewerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  viewerInfo: {
    flex: 1,
    minWidth: 0,
  },
  viewerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  viewerName: {
    fontFamily: fonts.display,
    fontSize: 15,
    color: colors.text,
    letterSpacing: -0.15,
    flexShrink: 1,
  },
  viewerStatus: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    marginTop: 2,
  },
  viewerStatusReady: {
    color: colors.online,
  },
  readyCheckCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: withAlpha(colors.online, 0.14),
    borderWidth: 1,
    borderColor: withAlpha(colors.online, 0.35),
    alignItems: "center",
    justifyContent: "center",
  },
  kickButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: withAlpha(colors.danger, 0.1),
    borderWidth: 1,
    borderColor: withAlpha(colors.danger, 0.25),
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ViewerRow;
