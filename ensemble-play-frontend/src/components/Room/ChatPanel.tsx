import { memo, useRef } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import ChatBubble from "./ChatBubble.tsx";
import ChatComposer from "./ChatComposer.tsx";
import type { MessageData } from "../../types/socket.types.ts";

type ChatPanelProps = {
  messages: MessageData[];
  localSocketId?: string;
  onSend: (content: string) => void;
};

function ChatPanel({ messages, localSocketId, onSend }: ChatPanelProps) {
  const scrollRef = useRef<ScrollView>(null);

  return (
    <>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        // The keyboard makes this shorter, which would leave the newest message below it.
        onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        {messages.length === 0 && (
          <Text style={styles.empty}>No messages yet. Say something to everyone here.</Text>
        )}
        {messages.map((message) => (
          <ChatBubble
            key={message.id}
            message={message}
            isSelf={message.viewerSocketId === localSocketId}
          />
        ))}
      </ScrollView>
      <ChatComposer onSend={onSend} />
    </>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "flex-end",
    gap: 16,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  empty: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
});

export default memo(ChatPanel);
