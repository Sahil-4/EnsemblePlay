import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import IconButton from "../Room/IconButton.tsx";

type ScreenHeaderProps = {
  title: string;
  /** "x" for a screen opened on the side, like Join. */
  icon?: "back" | "x";
  onBack: () => void;
};

/** Back or close button with the screen's title. */
function ScreenHeader({ title, icon = "back", onBack }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <IconButton
        icon={icon}
        label={icon === "x" ? "Close" : "Back"}
        hint="Goes to the previous screen"
        onPress={onBack}
      />
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 48,
    paddingHorizontal: 8,
  },
  title: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 24,
    color: colors.text,
  },
});

export default ScreenHeader;
