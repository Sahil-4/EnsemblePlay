import { Ref } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Defs, Pattern, Rect } from "react-native-svg";
import Video, { OnLoadData, OnProgressData, OnVideoErrorData, VideoRef } from "react-native-video";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import Chip from "../Chip/Chip.tsx";
import Button from "../Button/Button.tsx";

// "empty" (screens-2.jsx's VideoBlock) was the only state through Phase 6.
// Phase 8a adds the real player states from rn-room.jsx's VideoArea —
// additive, same pattern as Button's `light` variant and Chip's `onPress`.
// "pick" (local-file sources): the host chose a file this device doesn't have
// a pick for yet, so there is nothing to play until the user picks their copy.
type VideoBlockState = "empty" | "loading" | "playing" | "paused" | "error" | "pick";

type VideoBlockProps = {
  state: VideoBlockState;
  isHost?: boolean;
  hostEmptyText?: string;
  remoteURL?: string | null;
  paused?: boolean;
  videoRef?: Ref<VideoRef>;
  onLoad?: (data: OnLoadData) => void;
  onProgress?: (data: OnProgressData) => void;
  onError?: (data: OnVideoErrorData) => void;
  watchingCount?: number;
  pickLabel?: string | null;
  onPickFile?: () => void;
  // Background-playback brief: both gate react-native-video's bundled Android
  // foreground-service support (confirmed via its native source —
  // `showNotificationControls` is the literal switch that starts the
  // service; `playInBackground` alone only stops the player being
  // force-paused). `roomId`, when given, feeds the real room code into the
  // notification's subtitle — no fabricated title/content.
  playInBackground?: boolean;
  showNotificationControls?: boolean;
  roomId?: string;
};

// Ported from screens-2.jsx's VideoBlock ("empty") and rn-room.jsx's
// VideoArea (the other four states) — the mockup actually has two visually
// distinct components for this; unified into one here since Room.tsx (Phase
// 8a) and SetSource.tsx (Phase 6) both just need "a video preview box", and
// the brief asked to extend this one rather than add a second.
//
// Dropped/simplified from rn-room.jsx (flagged, not silent):
// - The "SYNCING · SAM SEEKED" flash indicator — the play/pause/seek
//   broadcast payloads don't name who triggered them, so there's no real
//   data for the attribution; not built, not substituted with a generic
//   unattributed flash either. Room.tsx's own doc comment repeats this.
// - The "loading" state's spinning ring (`animation: ep-spin ... infinite`)
//   is a static ring here, not rotating — a continuously-looping
//   `Animated.loop` breaks `uiautomator dump`'s idle-wait used for every
//   on-device check in this project (Phase 5's lessons-log entry on
//   `JoinRoom`'s code-input cursor). Still reads as a loading glyph without
//   the animation.
// - The empty state keeps Phase 6's existing icon-circle treatment (not
//   rn-room.jsx's rounded-square icon tile + separate "No video source set"
//   title line) — the brief's own instruction only asked for the caption to
//   become host-conditional, not a re-skin of the whole empty state.
function VideoBlock({
  state,
  isHost,
  hostEmptyText = "Paste a URL below to start the show",
  remoteURL,
  paused,
  videoRef,
  onLoad,
  onProgress,
  onError,
  watchingCount,
  pickLabel,
  onPickFile,
  playInBackground,
  showNotificationControls,
  roomId,
}: VideoBlockProps) {
  const showVideo =
    (state === "loading" || state === "playing" || state === "paused") && !!remoteURL;

  return (
    <View style={styles.container}>
      {state === "empty" && (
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

      {showVideo && (
        <Video
          ref={videoRef}
          source={{
            uri: remoteURL as string,
            metadata: {
              title: "EnsemblePlay",
              subtitle: roomId ? `Room ${roomId}` : undefined,
            },
          }}
          paused={paused}
          controls={false}
          resizeMode="contain"
          style={StyleSheet.absoluteFill}
          playInBackground={playInBackground}
          showNotificationControls={showNotificationControls}
          onLoad={onLoad}
          onProgress={onProgress}
          onError={onError}
        />
      )}

      {state === "empty" && (
        <View style={[StyleSheet.absoluteFill, styles.centerState]}>
          <View style={styles.playCircle}>
            <Icon name="play" size={24} color={colors.text2} />
          </View>
          <Text style={styles.emptyText}>
            {isHost ? hostEmptyText : "Waiting for the host to pick something"}
          </Text>
        </View>
      )}

      {state === "pick" && (
        <View style={[StyleSheet.absoluteFill, styles.centerState, styles.loadingBackdrop]}>
          <Icon name="play" size={24} color={colors.text2} />
          <Text style={styles.emptyText} numberOfLines={3}>
            {`Host selected ${pickLabel ?? "a file"} — pick your copy`}
          </Text>
          <Button variant="primary" small onPress={onPickFile}>
            Pick your copy
          </Button>
        </View>
      )}

      {state === "loading" && (
        <View style={[StyleSheet.absoluteFill, styles.centerState, styles.loadingBackdrop]}>
          <View style={styles.spinnerRing} />
          <Text style={styles.loadingText}>Buffering…</Text>
        </View>
      )}

      {state === "error" && (
        <View style={[StyleSheet.absoluteFill, styles.centerState, styles.loadingBackdrop]}>
          <Icon name="alert" size={34} color={colors.danger} />
          <Text style={styles.errorTitle}>Could not load video</Text>
          <Text style={styles.errorSubtitle}>The source URL may be broken or unsupported</Text>
        </View>
      )}

      {state === "paused" && (
        <View style={[StyleSheet.absoluteFill, styles.centerState]}>
          <View style={styles.pausedCircle}>
            <Icon name="play" size={28} color={colors.text} />
          </View>
        </View>
      )}

      {state === "playing" && watchingCount !== undefined && (
        <View style={styles.liveBadge}>
          <Chip tone="live" icon={<View style={styles.liveDot} />}>
            LIVE · {watchingCount} watching
          </Chip>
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
  centerState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingBackdrop: {
    backgroundColor: colors.background,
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
    textAlign: "center",
    paddingHorizontal: 24,
  },
  spinnerRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.surface3,
    borderTopColor: colors.secondary,
  },
  loadingText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text2,
  },
  errorTitle: {
    fontFamily: fonts.display,
    fontSize: 15,
    color: colors.text,
  },
  errorSubtitle: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  pausedCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: withAlpha(colors.background, 0.5),
    borderWidth: 1,
    borderColor: withAlpha(colors.text, 0.15),
    alignItems: "center",
    justifyContent: "center",
  },
  liveBadge: {
    position: "absolute",
    left: 12,
    top: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.live,
  },
});

export default VideoBlock;
export type { VideoBlockProps, VideoBlockState };
