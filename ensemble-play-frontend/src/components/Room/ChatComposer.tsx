import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import GradientFill from "../GradientFill/GradientFill.tsx";

// Matches the backend's default MAX_MESSAGE_LEN.
const MAX_MESSAGE_LEN = 500;

type ChatComposerProps = {
  onSend: (content: string) => void;
};

function ChatComposer({ onSend }: ChatComposerProps) {
  const [value, setValue] = useState("");
  const trimmed = value.trim();

  const handleSend = () => {
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
  };

  return (
    <View style={styles.composer}>
      <View style={styles.composerRow}>
        <TextInput
          value={value}
          onChangeText={(text) => setValue(text.slice(0, MAX_MESSAGE_LEN))}
          placeholder="Say something…"
          placeholderTextColor={colors.text3}
          multiline
          style={styles.composerInput}
          accessibilityLabel="Chat message"
          accessibilityHint="Type a message to send to everyone in the room"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityHint="Sends your message to everyone in the room"
          disabled={!trimmed}
          onPress={handleSend}
          style={styles.sendButton}
        >
          {trimmed && (
            <GradientFill colors={colors.gradient as [string, string]} borderRadius={14} />
          )}
          <Icon name="send" size={18} color={trimmed ? colors.text : colors.text3} />
        </Pressable>
      </View>
      <Text style={styles.composerCounter}>
        {value.length} / {MAX_MESSAGE_LEN}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  composerCounter: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text4,
    textAlign: "right",
    marginTop: 5,
  },
});

export default ChatComposer;
