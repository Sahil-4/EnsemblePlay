import { StyleSheet, Text, View } from "react-native";
import type { ToastConfig, ToastConfigParams } from "react-native-toast-message";
import { colors, fonts } from "@constants/theme.ts";
import GradientFill from "../GradientFill/GradientFill.tsx";
import Icon, { IconName } from "../Icon/Icon.tsx";

type EnsembleToastExtraProps = {
  icon?: IconName;
  iconColor?: string;
};

type ToastTone = "brand" | "default";

// Ported from rn-states.jsx's Toast — no new toast component, just a `config`
// for the already-mounted react-native-toast-message confirming it can render
// this design's two tones (brand / default) via its own custom-type mechanism.
function renderTone(tone: ToastTone) {
  return ({ text1, props }: ToastConfigParams<EnsembleToastExtraProps | undefined>) => (
    <View style={[styles.toast, tone === "brand" && styles.toastBrandBorder]}>
      {tone === "brand" && (
        <GradientFill
          colors={colors.gradient as [string, string]}
          borderRadius={14}
          style={styles.brandTint}
        />
      )}
      {props?.icon && (
        <View
          style={[
            styles.iconSquare,
            { backgroundColor: tone === "brand" ? colors.primary : colors.surface2 },
          ]}
        >
          <Icon name={props.icon} size={14} color={props.iconColor ?? colors.text} />
        </View>
      )}
      <Text style={styles.text} numberOfLines={2}>
        {text1}
      </Text>
    </View>
  );
}

const toastConfig: ToastConfig = {
  brand: renderTone("brand"),
  default: renderTone("default"),
};

const styles = StyleSheet.create({
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginHorizontal: 14,
  },
  toastBrandBorder: {
    borderColor: colors.primary,
  },
  brandTint: {
    opacity: 0.18,
  },
  iconSquare: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text2,
  },
});

export default toastConfig;
export type { ToastTone };
