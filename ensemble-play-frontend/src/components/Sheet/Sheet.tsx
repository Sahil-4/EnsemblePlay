import { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import { useHardwareBack } from "@hooks/useHardwareBack.ts";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import Icon from "../Icon/Icon.tsx";

type SheetProps = {
  title: string;
  /** Muted text on the right of the title, e.g. "Closes in 2h 59m". */
  note?: string;
  onClose: () => void;
  children: ReactNode;
};

const MIN_BOTTOM_PADDING = 24;

/**
 * Bottom sheet that fills its parent, up to the screen's bottom edge. Mount it to
 * open it; the scrim, the close button and hardware back call `onClose`. Children
 * can use `marginTop: "auto"` to sit at the bottom.
 *
 * On Android the parent must also set `importantForAccessibility="no-hide-descendants"`
 * on the content behind the sheet: `accessibilityViewIsModal` only works on iOS.
 */
function Sheet({ title, note, onClose, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const keyboardPadding = useKeyboardPadding();
  useHardwareBack(onClose);

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      {/* Hidden from screen readers, which have the close button for this. */}
      <Pressable
        style={[StyleSheet.absoluteFill, styles.scrim]}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
        accessibilityHint="Closes this sheet"
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <Animated.View style={[styles.sheet, keyboardPadding]}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
            {title}
          </Text>
          {!!note && <Text style={styles.note}>{note}</Text>}
          <Pressable
            style={styles.closeButton}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            accessibilityHint="Closes this sheet"
          >
            <Icon name="x" size={22} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(MIN_BOTTOM_PADDING, insets.bottom + 8) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: withAlpha(colors.background, 0.55),
  },
  sheet: {
    flex: 1,
    marginTop: 12,
    paddingTop: 8,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
    paddingLeft: 20,
    paddingRight: 8,
  },
  title: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.text,
  },
  note: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexGrow: 1,
  },
});

export default Sheet;
export type { SheetProps };
