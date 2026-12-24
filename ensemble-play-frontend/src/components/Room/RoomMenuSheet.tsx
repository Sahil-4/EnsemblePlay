import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useShallow } from "zustand/react/shallow";
import { colors, fonts } from "@constants/theme.ts";
import { useClosingNote } from "@hooks/useClosingNote.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import Icon, { IconName } from "../Icon/Icon.tsx";
import Sheet from "../Sheet/Sheet.tsx";
import InviteCard from "./InviteCard.tsx";
import { sourceTitle } from "../../lib/sourceTitle.ts";

type RowProps = {
  icon: IconName;
  title: string;
  detail?: string;
  hint: string;
  danger?: boolean;
  onPress: () => void;
};

function Row({ icon, title, detail, hint, danger = false, onPress }: RowProps) {
  const color = danger ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      accessibilityHint={hint}
      onPress={onPress}
      style={styles.row}
    >
      <Icon name={icon} size={22} color={color} />
      <View style={styles.rowTexts}>
        <Text style={[styles.rowTitle, { color }]}>{title}</Text>
        {!!detail && (
          <Text style={styles.rowDetail} numberOfLines={1} ellipsizeMode="middle">
            {detail}
          </Text>
        )}
      </View>
      {!danger && <Icon name="chevron" size={18} color={colors.text3} />}
    </Pressable>
  );
}

type RoomMenuSheetProps = {
  roomId: string;
  isHost: boolean;
  expiresAt: number | null;
  peopleCount: number;
  readyCount: number;
  onChangeVideo: () => void;
  onOpenPeople: () => void;
  onLeave: () => void;
  onClose: () => void;
};

function RoomMenuSheet({
  roomId,
  isHost,
  expiresAt,
  peopleCount,
  readyCount,
  onChangeVideo,
  onOpenPeople,
  onLeave,
  onClose,
}: RoomMenuSheetProps) {
  const closingNote = useClosingNote(expiresAt);
  const { label, remoteURL } = usePlaybackStore(
    useShallow((state) => ({ label: state.label, remoteURL: state.remoteURL }))
  );

  return (
    <Sheet title="Room" note={closingNote} onClose={onClose}>
      <View style={styles.invite}>
        <InviteCard roomId={roomId} />
      </View>
      {isHost && (
        <Row
          icon="film"
          title="Change video"
          detail={sourceTitle(label, remoteURL) ?? "No video yet"}
          hint="Opens the form to set another video"
          onPress={onChangeVideo}
        />
      )}
      <Row
        icon="users"
        title="People"
        detail={`${peopleCount} here, ${readyCount} ready`}
        hint="Opens the list of people"
        onPress={onOpenPeople}
      />
      <View style={styles.divider} />
      <Row
        icon="logout"
        title={isHost ? "End room for everyone" : "Leave room"}
        hint={isHost ? "Asks before the room ends" : "Asks before you leave"}
        danger
        onPress={onLeave}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  invite: {
    marginVertical: 8,
    marginHorizontal: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    minHeight: 60,
    paddingVertical: 6,
    paddingHorizontal: 20,
  },
  rowTexts: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: fonts.body,
    fontSize: 17,
  },
  rowDetail: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  divider: {
    height: 1,
    marginVertical: 8,
    marginHorizontal: 20,
    backgroundColor: colors.border,
  },
});

export default memo(RoomMenuSheet);
