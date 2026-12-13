import { ReactNode } from "react";
import {
  GestureResponderEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import GradientFill from "../GradientFill/GradientFill.tsx";

type ButtonVariant = "primary" | "ghost" | "soft" | "danger" | "light";

type ButtonProps = {
  children: ReactNode;
  variant?: ButtonVariant;
  icon?: ReactNode;
  iconRight?: ReactNode;
  onPress?: (event: GestureResponderEvent) => void;
  fullWidth?: boolean;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Ported from components.jsx's Button — primary (gradient fill), ghost (outlined),
// soft (tinted gradient), and danger variants. `light` (Phase 4, Home's hero
// card) is additive — a white pill with dark label, for buttons that sit on
// top of the brand gradient instead of on a flat surface; both colors reuse
// existing tokens (colors.text as the fill, colors.surface as the label).
function Button({
  children,
  variant = "primary",
  icon,
  iconRight,
  onPress,
  fullWidth,
  small,
  disabled,
  style,
}: ButtonProps) {
  const height = small ? 38 : 48;
  const borderRadius = small ? 12 : 14;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          height,
          borderRadius,
          paddingHorizontal: small ? 16 : 22,
          width: fullWidth ? "100%" : undefined,
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        variant === "light" && styles.light,
        style,
      ]}
    >
      {variant === "primary" && (
        <GradientFill colors={colors.gradient as [string, string]} borderRadius={borderRadius} />
      )}
      {variant === "soft" && (
        <View style={[styles.softWrap, StyleSheet.absoluteFill, { borderRadius }]}>
          <GradientFill
            colors={colors.gradient as [string, string]}
            borderRadius={borderRadius}
            style={styles.softOpacity}
          />
          <View style={[styles.softRing, StyleSheet.absoluteFill, { borderRadius }]} />
        </View>
      )}
      {icon}
      <Text
        style={[
          styles.label,
          small ? styles.labelSmall : styles.labelLarge,
          variant === "danger"
            ? styles.dangerLabel
            : variant === "light"
              ? styles.darkLabel
              : styles.lightLabel,
        ]}
      >
        {children}
      </Text>
      {iconRight}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // No overflow: "hidden" here on purpose: on Android (RN 0.86, New Architecture) a
  // clipping Pressable that swaps to an absolutely positioned child (the primary
  // GradientFill) renders blank. GradientFill rounds its own corners instead.
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ghost: {
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  danger: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBg,
  },
  light: {
    backgroundColor: colors.text,
  },
  softWrap: {
    overflow: "hidden",
  },
  softOpacity: {
    opacity: 0.18,
  },
  softRing: {
    borderWidth: 1,
    borderColor: withAlpha(colors.primary, 0.35),
  },
  label: {
    fontFamily: fonts.body,
    letterSpacing: -0.15,
  },
  labelSmall: {
    fontSize: 14,
  },
  labelLarge: {
    fontSize: 15,
  },
  lightLabel: {
    color: colors.text,
  },
  dangerLabel: {
    color: colors.danger,
  },
  darkLabel: {
    color: colors.surface,
  },
});

export default Button;
export type { ButtonProps, ButtonVariant };
