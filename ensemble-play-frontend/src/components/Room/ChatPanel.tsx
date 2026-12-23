import { useRef } from "react";
import { ScrollView, StyleSheet } from "react-native";
import ChatBubble from "./ChatBubble.tsx";
import ChatComposer from "./ChatComposer.tsx";
import type { MessageData } from "../../types/socket.types.ts";

type ChatPanelProps = {
  messages: MessageData[];
  localSocketId?: string;
  hostSocketId?: string;
  onSend: (content: string) => void;
};

function ChatPanel({ messages, localSocketId, hostSocketId, onSend }: ChatPanelProps) {
  const chatScrollRef = useRef<ScrollView>(null);

  return (
    <>
      <ScrollView
        ref={chatScrollRef}
        style={styles.panelScroll}
        contentContainerStyle={styles.chatScrollContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => (
          <ChatBubble
            key={message.id}
            message={message}
            isSelf={message.viewerSocketId === localSocketId}
            isHostMsg={message.viewerSocketId === hostSocketId}
          />
        ))}
      </ScrollView>
      <ChatComposer onSend={onSend} />
    </>
  );
}

const styles = StyleSheet.create({
  panelScroll: {
    flex: 1,
  },
  chatScrollContent: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});

export default ChatPanel;
