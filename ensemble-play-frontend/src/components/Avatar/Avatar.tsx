import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";

type AvatarProps = {
  name?: string;
  size?: number;
  ring?: boolean;
  ringColor?: string;
  paletteIdx?: number;
  decorative?: boolean;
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
  paletteIdx,
  decorative = false,
}: AvatarProps) {
  const idx = paletteIdx !== undefined ? paletteIdx : hashName(name) % colors.avatars.length;
  const initial = name.trim()[0]?.toUpperCase() ?? "?";

  const circle = (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        { backgroundColor: colors.avatars[idx] },
      ]}
    >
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
});

export default Avatar;
export type { AvatarProps };
