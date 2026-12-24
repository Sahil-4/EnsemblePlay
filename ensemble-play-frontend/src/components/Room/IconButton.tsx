import { Pressable, StyleSheet } from "react-native";
import { colors } from "@constants/theme.ts";
import Icon, { IconName } from "../Icon/Icon.tsx";

type IconButtonProps = {
  icon: IconName;
  label: string;
  hint: string;
  color?: string;
  onPress: () => void;
};

/** A bare 44 dp icon button. */
function IconButton({ icon, label, hint, color = colors.text, onPress }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={styles.button}
    >
      <Icon name={icon} size={22} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default IconButton;
