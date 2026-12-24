import { memo, useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useShallow } from "zustand/react/shallow";
import { colors } from "@constants/theme.ts";
import { useControlsVisibility } from "@hooks/useControlsVisibility.ts";
import { usePlaybackSync } from "@hooks/usePlaybackSync.ts";
import { useScreenReader } from "@hooks/useScreenReader.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import VideoBlock from "../VideoBlock/VideoBlock.tsx";
import PlayerControls from "./PlayerControls.tsx";
import type { ViewerData } from "../../types/socket.types.ts";

type RoomPlayerProps = {
  roomId: string;
  isHost: boolean;
  hostName?: string;
  viewers: ViewerData[];
  isFullScreen: boolean;
  unreadCount: number;
  /** A sheet or dialog is open, so the controls must not hide. */
  overlayOpen: boolean;
  onLeave: () => void;
  onOpenMenu: () => void;
  onChooseVideo: () => void;
  onPickOwnCopy: () => void;
  onEnterFullScreen: () => void;
  onExitFullScreen: () => void;
};

/**
 * The video and its controls. Playback time lives here because it changes about four
 * times a second and the rest of the room must not re-render with it. Full screen
 * only changes styles: moving `VideoBlock` in the tree would reload the video.
 */
function RoomPlayer({
  roomId,
  isHost,
  hostName,
  viewers,
  isFullScreen,
  unreadCount,
  overlayOpen,
  onLeave,
  onOpenMenu,
  onChooseVideo,
  onPickOwnCopy,
  onEnterFullScreen,
  onExitFullScreen,
}: RoomPlayerProps) {
  const insets = useSafeAreaInsets();
  const { label, sizeBytes } = usePlaybackStore(
    useShallow((state) => ({ label: state.label, sizeBytes: state.sizeBytes }))
  );
  const {
    videoRef,
    playerEvents,
    canPopUp,
    videoBlockState,
    effectiveUri,
    isPlaying,
    liveTime,
    duration,
    handleLoad,
    handleProgress,
    handleVideoError,
    handleTogglePlay,
    handleSeek,
    handleDragChange,
  } = usePlaybackSync(roomId);

  const hasVideo = videoBlockState === "playing" || videoBlockState === "paused";
  const [dragging, setDragging] = useState(false);
  const screenReaderOn = useScreenReader();
  const onDragChange = useCallback(
    (isDragging: boolean) => {
      setDragging(isDragging);
      handleDragChange(isDragging);
    },
    [handleDragChange]
  );
  const { visible, keepVisible, toggle } = useControlsVisibility(
    videoBlockState !== "playing" || dragging || overlayOpen || screenReaderOn
  );

  return (
    <View style={[styles.area, isFullScreen ? styles.areaFullScreen : { paddingTop: insets.top }]}>
      <View collapsable={false} style={isFullScreen ? styles.stageFullScreen : styles.stage}>
        <VideoBlock
          state={videoBlockState}
          isHost={isHost}
          onChooseVideo={onChooseVideo}
          remoteURL={effectiveUri}
          hostName={hostName}
          pickLabel={label}
          pickSize={sizeBytes}
          onPickFile={onPickOwnCopy}
          videoRef={videoRef}
          onLoad={handleLoad}
          onProgress={handleProgress}
          onError={handleVideoError}
          playerEvents={playerEvents}
          playInBackground
          showNotificationControls
          enterPictureInPictureOnLeave={canPopUp}
          roomId={roomId}
          style={styles.video}
        />

        {hasVideo && (
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={toggle}
            accessible={!screenReaderOn}
            accessibilityRole="button"
            accessibilityLabel={visible ? "Hide controls" : "Show controls"}
            accessibilityHint="Shows or hides the player controls"
          />
        )}

        {visible && (
          <PlayerControls
            roomId={roomId}
            isFullScreen={isFullScreen}
            hasVideo={hasVideo}
            isPlaying={isPlaying}
            liveTime={liveTime}
            duration={duration}
            viewers={viewers}
            unreadCount={unreadCount}
            onLeave={onLeave}
            onOpenMenu={onOpenMenu}
            onEnterFullScreen={() => {
              keepVisible();
              onEnterFullScreen();
            }}
            onExitFullScreen={() => {
              keepVisible();
              onExitFullScreen();
            }}
            onTogglePlay={() => {
              keepVisible();
              handleTogglePlay();
            }}
            onSeek={(targetTime) => {
              keepVisible();
              handleSeek(targetTime);
            }}
            onDragChange={onDragChange}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: {
    backgroundColor: colors.playerBackground,
  },
  areaFullScreen: {
    flex: 1,
  },
  stage: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  stageFullScreen: {
    flex: 1,
  },
  video: {
    height: "100%",
  },
});

export default memo(RoomPlayer);
