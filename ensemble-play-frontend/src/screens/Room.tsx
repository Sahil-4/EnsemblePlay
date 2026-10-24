import { useEffect, useRef, useState } from "react";
import { GestureResponderEvent, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useShallow } from "zustand/react/shallow";
import Clipboard from "@react-native-clipboard/clipboard";
import Toast from "react-native-toast-message";
import type { OnLoadData, OnProgressData, VideoRef } from "react-native-video";

import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import VideoBlock from "@components/VideoBlock/VideoBlock.tsx";
import GradientFill from "@components/GradientFill/GradientFill.tsx";
import Icon from "@components/Icon/Icon.tsx";
import Field from "@components/Field/Field.tsx";
import Button from "@components/Button/Button.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { isPlayableUrl } from "../lib/isPlayableUrl.ts";

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatExpiryRemaining(expiresAt: number | null): string {
  if (!expiresAt) return "--";
  const remainingMs = Math.max(0, expiresAt - Date.now());
  const totalMinutes = Math.floor(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

type RoomTopBarProps = {
  roomId: string;
  hasPassword: boolean;
  expiryLabel: string;
  onCopy: () => void;
};

// Ported from rn-room.jsx's RoomTopBar. The code's CSS gradient-text-clip
// effect has no RN equivalent without a MaskedView dependency (not already
// installed, out of scope to add for this); rendered in `colors.brand`
// (the existing tinted-text token) instead of inventing a gradient-text hack.
function RoomTopBar({ roomId, hasPassword, expiryLabel, onCopy }: RoomTopBarProps) {
  return (
    <View style={styles.topBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Copy room code"
        accessibilityHint="Copies the room code to your clipboard"
        onPress={onCopy}
        style={styles.codeChip}
      >
        {hasPassword && <Icon name="lock" size={13} color={colors.warn} />}
        <Text style={styles.codeText}>{roomId}</Text>
        <Icon name="copy" size={14} color={colors.text3} />
      </Pressable>

      <View style={styles.topBarSpacer} />

      <View style={styles.expiryPill}>
        <Icon name="clock" size={12} color={colors.text3} />
        <Text style={styles.expiryText}>{expiryLabel}</Text>
      </View>

      {/* Overflow menu — present per mockup, intentionally inert this phase.
          Kick/destroy/leave are all Phase 9 ("Overlays + confirm dialogs"). */}
      <View style={styles.moreButton}>
        <Icon name="more" size={20} color={colors.text} />
      </View>
    </View>
  );
}

type PlaybackBarProps = {
  isPlaying: boolean;
  liveTime: number;
  duration: number;
  onTogglePlay: () => void;
  onSeek: (targetTime: number) => void;
};

// Ported from rn-room.jsx's PlaybackBar. Tap-to-seek only (compute target
// time from tap-X ÷ bar width × duration) — a draggable thumb isn't required
// this phase, per the brief. Available to every viewer, not host-gated:
// confirmed by reading playback.service.ts, there's no host check on
// play/pause/seek server-side.
function PlaybackBar({ isPlaying, liveTime, duration, onTogglePlay, onSeek }: PlaybackBarProps) {
  const trackWidthRef = useRef(0);
  const progress = duration > 0 ? Math.min(1, liveTime / duration) : 0;

  const handleTrackPress = (event: GestureResponderEvent) => {
    if (duration <= 0 || trackWidthRef.current <= 0) return;
    const fraction = Math.min(1, Math.max(0, event.nativeEvent.locationX / trackWidthRef.current));
    onSeek(fraction * duration);
  };

  return (
    <View style={styles.playbackBar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? "Pause" : "Play"}
        accessibilityHint={
          isPlaying
            ? "Pauses playback for everyone in the room"
            : "Resumes playback for everyone in the room"
        }
        onPress={onTogglePlay}
        style={styles.playButton}
      >
        <GradientFill colors={colors.gradient as [string, string]} borderRadius={21} />
        <Icon name={isPlaying ? "pause" : "play"} size={20} color={colors.text} />
      </Pressable>

      <Pressable
        accessibilityRole="adjustable"
        accessibilityLabel="Playback position"
        accessibilityHint="Tap a point on the bar to seek there for everyone"
        style={styles.scrubberTrack}
        onLayout={(e) => {
          trackWidthRef.current = e.nativeEvent.layout.width;
        }}
        onPress={handleTrackPress}
      >
        <View style={[styles.scrubberFill, { width: `${progress * 100}%` }]} />
        <View style={[styles.scrubberThumb, { left: `${progress * 100}%` }]} />
      </Pressable>

      <Text style={styles.timeText}>
        {formatTime(liveTime)} / {formatTime(duration)}
      </Text>
    </View>
  );
}

type HostUrlBarProps = {
  currentURL: string | null;
  onSubmit: (url: string) => void;
};

// Ported from rn-room.jsx's HostUrlBar — host-only, lets the host change the
// source mid-room. `Field` has no inline-icon/compact-height slot to match
// the mockup's single-row layout exactly; wrapped it with a `Button` in a
// row instead of extending the primitive for this one screen.
function HostUrlBar({ currentURL, onSubmit }: HostUrlBarProps) {
  const [value, setValue] = useState("");
  const valid = isPlayableUrl(value);

  const handleSubmit = () => {
    if (!valid) return;
    onSubmit(value.trim());
    setValue("");
  };

  return (
    <View style={styles.hostUrlBar}>
      <View style={styles.hostUrlRow}>
        <View style={styles.hostUrlField}>
          <Field
            mono
            value={value}
            onChangeText={setValue}
            placeholder="Enter video URL…"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
        <Button variant="primary" disabled={!valid} onPress={handleSubmit}>
          Set
        </Button>
      </View>

      {currentURL && (
        <View style={styles.nowPlayingRow}>
          <Icon name="check" size={12} color={colors.online} />
          <Text style={styles.nowPlayingLabel}>Now playing:</Text>
          <Text style={styles.nowPlayingValue} numberOfLines={1}>
            {currentURL}
          </Text>
        </View>
      )}
    </View>
  );
}

// Ported from rn-room.jsx (`RoomTopBar`/`VideoArea`/`PlaybackBar`/`HostUrlBar`
// — Phase 8a). The lower panel (viewers list / chat, `PanelTabs` and friends)
// stays a plain placeholder this phase; a later brief replaces it.
//
// Dropped (flagged, not silent): the mockup's "SYNCING · SAM SEEKED" flash —
// the play/pause/seek broadcast payloads don't name who triggered them, so
// there's no real data for that attribution, and a generic unattributed
// flash isn't worth the added timing/debounce logic here. Overflow "more"
// menu, kick/destroy/leave are all deferred to Phase 9.
const Room = ({ route }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;
  const socket = useSocket();
  const videoRef = useRef<VideoRef>(null);

  const clearRoom = useRoomStore((state) => state.clearRoom);
  const { isHost, viewers, hasPassword, expiresAt } = useRoomStore(
    useShallow((state) => ({
      isHost: state.isHost,
      viewers: state.viewers,
      hasPassword: state.hasPassword,
      expiresAt: state.expiresAt,
    }))
  );

  const clearPlayback = usePlaybackStore((state) => state.clearPlayback);
  const {
    remoteURL,
    isPlaying,
    lastSynced,
    currentTime: syncedTime,
  } = usePlaybackStore(
    useShallow((state) => ({
      remoteURL: state.remoteURL,
      isPlaying: state.isPlaying,
      lastSynced: state.lastSynced,
      currentTime: state.currentTime,
    }))
  );

  useRoomSocket(roomId);

  useEffect(() => {
    if (!socket) return;

    // Home (via SetSource) already creates/joins the room before navigating
    // here, so roomStore already holds it by the time this screen mounts —
    // re-emitting would silently create/join a duplicate. Only emit when the
    // store doesn't already reflect this room (e.g. the deep-link/direct-nav
    // path, which never went through create/join first).
    const alreadyHaveThisRoom = useRoomStore.getState().roomId === roomId;
    if (!alreadyHaveThisRoom) {
      if (actionType === "create") {
        socket.emit("create-room", { displayName });
      } else {
        socket.emit("join-room", { roomId, displayName });
      }
    }

    return () => {
      clearRoom();
      clearPlayback();
    };
  }, [socket, actionType, roomId, displayName, clearRoom, clearPlayback]);

  // Local player readiness, independent of playbackStore — the store holds
  // server-synced state; the player's own load/error status is local-only.
  const [playerStatus, setPlayerStatus] = useState<"idle" | "ready" | "error">("idle");
  const [liveTime, setLiveTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    setPlayerStatus("idle");
    setLiveTime(0);
    setDuration(0);
  }, [remoteURL]);

  // Hard-corrects drift whenever a real remote play/pause/seek event lands
  // (useRoomSocket's handlers now call setLastSynced for exactly this) —
  // distinct from the player's own onProgress ticking locally, which must
  // never trigger an imperative seek or it'd fight itself.
  useEffect(() => {
    if (lastSynced === null) return;
    videoRef.current?.seek(syncedTime);
    setLiveTime(syncedTime);
  }, [lastSynced, syncedTime]);

  const [expiryLabel, setExpiryLabel] = useState(() => formatExpiryRemaining(expiresAt));
  useEffect(() => {
    setExpiryLabel(formatExpiryRemaining(expiresAt));
    const interval = setInterval(() => setExpiryLabel(formatExpiryRemaining(expiresAt)), 60000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const videoBlockState = !remoteURL
    ? "empty"
    : playerStatus === "error"
      ? "error"
      : playerStatus !== "ready"
        ? "loading"
        : isPlaying
          ? "playing"
          : "paused";

  const handleLoad = (data: OnLoadData) => {
    setDuration(data.duration);
    setPlayerStatus("ready");
  };

  const handleProgress = (data: OnProgressData) => {
    setLiveTime(data.currentTime);
  };

  const handleVideoError = () => {
    setPlayerStatus("error");
  };

  const handleTogglePlay = () => {
    socket?.emit(isPlaying ? "pause" : "play", { roomId, playbackTime: liveTime });
  };

  const handleSeek = (targetTime: number) => {
    videoRef.current?.seek(targetTime);
    setLiveTime(targetTime);
    socket?.emit("seek", { roomId, playbackTime: targetTime });
  };

  const handleSetSource = (url: string) => {
    socket?.emit("set-video-source", { roomId, remoteURL: url });
  };

  const handleCopyCode = () => {
    Clipboard.setString(roomId);
    Toast.show({
      type: "default",
      text1: "Room code copied",
      props: { icon: "check", iconColor: colors.online },
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <RoomTopBar
        roomId={roomId}
        hasPassword={hasPassword}
        expiryLabel={expiryLabel}
        onCopy={handleCopyCode}
      />

      <VideoBlock
        state={videoBlockState}
        isHost={isHost}
        remoteURL={remoteURL}
        paused={!isPlaying}
        videoRef={videoRef}
        onLoad={handleLoad}
        onProgress={handleProgress}
        onError={handleVideoError}
        watchingCount={viewers.length}
      />

      <PlaybackBar
        isPlaying={isPlaying}
        liveTime={liveTime}
        duration={duration}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
      />

      {isHost && <HostUrlBar currentURL={remoteURL} onSubmit={handleSetSource} />}

      <View style={styles.panelPlaceholder}>
        <Text style={styles.panelPlaceholderText}>
          {viewers.length} {viewers.length === 1 ? "viewer" : "viewers"} in this room
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  codeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  codeText: {
    fontFamily: fonts.mono,
    fontSize: 15,
    color: colors.brand,
    letterSpacing: 1.6,
  },
  topBarSpacer: {
    flex: 1,
  },
  expiryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 100,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  expiryText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text2,
  },
  moreButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  playbackBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  playButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  scrubberTrack: {
    flex: 1,
    height: 5,
    borderRadius: 4,
    backgroundColor: colors.surface3,
    justifyContent: "center",
  },
  scrubberFill: {
    position: "absolute",
    left: 0,
    top: 0,
    height: "100%",
    borderRadius: 4,
    backgroundColor: colors.secondary,
  },
  scrubberThumb: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    backgroundColor: colors.text,
  },
  timeText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.text2,
    minWidth: 92,
    textAlign: "right",
  },
  hostUrlBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  hostUrlRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  hostUrlField: {
    flex: 1,
  },
  nowPlayingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  nowPlayingLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.text3,
  },
  nowPlayingValue: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text2,
  },
  panelPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  panelPlaceholderText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text3,
  },
});

export default Room;
