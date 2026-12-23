import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import Avatar from "../Avatar/Avatar.tsx";
import GradientFill from "../GradientFill/GradientFill.tsx";
import type { MessageData } from "../../types/socket.types.ts";
import { formatMessageTime } from "../../lib/formatRoom.ts";

type ChatBubbleProps = {
  message: MessageData;
  isSelf: boolean;
  isHostMsg: boolean;
};

function ChatBubble({ message, isSelf, isHostMsg }: ChatBubbleProps) {
  if (isSelf) {
    return (
      <View style={styles.chatRowSelf}>
        <View style={styles.chatBubbleSelfWrap}>
          <View style={styles.chatBubbleSelf}>
            <GradientFill colors={colors.gradient as [string, string]} borderRadius={16} />
            <Text style={styles.chatBubbleSelfText}>{message.content}</Text>
          </View>
          <Text style={styles.chatTimeSelf}>{formatMessageTime(message.timestamp)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.chatRowOther}>
      <Avatar name={message.viewerDisplayName} size={28} />
      <View style={styles.chatBubbleOtherWrap}>
        <View style={styles.chatOtherHeader}>
          <Text style={styles.chatOtherName} numberOfLines={1}>
            {message.viewerDisplayName}
          </Text>
          {isHostMsg && <Text style={styles.chatHostTag}>HOST</Text>}
          <Text style={styles.chatTimeOther}>{formatMessageTime(message.timestamp)}</Text>
        </View>
        <View style={styles.chatBubbleOther}>
          <Text style={styles.chatBubbleOtherText}>{message.content}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chatRowSelf: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginVertical: 7,
  },
  chatBubbleSelfWrap: {
    maxWidth: "78%",
  },
  chatBubbleSelf: {
    borderRadius: 16,
    borderBottomRightRadius: 4,
    overflow: "hidden",
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chatBubbleSelfText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  chatTimeSelf: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text4,
    textAlign: "right",
    marginTop: 3,
  },
  chatRowOther: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginVertical: 7,
  },
  chatBubbleOtherWrap: {
    maxWidth: "78%",
  },
  chatOtherHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    marginLeft: 12,
    marginBottom: 3,
  },
  chatOtherName: {
    fontFamily: fonts.display,
    fontSize: 12,
    color: colors.text,
    flexShrink: 1,
  },
  chatHostTag: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.brand,
    backgroundColor: withAlpha(colors.primary, 0.15),
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
  },
  chatTimeOther: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text4,
  },
  chatBubbleOther: {
    borderRadius: 16,
    borderTopLeftRadius: 4,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chatBubbleOtherText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
});

export default ChatBubble;
