import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import type { SharedMedia } from "@store/sharedMediaStore.ts";
import Icon from "../Icon/Icon.tsx";
import IconButton from "../Room/IconButton.tsx";
import { mediaName } from "../../lib/mediaName.ts";

type MediaCardProps = {
  media: SharedMedia;
  note: string;
  removeLabel: string;
  removeHint: string;
  onRemove: () => void;
};

/** A video from another app: its file name or link, a note, and a way to drop it. */
function MediaCard({ media, note, removeLabel, removeHint, onRemove }: MediaCardProps) {
  return (
    <View style={styles.card}>
      <Icon name={media.kind === "file" ? "film" : "link"} size={22} color={colors.brand} />
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1} ellipsizeMode="middle">
          {mediaName(media)}
        </Text>
        <Text style={styles.note} accessibilityLiveRegion="polite">
          {note}
        </Text>
      </View>
      <IconButton icon="x" label={removeLabel} hint={removeHint} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 10,
    paddingLeft: 16,
    paddingRight: 6,
    borderRadius: 14,
    backgroundColor: colors.surface2,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
  },
  note: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
  },
});

export default MediaCard;
