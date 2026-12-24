import { ReactNode } from "react";
import {
  GestureResponderEvent,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import { colors, fonts } from "@constants/theme.ts";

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
  /** Read by screen readers instead of the text. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

// `light` is a white pill for buttons that sit on top of the brand gradient.
function Button({
  children,
  variant = "primary",
  icon,
  iconRight,
  onPress,
  fullWidth,
  small,
  disabled,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ButtonProps) {
  const height = small ? 38 : 48;
  const borderRadius = small ? 12 : 14;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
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
        variant === "primary" && styles.primary,
        variant === "soft" && styles.soft,
        variant === "ghost" && styles.ghost,
        variant === "danger" && styles.danger,
        variant === "light" && styles.light,
        style,
      ]}
    >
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
  // clipping Pressable that swaps to an absolutely positioned child renders blank.
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primary: {
    backgroundColor: colors.buttonFill,
  },
  soft: {
    backgroundColor: colors.surface2,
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
