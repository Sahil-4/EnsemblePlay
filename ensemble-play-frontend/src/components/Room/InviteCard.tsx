import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import IconButton from "./IconButton.tsx";
import { copyRoomCode, shareInvite } from "../../lib/shareInvite.ts";

type InviteCardProps = {
  roomId: string;
};

function InviteCard({ roomId }: InviteCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.texts}>
        <Text style={styles.label}>Invite friends</Text>
        <Text style={styles.code}>{roomId}</Text>
      </View>
      <IconButton
        icon="copy"
        label="Copy room code"
        hint="Copies the code to your clipboard"
        onPress={() => copyRoomCode(roomId)}
      />
      <IconButton
        icon="share"
        label="Share invite"
        hint="Opens your phone's share menu"
        onPress={() => shareInvite(roomId)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 6,
    borderRadius: 14,
    backgroundColor: colors.surface2,
  },
  texts: {
    flex: 1,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text2,
  },
  code: {
    fontFamily: fonts.mono,
    fontSize: 20,
    color: colors.text,
  },
});

export default InviteCard;
