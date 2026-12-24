import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import AvatarStack from "./AvatarStack.tsx";
import IconButton from "./IconButton.tsx";
import SeekBar from "./SeekBar.tsx";
import { readyDescription } from "../../lib/readySummary.ts";
import type { ViewerData } from "../../types/socket.types.ts";

type PlayerControlsProps = {
  roomId: string;
  isFullScreen: boolean;
  /** False when there is nothing to play yet: only the top bar shows. */
  hasVideo: boolean;
  isPlaying: boolean;
  liveTime: number;
  duration: number;
  viewers: ViewerData[];
  unreadCount: number;
  onLeave: () => void;
  onOpenMenu: () => void;
  onEnterFullScreen: () => void;
  onExitFullScreen: () => void;
  onTogglePlay: () => void;
  onSeek: (targetTime: number) => void;
  onDragChange: (dragging: boolean) => void;
};

/** Everything over the video. Mounted only while visible, so hidden controls take no touches. */
function PlayerControls({
  roomId,
  isFullScreen,
  hasVideo,
  isPlaying,
  liveTime,
  duration,
  viewers,
  unreadCount,
  onLeave,
  onOpenMenu,
  onEnterFullScreen,
  onExitFullScreen,
  onTogglePlay,
  onSeek,
  onDragChange,
}: PlayerControlsProps) {
  const insets = useSafeAreaInsets();
  const fullScreenPadding = {
    paddingTop: 12,
    paddingBottom: 14,
    // Clears a camera cutout on either side.
    paddingLeft: Math.max(24, insets.left),
    paddingRight: Math.max(24, insets.right),
  };

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.container,
        hasVideo && styles.shade,
        isFullScreen && fullScreenPadding,
      ]}
      pointerEvents="box-none"
    >
      <View style={[styles.topBar, isFullScreen && styles.barFullScreen]} pointerEvents="box-none">
        {isFullScreen ? (
          <>
            <IconButton
              icon="back"
              label="Leave full screen"
              hint="Goes back to the room"
              onPress={onExitFullScreen}
            />
            <View style={styles.topBarEnd}>
              <View accessible aria-label={readyDescription(viewers)}>
                <AvatarStack viewers={viewers} size={28} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={unreadCount > 0 ? `Chat, ${unreadCount} unread` : "Chat"}
                accessibilityHint="Leaves full screen and shows the chat"
                onPress={onExitFullScreen}
                style={styles.chatButton}
              >
                <Icon name="chat" size={22} color={colors.text} />
                {unreadCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText} maxFontSizeMultiplier={1.2}>
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <IconButton
              icon="back"
              label="Leave room"
              hint="Asks before you leave"
              onPress={onLeave}
            />
            <Text style={styles.roomCode} aria-label={`Room code ${roomId}`}>
              {roomId}
            </Text>
            <IconButton
              icon="more"
              label="Room menu"
              hint="Invite friends, see people or leave"
              onPress={onOpenMenu}
            />
          </>
        )}
      </View>

      {hasVideo && (
        <>
          <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="box-none">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? "Pause" : "Play"}
              accessibilityHint={`${isPlaying ? "Pauses" : "Plays"} for everyone in the room`}
              onPress={onTogglePlay}
              style={[styles.playButton, isFullScreen && styles.playButtonFullScreen]}
            >
              <Icon
                name={isPlaying ? "pause" : "play"}
                size={isFullScreen ? 38 : 32}
                color={colors.text}
              />
            </Pressable>
          </View>

          <View style={styles.bottomBar} pointerEvents="box-none">
            <SeekBar
              liveTime={liveTime}
              duration={duration}
              onSeek={onSeek}
              onDragChange={onDragChange}
            />
            <IconButton
              icon={isFullScreen ? "shrink" : "expand"}
              label={isFullScreen ? "Leave full screen" : "Full screen"}
              hint={isFullScreen ? "Goes back to the room" : "Turns the video to landscape"}
              onPress={isFullScreen ? onExitFullScreen : onEnterFullScreen}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "space-between",
  },
  shade: {
    backgroundColor: colors.playerShade,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  barFullScreen: {
    paddingHorizontal: 0,
  },
  topBarEnd: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  roomCode: {
    fontFamily: fonts.mono,
    fontSize: 14,
    color: colors.text,
  },
  chatButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 0,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.buttonFill,
  },
  badgeText: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: colors.text,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface3,
  },
  playButtonFullScreen: {
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingLeft: 16,
    paddingRight: 4,
  },
});

export default PlayerControls;
