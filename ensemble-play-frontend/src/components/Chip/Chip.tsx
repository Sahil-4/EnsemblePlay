import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, withAlpha } from "@constants/theme.ts";

type ChipTone = "default" | "live" | "online" | "brand";

type ChipProps = {
  children: ReactNode;
  tone?: ChipTone;
  icon?: ReactNode;
};

const PALETTE: Record<ChipTone, { bg: string; fg: string; border: string }> = {
  default: { bg: colors.surface2, fg: colors.text2, border: colors.border },
  live: {
    bg: withAlpha(colors.secondary, 0.15),
    fg: colors.secondary,
    border: withAlpha(colors.secondary, 0.35),
  },
  online: {
    bg: withAlpha(colors.online, 0.12),
    fg: colors.online,
    border: withAlpha(colors.online, 0.3),
  },
  brand: {
    bg: withAlpha(colors.primary, 0.15),
    fg: colors.brand,
    border: withAlpha(colors.primary, 0.4),
  },
};

// Ported from components.jsx's Chip — a pill badge with default/live/online/brand tones.
function Chip({ children, tone = "default", icon }: ChipProps) {
  const palette = PALETTE[tone];
  return (
    <View style={[styles.base, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {icon}
      <Text style={[styles.label, { color: palette.fg }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 100,
    borderWidth: 1,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 11,
    letterSpacing: 0.1,
  },
});

export default Chip;
export type { ChipProps, ChipTone };
