import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";

// Matches the backend's default MAX_MESSAGE_LEN.
const MAX_MESSAGE_LEN = 500;
const COUNTER_FROM = 450;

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
      {value.length >= COUNTER_FROM && (
        <Text style={styles.counter}>
          {value.length} / {MAX_MESSAGE_LEN}
        </Text>
      )}
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={(text) => setValue(text.slice(0, MAX_MESSAGE_LEN))}
          placeholder="Say something"
          placeholderTextColor={colors.text2}
          multiline
          style={styles.input}
          accessibilityLabel="Message"
          accessibilityHint="Type a message to send to everyone in the room"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityHint="Sends your message to everyone in the room"
          accessibilityState={{ disabled: !trimmed }}
          disabled={!trimmed}
          onPress={handleSend}
          style={[styles.sendButton, !trimmed && styles.sendButtonDisabled]}
        >
          <Icon name="arrow" size={22} color={colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderRadius: 24,
    backgroundColor: colors.surface2,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.buttonFill,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  counter: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text2,
    textAlign: "right",
    marginBottom: 6,
  },
});

export default ChatComposer;
