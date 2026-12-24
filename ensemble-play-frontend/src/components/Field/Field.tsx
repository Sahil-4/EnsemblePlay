import { ReactNode, useState } from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";

type FieldProps = {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  maxLength?: number;
  error?: string;
  mono?: boolean;
  /** Sits inside the field, at its end. */
  right?: ReactNode;
} & Omit<TextInputProps, "value" | "onChangeText" | "placeholder" | "maxLength" | "style">;

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  error,
  mono,
  right,
  ...rest
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.error : focused ? colors.brand : colors.border;

  return (
    <View>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.inputRow, !!right && styles.inputRowWithRight, { borderColor }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.text3}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[styles.input, mono && styles.inputMono]}
          {...rest}
        />
        {maxLength !== undefined && (
          <Text style={styles.counter}>
            {value.length} / {maxLength}
          </Text>
        )}
        {right}
      </View>
      {!!error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text2,
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 56,
    borderWidth: 2,
  },
  inputRowWithRight: {
    paddingRight: 6,
  },
  input: {
    flex: 1,
    height: 44,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
    padding: 0,
  },
  inputMono: {
    fontFamily: fonts.mono,
    letterSpacing: 1,
  },
  counter: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text3,
  },
  error: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.error,
    marginTop: 8,
  },
});

export default Field;
export type { FieldProps };
