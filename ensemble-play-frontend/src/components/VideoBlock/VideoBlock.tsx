import { Ref } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import Video, {
  OnLoadData,
  OnProgressData,
  OnVideoErrorData,
  ReactVideoEvents,
  VideoRef,
} from "react-native-video";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import Button from "../Button/Button.tsx";
import { formatFileSize } from "../../lib/pickHostVideo.ts";
import { shortenMiddle } from "../../lib/sourceTitle.ts";
import { buildVideoSource } from "../../lib/videoSource.ts";

// "pick": the host chose a local file and this device has no copy picked yet.
type VideoBlockState = "empty" | "loading" | "playing" | "paused" | "error" | "pick";

const MAX_LABEL_LENGTH = 28;

type VideoBlockProps = {
  state: VideoBlockState;
  isHost?: boolean;
  onChooseVideo?: () => void;
  remoteURL?: string | null;
  videoRef?: Ref<VideoRef>;
  onLoad?: (data: OnLoadData) => void;
  onProgress?: (data: OnProgressData) => void;
  onError?: (data: OnVideoErrorData) => void;
  /** Reports of what the player does, for `usePlayerControl`. */
  playerEvents?: ReactVideoEvents;
  hostName?: string | null;
  pickLabel?: string | null;
  pickSize?: number | null;
  onPickFile?: () => void;
  // `showNotificationControls` is what starts the Android foreground service;
  // `playInBackground` alone only stops the player being force-paused.
  playInBackground?: boolean;
  showNotificationControls?: boolean;
  /** Android: leaving the app shrinks the video into a small window. */
  enterPictureInPictureOnLeave?: boolean;
  roomId?: string;
  style?: StyleProp<ViewStyle>;
};

// The loading ring is static on purpose: a looping animation never lets
// `uiautomator dump` go idle, which breaks on-device checks.
function VideoBlock({
  state,
  isHost,
  onChooseVideo,
  remoteURL,
  videoRef,
  onLoad,
  onProgress,
  onError,
  playerEvents,
  hostName,
  pickLabel,
  pickSize,
  onPickFile,
  playInBackground,
  showNotificationControls,
  enterPictureInPictureOnLeave,
  roomId,
  style,
}: VideoBlockProps) {
  const showVideo =
    (state === "loading" || state === "playing" || state === "paused") && !!remoteURL;
  const fileName = pickLabel ? shortenMiddle(pickLabel, MAX_LABEL_LENGTH) : "a video";

  return (
    <View style={[styles.container, style]}>
      {showVideo && (
        <Video
          ref={videoRef}
          source={buildVideoSource(remoteURL as string, roomId)}
          // Never changes: play and pause go through `videoRef`, because prop changes only
          // reach the player while the app is open.
          paused
          controls={false}
          resizeMode="contain"
          style={StyleSheet.absoluteFill}
          playInBackground={playInBackground}
          showNotificationControls={showNotificationControls}
          enterPictureInPictureOnLeave={enterPictureInPictureOnLeave}
          {...playerEvents}
          onLoad={onLoad}
          onProgress={onProgress}
          onError={onError}
        />
      )}

      {state === "empty" && (
        <View style={[StyleSheet.absoluteFill, styles.message]}>
          <Text style={styles.body}>
            {isHost ? "No video yet" : "Waiting for the host to pick a video"}
          </Text>
          {isHost && (
            <Button
              style={styles.action}
              icon={<Icon name="film" size={20} color={colors.text} />}
              onPress={onChooseVideo}
            >
              Pick a video
            </Button>
          )}
        </View>
      )}

      {state === "pick" && (
        <View style={[StyleSheet.absoluteFill, styles.message]}>
          {/* Capped growth: two lines each plus the button must fit a narrow phone's 16:9. */}
          <Text style={styles.title} numberOfLines={2} maxFontSizeMultiplier={1.15}>
            {isHost ? "You're" : `${hostName?.trim() || "The host"} is`} playing {fileName}
          </Text>
          <Text style={styles.body} numberOfLines={2} maxFontSizeMultiplier={1.15}>
            Pick your own copy {pickSize ? `(${formatFileSize(pickSize)}) ` : ""}to watch in sync
          </Text>
          <Button
            style={styles.action}
            icon={<Icon name="folder" size={20} color={colors.text} />}
            onPress={onPickFile}
          >
            Choose file
          </Button>
        </View>
      )}

      {state === "loading" && (
        <View style={[StyleSheet.absoluteFill, styles.message]}>
          <View style={styles.spinnerRing} />
          <Text style={styles.body}>Buffering…</Text>
        </View>
      )}

      {state === "error" && (
        <View style={[StyleSheet.absoluteFill, styles.message]}>
          <Icon name="alert" size={34} color={colors.danger} />
          <Text style={styles.title}>Could not load video</Text>
          <Text style={styles.body}>The source URL may be broken or unsupported</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 200,
    backgroundColor: colors.playerBackground,
    overflow: "hidden",
  },
  message: {
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingHorizontal: 16,
    // Clears the 44 dp top bar that Room lays over this block.
    paddingTop: 44,
    backgroundColor: colors.playerBackground,
  },
  title: {
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.text,
    textAlign: "center",
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
    textAlign: "center",
  },
  action: {
    height: 44,
    marginTop: 10,
  },
  spinnerRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.surface3,
    borderTopColor: colors.brand,
    marginBottom: 6,
  },
});

export default VideoBlock;
export type { VideoBlockProps, VideoBlockState };
