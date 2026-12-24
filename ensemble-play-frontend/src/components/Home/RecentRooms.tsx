import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import { formatRelativeTime } from "../../lib/formatRoom.ts";
import type { RecentRoomEntry } from "../../lib/recentRoomsStorage.ts";

type RecentRoomsProps = {
  rooms: RecentRoomEntry[];
  onOpen: (code: string) => void;
  onClear: () => void;
};

function RecentRooms({ rooms, onOpen, onClear }: RecentRoomsProps) {
  if (rooms.length === 0) return null;

  return (
    <View>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          Recent rooms
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear recent rooms"
          accessibilityHint="Asks before clearing the list on this phone"
          onPress={onClear}
          style={styles.clear}
        >
          <Text style={styles.muted}>Clear</Text>
        </Pressable>
      </View>
      {rooms.map(({ roomCode, timestamp }) => {
        const when = formatRelativeTime(timestamp);
        return (
          <Pressable
            key={roomCode}
            accessibilityRole="button"
            accessibilityLabel={`${roomCode}, ${when}`}
            accessibilityHint="Opens Join with this code filled in"
            onPress={() => onOpen(roomCode)}
            style={styles.row}
          >
            <Text style={styles.code}>{roomCode}</Text>
            <Text style={styles.muted}>{when}</Text>
            <Icon name="chevron" size={18} color={colors.text3} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text2,
  },
  clear: {
    minWidth: 44,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  muted: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 56,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  code: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 17,
    color: colors.text,
  },
});

export default RecentRooms;
