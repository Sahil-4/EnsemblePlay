import { useState } from "react";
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
} & Omit<TextInputProps, "value" | "onChangeText" | "placeholder" | "maxLength" | "style">;

// Labeled text input with a character counter, an error state, and a mono
// variant (GeistMono) for room-code-style values. No 1:1 mockup reference for
// the error state exists in components.jsx/screens-*.jsx — built against
// theme.ts's `colors.error` token to stay consistent with the rest of the system.
function Field({
  label,
  value,
  onChangeText,
  placeholder,
  maxLength,
  error,
  mono,
  ...rest
}: FieldProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.error : focused ? colors.primary : colors.borderSoft;

  return (
    <View>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputRow,
          focused || error ? styles.inputRowEmphasized : styles.inputRowDefault,
          { borderColor },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.text4}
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
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 18,
    height: 56,
  },
  inputRowDefault: {
    borderWidth: 1,
  },
  inputRowEmphasized: {
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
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
    color: colors.text4,
  },
  error: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.error,
    marginTop: 6,
  },
});

export default Field;
export type { FieldProps };
