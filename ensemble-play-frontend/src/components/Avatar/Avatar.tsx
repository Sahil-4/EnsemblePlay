import { StyleSheet, Text, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { colors, fonts } from "@constants/theme.ts";
import GradientFill from "../GradientFill/GradientFill.tsx";

type AvatarProps = {
  name?: string;
  size?: number;
  ring?: boolean;
  ringColor?: string;
  online?: boolean;
  host?: boolean;
  paletteIdx?: number;
  decorative?: boolean;
  /** One dark colour instead of the gradient, so a small initial stays readable. */
  flat?: boolean;
};

function hashName(name: string): number {
  let sum = 0;
  for (const char of name) {
    sum += char.charCodeAt(0);
  }
  return Math.abs(sum);
}

function Avatar({
  name = "?",
  size = 36,
  ring = false,
  ringColor = colors.secondary,
  online = false,
  host = false,
  paletteIdx,
  decorative = false,
  flat = false,
}: AvatarProps) {
  const idx = paletteIdx !== undefined ? paletteIdx : hashName(name) % colors.avatars.length;
  const [c1, c2] = colors.avatars[idx];
  const initial = name.trim()[0]?.toUpperCase() ?? "?";

  const circle = (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        flat && { backgroundColor: colors.avatarsFlat[idx] },
      ]}
    >
      {!flat && <GradientFill colors={[c1, c2]} borderRadius={size / 2} />}
      {!decorative && <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>}
    </View>
  );

  return (
    <View style={{ width: size, height: size }}>
      {ring ? (
        <View
          style={[
            styles.ring,
            { width: size + 8, height: size + 8, borderRadius: (size + 8) / 2 },
            { backgroundColor: ringColor },
          ]}
        >
          <View
            style={[
              styles.ringGap,
              { width: size + 4, height: size + 4, borderRadius: (size + 4) / 2 },
            ]}
          >
            {circle}
          </View>
        </View>
      ) : (
        circle
      )}

      {online && (
        <View
          style={[
            styles.onlineDot,
            {
              width: size * 0.32,
              height: size * 0.32,
              borderRadius: (size * 0.32) / 2,
            },
          ]}
        />
      )}

      {host && (
        <View style={styles.hostBadge}>
          <GradientFill colors={colors.gradient as [string, string]} borderRadius={8} />
          <Svg width="9" height="9" viewBox="0 0 12 12" fill="none">
            <Path d="M1 9 L2.2 3.5 L4.5 5.5 L6 2.5 L7.5 5.5 L9.8 3.5 L11 9 Z" fill={colors.text} />
            <Rect x="1.5" y="9.2" width="9" height="1.4" rx="0.6" fill={colors.text} />
          </Svg>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  initial: {
    fontFamily: fonts.display,
    color: colors.text,
  },
  ring: {
    position: "absolute",
    left: -4,
    top: -4,
    alignItems: "center",
    justifyContent: "center",
  },
  ringGap: {
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  onlineDot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    backgroundColor: colors.online,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  hostBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.surface,
  },
});

export default Avatar;
export type { AvatarProps };
