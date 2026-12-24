import { memo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Avatar from "../Avatar/Avatar.tsx";
import type { MessageData } from "../../types/socket.types.ts";

type ChatBubbleProps = {
  message: MessageData;
  isSelf: boolean;
};

function ChatBubble({ message, isSelf }: ChatBubbleProps) {
  const name = isSelf ? "You" : message.viewerDisplayName;
  return (
    <View style={styles.row} accessible aria-label={`${name}: ${message.content}`}>
      <Avatar name={message.viewerDisplayName} size={28} flat />
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.content}>{message.content}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: 10,
  },
  texts: {
    flex: 1,
  },
  name: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.text3,
  },
  content: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
});

export default memo(ChatBubble);
