import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import { extractRoomCode, ROOM_CODE_LENGTH } from "../../lib/extractRoomCode.ts";

type CodeInputProps = {
  value: string;
  onChangeText: (code: string) => void;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
};

const GROUPS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
];

/**
 * Eight boxes for a room code, with an invisible input on top. There is no blinking
 * cursor: a looping animation never lets `uiautomator dump` go idle.
 */
function CodeInput({ value, onChangeText, autoFocus, onSubmitEditing }: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  const activeBox = Math.min(value.length, ROOM_CODE_LENGTH - 1);

  // No `maxLength`: it would cut a pasted invite before its code can be found.
  const handleChange = (text: string) => {
    const typed = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
    onChangeText(
      typed.length > ROOM_CODE_LENGTH
        ? (extractRoomCode(text) ?? typed.slice(0, ROOM_CODE_LENGTH))
        : typed
    );
  };

  return (
    <View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants">
        {GROUPS.map((boxes) => (
          <View key={boxes[0]} style={styles.group}>
            {boxes.map((box) => (
              <View
                key={box}
                style={[styles.box, focused && box === activeBox && styles.boxActive]}
              >
                <Text style={styles.char} maxFontSizeMultiplier={1.2}>
                  {value[box] ?? ""}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </View>
      <TextInput
        value={value}
        onChangeText={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmitEditing}
        autoFocus={autoFocus}
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="go"
        // Keeps the keyboard: a refused code is corrected right away.
        submitBehavior="submit"
        caretHidden
        style={[StyleSheet.absoluteFill, styles.input]}
        accessibilityLabel="Room code"
        accessibilityHint="The 8 letters and numbers from the invite"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 18,
  },
  group: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
  },
  box: {
    flex: 1,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.surface2,
    backgroundColor: colors.surface2,
  },
  boxActive: {
    borderColor: colors.brand,
  },
  char: {
    fontFamily: fonts.mono,
    fontSize: 22,
    color: colors.text,
  },
  // Not 0: Android hides that from screen readers.
  input: {
    opacity: 0.01,
  },
});

export default CodeInput;
