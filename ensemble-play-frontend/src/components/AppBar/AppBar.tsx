import { ReactNode } from "react";
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";

type AppBarProps = {
  title: string;
  subtitle?: string;
  back?: boolean;
  onBackPress?: (event: GestureResponderEvent) => void;
  right?: ReactNode;
  transparent?: boolean;
};

// Ported from components.jsx's AppBar — generic in-screen top bar with an
// optional back button, title/subtitle, and a right-side slot.
function AppBar({ title, subtitle, back, onBackPress, right, transparent }: AppBarProps) {
  return (
    <View style={[styles.row, transparent ? styles.rowTransparent : styles.border]}>
      {back && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          accessibilityHint="Navigates to the previous screen"
          onPress={onBackPress}
          style={styles.backButton}
        >
          <Icon name="back" size={20} color={colors.text} />
        </Pressable>
      )}
      <View style={styles.titles}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 56,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  rowTransparent: {
    backgroundColor: "transparent",
  },
  border: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 17,
    color: colors.text,
    letterSpacing: -0.34,
    lineHeight: 19,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    marginTop: 2,
  },
});

export default AppBar;
export type { AppBarProps };
