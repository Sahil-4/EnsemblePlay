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
