import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import { useHardwareBack } from "@hooks/useHardwareBack.ts";
import Button from "../Button/Button.tsx";
import Icon, { IconName } from "../Icon/Icon.tsx";

type ConfirmSheetProps = {
  icon: IconName;
  title: string;
  body: string;
  cancelLabel?: string;
  confirmLabel: string;
  /** A second answer. With it the buttons are stacked, so longer labels fit. */
  alternativeLabel?: string;
  danger?: boolean;
  onCancel?: () => void;
  onConfirm?: () => void;
  onAlternative?: () => void;
  /** Closes the sheet on hardware back. Without it, back is left to the screen. */
  onBack?: () => void;
};

function ConfirmSheet({
  icon,
  title,
  body,
  cancelLabel = "Cancel",
  confirmLabel,
  alternativeLabel,
  danger = true,
  onCancel,
  onConfirm,
  onAlternative,
  onBack,
}: ConfirmSheetProps) {
  const insets = useSafeAreaInsets();
  useHardwareBack(() => onBack?.(), !!onBack);

  return (
    <View style={[StyleSheet.absoluteFill, styles.scrim]} accessibilityViewIsModal>
      <View style={[styles.sheet, { paddingBottom: Math.max(26, insets.bottom + 8) }]}>
        <View style={styles.grabber} />
        <View style={styles.headerRow}>
          <View style={[styles.iconChip, danger ? styles.iconChipDanger : styles.iconChipBrand]}>
            <Icon name={icon} size={20} color={danger ? colors.danger : colors.brand} />
          </View>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.body}>{body}</Text>
        {alternativeLabel ? (
          <View style={styles.stackedActions}>
            <Button variant={danger ? "danger" : "primary"} fullWidth onPress={onConfirm}>
              {confirmLabel}
            </Button>
            <Button variant="ghost" fullWidth onPress={onAlternative}>
              {alternativeLabel}
            </Button>
            <Button variant="ghost" fullWidth onPress={onCancel}>
              {cancelLabel}
            </Button>
          </View>
        ) : (
          <View style={styles.actions}>
            <View style={styles.actionFlex}>
              <Button variant="ghost" fullWidth onPress={onCancel}>
                {cancelLabel}
              </Button>
            </View>
            <View style={styles.actionFlex}>
              <Button variant={danger ? "danger" : "primary"} fullWidth onPress={onConfirm}>
                {confirmLabel}
              </Button>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: withAlpha(colors.background, 0.55),
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingTop: 14,
    paddingHorizontal: 22,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: 18,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  iconChip: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  iconChipDanger: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.dangerBg,
  },
  iconChipBrand: {
    backgroundColor: colors.surface2,
    borderColor: colors.border,
  },
  title: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 19,
    color: colors.text,
    letterSpacing: -0.38,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
    lineHeight: 20,
    marginBottom: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  stackedActions: {
    gap: 10,
  },
  actionFlex: {
    flex: 1,
  },
});

export default ConfirmSheet;
export type { ConfirmSheetProps };
