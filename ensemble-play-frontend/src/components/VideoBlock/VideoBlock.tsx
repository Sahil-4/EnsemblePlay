import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, Pattern, Rect } from "react-native-svg";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";

// Only the "empty" state exists yet (screens-2.jsx's VideoBlock, lines 105-151).
// The "playing" state (fake film-scene gradient, live progress bar) belongs to
// Room's real rebuild (Phase 8) — this type is a union of one today so a
// second state can be added additively later, same pattern as Button's
// `light` variant and Chip's `onPress`.
type VideoBlockState = "empty";

type VideoBlockProps = {
  state: VideoBlockState;
};

// Ported from screens-2.jsx's VideoBlock — diagonal-stripe placeholder behind
// a centered play-icon circle and caption. The source's literal pure-black
// container background has no theme.ts equivalent; reused `colors.background`
// (already the app's darkest token) instead of inventing a new hex value,
// same call Splash made for its own backdrop in Phase 3.
function VideoBlock({ state }: VideoBlockProps) {
  const isEmpty = state === "empty";

  return (
    <View style={styles.container}>
      {isEmpty && (
        <Svg style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern
              id="videoBlockStripes"
              width={24}
              height={24}
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <Rect x="0" y="0" width="24" height="12" fill={colors.surface} />
              <Rect x="0" y="12" width="24" height="12" fill={colors.surface2} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#videoBlockStripes)" opacity={0.7} />
        </Svg>
      )}

      {isEmpty && (
        <View style={[StyleSheet.absoluteFill, styles.emptyState]}>
          <View style={styles.playCircle}>
            <Icon name="play" size={24} color={colors.text2} />
          </View>
          <Text style={styles.emptyText}>No source yet — pick a video below</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 200,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  playCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surface3,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text3,
  },
});

export default VideoBlock;
export type { VideoBlockProps, VideoBlockState };
