import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Avatar from "../Avatar/Avatar.tsx";
import type { ViewerData } from "../../types/socket.types.ts";

const MAX_SLOTS = 3;

type AvatarStackProps = {
  viewers: ViewerData[];
  size: number;
};

/**
 * Up to three circles: everyone, or two people and "+N". A green ring means ready,
 * so the parent must also say it in words.
 */
function AvatarStack({ viewers, size }: AvatarStackProps) {
  const shown = viewers.length > MAX_SLOTS ? viewers.slice(0, MAX_SLOTS - 1) : viewers;
  const hiddenCount = viewers.length - shown.length;

  return (
    <View style={styles.row}>
      {shown.map((viewer) => (
        <Avatar
          key={viewer.socketId}
          name={viewer.displayName}
          size={size}
          flat
          ring
          ringColor={viewer.isReady ? colors.online : colors.text4}
        />
      ))}
      {hiddenCount > 0 && (
        <View style={[styles.more, { width: size, height: size, borderRadius: size / 2 }]}>
          <Text style={[styles.moreText, { fontSize: size * 0.4 }]} maxFontSizeMultiplier={1.2}>
            +{hiddenCount}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // 4 dp on each side is the ring, drawn outside the avatar's own box.
  row: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 4,
  },
  more: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface3,
  },
  moreText: {
    fontFamily: fonts.body,
    color: colors.text,
  },
});

export default AvatarStack;
