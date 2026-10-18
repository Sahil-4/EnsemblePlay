import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";

type SegmentedControlOption = {
  id: string;
  label: string;
  icon?: (active: boolean) => ReactNode;
  disabled?: boolean;
};

type SegmentedControlProps = {
  options: SegmentedControlOption[];
  value: string;
  onChange: (id: string) => void;
};

// Two-option pill toggle, ported from the inline "tab switcher" in
// screens-2.jsx's ScreenSetSource (Paste URL / From device) — the only literal
// segmented-control visual in the design source. Flagged separately: Home's
// Create/Join area in screens-1.jsx is two always-visible cards, not a toggle,
// and Room's Info/Chat tabs (TabsBar in screens-2.jsx) use a distinct
// underline style rather than this pill, so neither is a literal 1:1 reuse.
function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
  return (
    <View style={styles.track}>
      {options.map((option) => {
        const active = option.id === value;
        return (
          <Pressable
            key={option.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: option.disabled }}
            disabled={option.disabled}
            onPress={() => onChange(option.id)}
            style={[
              styles.segment,
              active && styles.segmentActive,
              option.disabled && styles.segmentDisabled,
            ]}
          >
            {option.icon?.(active)}
            <Text style={[styles.label, active ? styles.labelActive : styles.labelInactive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: "row",
    gap: 6,
    padding: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  segment: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  segmentActive: {
    backgroundColor: colors.surface3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentDisabled: {
    opacity: 0.5,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 13,
  },
  labelActive: {
    color: colors.text,
  },
  labelInactive: {
    color: colors.text3,
  },
});

export default SegmentedControl;
export type { SegmentedControlOption, SegmentedControlProps };
