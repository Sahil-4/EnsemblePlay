import { Pressable, StyleSheet, Text } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon, { IconName } from "../Icon/Icon.tsx";

type TextButtonProps = {
  children: string;
  hint: string;
  icon?: IconName;
  /** For the one thing to do next. */
  accent?: boolean;
  onPress: () => void;
};

/** A 44 dp button without a background, for side actions. */
function TextButton({ children, hint, icon, accent, onPress }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={children}
      accessibilityHint={hint}
      onPress={onPress}
      style={styles.button}
    >
      {icon && <Icon name={icon} size={18} color={colors.text2} />}
      <Text style={[styles.label, accent && styles.accent]}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minWidth: 44,
    minHeight: 44,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text2,
  },
  accent: {
    color: colors.brand,
  },
});

export default TextButton;
