import { useEffect, useMemo, useRef, useState } from "react";
import {
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useShallow } from "zustand/react/shallow";
import Clipboard from "@react-native-clipboard/clipboard";
import Toast from "react-native-toast-message";
import type { OnLoadData, OnProgressData, VideoRef } from "react-native-video";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import type { MessageData, ViewerData } from "../types/socket.types.ts";
import VideoBlock from "@components/VideoBlock/VideoBlock.tsx";
import GradientFill from "@components/GradientFill/GradientFill.tsx";
import Icon from "@components/Icon/Icon.tsx";
import Field from "@components/Field/Field.tsx";
import Button from "@components/Button/Button.tsx";
import Avatar from "@components/Avatar/Avatar.tsx";
import Chip from "@components/Chip/Chip.tsx";
import BlockingOverlay from "@components/BlockingOverlay/BlockingOverlay.tsx";
import ConfirmSheet from "@components/ConfirmSheet/ConfirmSheet.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useMediaPermissions } from "@hooks/useMediaPermissions.ts";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { isPlayableUrl } from "../lib/isPlayableUrl.ts";
import { pickLocalVideo, type PickedVideo } from "../lib/pickLocalVideo.ts";
import { pickHostVideo } from "../lib/pickHostVideo.ts";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";

const MAX_MESSAGE_LEN = 500;

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

const ENDED_OVERLAYS = {
  destroyed: {
    tone: "brand",
    icon: "door",
    title: "Room ended",
    body: "The host ended this watch party.",
  },
  kicked: {
    tone: "danger",
    icon: "userX",
    title: "You were removed",
    body: "The host removed you from this room.",
  },
  "connection-lost": {
    tone: "danger",
    icon: "wifiOff",
    title: "Connection lost",
    body: "You were disconnected from the room.",
  },
} as const;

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

function formatMessageTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getHours().toString().padStart(2, "0")}:${date.getMinutes().toString().padStart(2, "0")}`;
}

type RoomTopBarProps = {
  roomId: string;
  hasPassword: boolean;
  expiryLabel: string;
  onCopy: () => void;
  onMorePress: () => void;
};

// Ported from rn-room.jsx's RoomTopBar. The code's CSS gradient-text-clip
// effect has no RN equivalent without a MaskedView dependency (not already
// installed, out of scope to add for this); rendered in `colors.brand`
// (the existing tinted-text token) instead of inventing a gradient-text hack.
function RoomTopBar({ roomId, hasPassword, expiryLabel, onCopy, onMorePress }: RoomTopBarProps) {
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

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Room options"
        accessibilityHint="Opens a confirm dialog to end or leave this room"
        onPress={onMorePress}
        style={styles.moreButton}
      >
        <Icon name="more" size={20} color={colors.text} />
      </Pressable>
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

// Ported from rn-room.jsx's PlaybackBar. Drag-to-seek via a Gesture.Pan —
// a plain tap is a pan with ~0 movement, so one gesture covers both. Available
// to every viewer, not host-gated: confirmed by reading playback.service.ts,
// there's no host check on play/pause/seek server-side.
function PlaybackBar({ isPlaying, liveTime, duration, onTogglePlay, onSeek }: PlaybackBarProps) {
  const trackWidth = useSharedValue(0);
  const progress = duration > 0 ? Math.min(1, liveTime / duration) : 0;
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [scrubPreviewTime, setScrubPreviewTime] = useState<number | null>(null);

  // Smooths the scrubber between react-native-video's own ~250ms progress
  // ticks (its default `progressUpdateInterval`, unchanged here) instead of
  // the thumb visibly stepping every tick. A real jump — this device's own
  // tap-to-seek, a remote play/pause/seek sync correction, or a new source
  // loading — should still snap instantly, not slide across to the new
  // position, so ticks and jumps are told apart by the implied time delta: a
  // threshold comfortably bigger than one normal tick and comfortably
  // smaller than any real seek. Skipped entirely while the user is actively
  // dragging the thumb, so a remote correction can't yank it out from under
  // their finger — prevLiveTimeRef still updates so the delta baseline isn't
  // stale once the drag ends.
  const animatedProgress = useSharedValue(progress);
  const prevLiveTimeRef = useRef(liveTime);

  useEffect(() => {
    const deltaSeconds = Math.abs(liveTime - prevLiveTimeRef.current);
    prevLiveTimeRef.current = liveTime;

    if (isScrubbing) return;

    if (deltaSeconds < 1.5) {
      animatedProgress.value = withTiming(progress, { duration: 250, easing: Easing.linear });
    } else {
      animatedProgress.value = progress;
    }
  }, [liveTime, progress, animatedProgress, isScrubbing]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${animatedProgress.value * 100}%`,
  }));
  const thumbStyle = useAnimatedStyle(() => ({
    left: `${animatedProgress.value * 100}%`,
  }));

  const clampFraction = (x: number) => {
    "worklet";
    if (trackWidth.value <= 0) return 0;
    return Math.min(1, Math.max(0, x / trackWidth.value));
  };

  const panGesture = Gesture.Pan()
    .hitSlop({ top: 16, bottom: 16 })
    // Pan gestures only reach ACTIVE (and thus fire onEnd) after crossing the
    // platform's touch-slop distance — a true zero-movement tap would never
    // activate and onEnd would never run, silently dropping the seek. Forcing
    // minDistance to 0 makes a tap activate immediately, same as the old
    // Pressable's onPress did.
    .minDistance(0)
    .onBegin((event) => {
      if (duration <= 0) return;
      runOnJS(setIsScrubbing)(true);
      const fraction = clampFraction(event.x);
      animatedProgress.value = fraction;
      runOnJS(setScrubPreviewTime)(fraction * duration);
    })
    .onUpdate((event) => {
      if (duration <= 0) return;
      const fraction = clampFraction(event.x);
      animatedProgress.value = fraction;
      runOnJS(setScrubPreviewTime)(fraction * duration);
    })
    .onEnd((event) => {
      if (duration <= 0) {
        runOnJS(setIsScrubbing)(false);
        return;
      }
      const fraction = clampFraction(event.x);
      runOnJS(onSeek)(fraction * duration);
      runOnJS(setIsScrubbing)(false);
    })
    .onFinalize(() => {
      runOnJS(setIsScrubbing)(false);
    });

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

      <GestureDetector gesture={panGesture}>
        <View
          accessibilityRole="adjustable"
          accessibilityLabel="Playback position"
          accessibilityHint="Drag or tap a point on the bar to seek there for everyone"
          style={styles.scrubberTrack}
          onLayout={(e) => {
            trackWidth.value = e.nativeEvent.layout.width;
          }}
        >
          <Animated.View style={[styles.scrubberFill, fillStyle]} />
          <Animated.View style={[styles.scrubberThumb, thumbStyle]} />
        </View>
      </GestureDetector>

      <Text style={styles.timeText}>
        {formatTime(isScrubbing && scrubPreviewTime !== null ? scrubPreviewTime : liveTime)} /{" "}
        {formatTime(duration)}
      </Text>
    </View>
  );
}

type HostSourceMode = "url" | "file";

type HostUrlBarProps = {
  /** What is currently set as the room's source, already formatted for display. */
  nowPlaying: string | null;
  onSubmit: (url: string) => void;
  onPickFile: () => void;
};

// Ported from rn-room.jsx's HostUrlBar — host-only, lets the host change the
// source mid-room. `Field` has no inline-icon/compact-height slot to match
// the mockup's single-row layout exactly; wrapped it with a `Button` in a
// row instead of extending the primitive for this one screen.
// The URL/file switch is a plain two-option row: SegmentedControl's pill
// style is sized for full-width controls, not an inline row above a field.
function HostUrlBar({ nowPlaying, onSubmit, onPickFile }: HostUrlBarProps) {
  const [mode, setMode] = useState<HostSourceMode>("url");
  const [value, setValue] = useState("");
  const valid = isPlayableUrl(value);

  const handleSubmit = () => {
    if (!valid) return;
    onSubmit(value.trim());
    setValue("");
  };

  return (
    <View style={styles.hostUrlBar}>
      <View style={styles.hostModeRow}>
        {(["url", "file"] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={option === "url" ? "Enter URL" : "Pick local file"}
            accessibilityHint="Chooses how to set the room's video"
            accessibilityState={{ selected: mode === option }}
            onPress={() => setMode(option)}
            style={[styles.hostModeOption, mode === option && styles.hostModeOptionActive]}
          >
            <Text style={[styles.hostModeLabel, mode === option && styles.hostModeLabelActive]}>
              {option === "url" ? "Enter URL" : "Pick local file"}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === "url" ? (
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
      ) : (
        <Button variant="soft" fullWidth onPress={onPickFile}>
          Choose a video file
        </Button>
      )}

      {nowPlaying && (
        <View style={styles.nowPlayingRow}>
          <Icon name="check" size={12} color={colors.online} />
          <Text style={styles.nowPlayingLabel}>Now playing:</Text>
          <Text style={styles.nowPlayingValue} numberOfLines={1}>
            {nowPlaying}
          </Text>
        </View>
      )}
    </View>
  );
}

type PanelTab = "viewers" | "chat";

type PanelTabsProps = {
  active: PanelTab;
  viewersCount: number;
  unreadCount: number;
  onChange: (tab: PanelTab) => void;
};

// Ported from rn-room.jsx's PanelTabs — an underline-style switcher, distinct
// from `SegmentedControl`'s pill style (that component's own doc comment
// already flags Room's tabs as a different visual, not a literal reuse).
function PanelTabs({ active, viewersCount, unreadCount, onChange }: PanelTabsProps) {
  const viewersActive = active === "viewers";
  const chatActive = active === "chat";

  return (
    <View style={styles.panelTabs}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Viewers"
        accessibilityHint="Shows everyone in this room"
        accessibilityState={{ selected: viewersActive }}
        onPress={() => onChange("viewers")}
        style={styles.panelTab}
      >
        <Icon name="users" size={18} color={viewersActive ? colors.text : colors.text3} />
        <Text style={[styles.panelTabLabel, viewersActive && styles.panelTabLabelActive]}>
          Viewers
        </Text>
        {viewersCount > 0 && (
          <View style={[styles.panelTabBadge, viewersActive && styles.panelTabBadgeActive]}>
            <Text style={styles.panelTabBadgeText}>{viewersCount}</Text>
          </View>
        )}
        {viewersActive && <View style={styles.panelTabUnderline} />}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chat"
        accessibilityHint="Shows the room chat"
        accessibilityState={{ selected: chatActive }}
        onPress={() => onChange("chat")}
        style={styles.panelTab}
      >
        <Icon name="chat" size={18} color={chatActive ? colors.text : colors.text3} />
        <Text style={[styles.panelTabLabel, chatActive && styles.panelTabLabelActive]}>Chat</Text>
        {unreadCount > 0 && (
          <View style={[styles.panelTabBadge, chatActive && styles.panelTabBadgeActive]}>
            <Text style={styles.panelTabBadgeText}>{unreadCount}</Text>
          </View>
        )}
        {chatActive && <View style={styles.panelTabUnderline} />}
      </Pressable>
    </View>
  );
}

type ViewerRowProps = {
  viewer: ViewerData;
  isHostRow: boolean;
  isYou: boolean;
  canKick: boolean;
  onKick?: () => void;
};

// Ported from rn-room.jsx's ViewerRow. The ready state/subtext is the exact
// same real `viewer.isReady` data SyncStatus (Phase 7) already shows, just a
// different row layout. `canKick` X button is host-only, already gated to
// non-self rows by the caller; opens a confirm sheet rather than kicking
// directly (Phase 9).
function ViewerRow({ viewer, isHostRow, isYou, canKick, onKick }: ViewerRowProps) {
  return (
    <View style={styles.viewerRow}>
      <Avatar name={viewer.displayName} size={40} host={isHostRow} />
      <View style={styles.viewerInfo}>
        <View style={styles.viewerNameRow}>
          <Text style={styles.viewerName} numberOfLines={1}>
            {viewer.displayName}
          </Text>
          {isHostRow && <Chip tone="brand">HOST</Chip>}
          {isYou && <Chip tone="default">YOU</Chip>}
        </View>
        <Text style={[styles.viewerStatus, viewer.isReady && styles.viewerStatusReady]}>
          {viewer.isReady ? "Ready to watch" : "Not ready yet"}
        </Text>
      </View>
      {viewer.isReady && (
        <View style={styles.readyCheckCircle}>
          <Icon name="check" size={14} color={colors.online} />
        </View>
      )}
      {canKick && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Remove ${viewer.displayName}`}
          accessibilityHint="Opens a confirm dialog to remove this viewer from the room"
          onPress={onKick}
          style={styles.kickButton}
        >
          <Icon name="userX" size={16} color={colors.danger} />
        </Pressable>
      )}
    </View>
  );
}

type ReadyBarProps = {
  isReady: boolean;
  readyCount: number;
  total: number;
  onToggle: () => void;
};

// Ported from rn-room.jsx's ReadyBar — own ready toggle, pinned below the
// viewer list. Same `viewer-ready`/`viewer-unready` emit SyncStatus (Phase 7)
// already uses; duplicated rather than extracted into a shared hook, same
// call Phase 7 made for its own toggle.
function ReadyBar({ isReady, readyCount, total, onToggle }: ReadyBarProps) {
  return (
    <View style={styles.readyBar}>
      <View style={styles.readyBarInfo}>
        <Text style={styles.readyBarTitle}>
          {isReady ? "You're ready" : "Let everyone know you're set"}
        </Text>
        <Text style={styles.readyBarSubtitle}>
          {readyCount} of {total} ready to watch
        </Text>
      </View>
      <Button
        variant={isReady ? "ghost" : "primary"}
        small
        icon={isReady ? <Icon name="check" size={16} color={colors.online} /> : undefined}
        onPress={onToggle}
      >
        {isReady ? "Ready" : "I'm ready"}
      </Button>
    </View>
  );
}

type ChatBubbleProps = {
  message: MessageData;
  isSelf: boolean;
  isHostMsg: boolean;
};

// Ported from rn-room.jsx's ChatMsg — self/host/other variants only. The
// mockup's `system` variant ("Riya joined · 14:08") is dropped: there's no
// backend event or `MessageData` field for it (confirmed in
// socket.types.ts — no `type`/`system` field exists), and synthesizing
// client-side announcements from viewer-joined/left or play/pause events is
// materially more scope than this brief asks for. Chat only ever shows real
// sent messages.
function ChatBubble({ message, isSelf, isHostMsg }: ChatBubbleProps) {
  if (isSelf) {
    return (
      <View style={styles.chatRowSelf}>
        <View style={styles.chatBubbleSelfWrap}>
          <View style={styles.chatBubbleSelf}>
            <GradientFill colors={colors.gradient as [string, string]} borderRadius={16} />
            <Text style={styles.chatBubbleSelfText}>{message.content}</Text>
          </View>
          <Text style={styles.chatTimeSelf}>{formatMessageTime(message.timestamp)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.chatRowOther}>
      <Avatar name={message.viewerDisplayName} size={28} />
      <View style={styles.chatBubbleOtherWrap}>
        <View style={styles.chatOtherHeader}>
          <Text style={styles.chatOtherName} numberOfLines={1}>
            {message.viewerDisplayName}
          </Text>
          {isHostMsg && <Text style={styles.chatHostTag}>HOST</Text>}
          <Text style={styles.chatTimeOther}>{formatMessageTime(message.timestamp)}</Text>
        </View>
        <View style={styles.chatBubbleOther}>
          <Text style={styles.chatBubbleOtherText}>{message.content}</Text>
        </View>
      </View>
    </View>
  );
}

type ChatComposerProps = {
  onSend: (content: string) => void;
};

// Ported from rn-room.jsx's ChatComposer. Not built on `Field` — its
// label/counter chrome doesn't match this compact single-row shape, same
// call `HostUrlBar` already made about not repurposing `Field` for a shape
// it wasn't built for. Counter max is the real backend default
// (`MAX_MESSAGE_LEN`, confirmed in ensemble-play-backend/src/config.ts),
// which happens to match the mockup's "500" but isn't sourced from it.
function ChatComposer({ onSend }: ChatComposerProps) {
  const [value, setValue] = useState("");
  const trimmed = value.trim();

  const handleSend = () => {
    if (!trimmed) return;
    onSend(trimmed);
    setValue("");
  };

  return (
    <View style={styles.composer}>
      <View style={styles.composerRow}>
        <TextInput
          value={value}
          onChangeText={(text) => setValue(text.slice(0, MAX_MESSAGE_LEN))}
          placeholder="Say something…"
          placeholderTextColor={colors.text3}
          multiline
          style={styles.composerInput}
          accessibilityLabel="Chat message"
          accessibilityHint="Type a message to send to everyone in the room"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Send message"
          accessibilityHint="Sends your message to everyone in the room"
          disabled={!trimmed}
          onPress={handleSend}
          style={styles.sendButton}
        >
          {trimmed && (
            <GradientFill colors={colors.gradient as [string, string]} borderRadius={14} />
          )}
          <Icon name="send" size={18} color={trimmed ? colors.text : colors.text3} />
        </Pressable>
      </View>
      <Text style={styles.composerCounter}>
        {value.length} / {MAX_MESSAGE_LEN}
      </Text>
    </View>
  );
}

// Ported from rn-room.jsx (`RoomTopBar`/`VideoArea`/`PlaybackBar`/`HostUrlBar`
// — Phase 8a; `PanelTabs`/`ViewerRow`/`ReadyBar`/`ChatMsg`/`ChatComposer` —
// Phase 8b; overflow "more"/kick/destroy/leave/ended-state overlays —
// Phase 9).
//
// Dropped (flagged, not silent): the mockup's "SYNCING · SAM SEEKED" flash —
// the play/pause/seek broadcast payloads don't name who triggered them, so
// there's no real data for that attribution, and a generic unattributed
// flash isn't worth the added timing/debounce logic here. A host "leave and
// hand off to the next viewer" flow isn't built either (Phase 9 brief's own
// call) — the backend supports it, but the plan's own §8 table only names
// "destroy-room" for the host, so the host's only exit here is "End room".
const Room = ({ route, navigation }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;
  const socket = useSocket();
  const videoRef = useRef<VideoRef>(null);

  // Background-playback brief: requests the Android 13+ runtime notification
  // permission once, when playback starts — without it the foreground
  // service still runs but its notification silently never shows (confirmed
  // standard react-native-permissions/Android behavior). First real caller
  // of this hook (previously unused anywhere in the app). Notification-only,
  // not the combined camera/mic request — camera/mic aren't used by any live
  // feature yet, so entering a room shouldn't prompt for them.
  const { requestNotificationPermission } = useMediaPermissions();
  useEffect(() => {
    requestNotificationPermission();
  }, [requestNotificationPermission]);

  const clearRoom = useRoomStore((state) => state.clearRoom);
  const clearEndedReason = useRoomStore((state) => state.clearEndedReason);
  const clearRoomError = useRoomStore((state) => state.clearError);
  const { isHost, viewers, host, hasPassword, expiresAt, messages, endedReason, error } =
    useRoomStore(
      useShallow((state) => ({
        isHost: state.isHost,
        viewers: state.viewers,
        host: state.host,
        hasPassword: state.hasPassword,
        expiresAt: state.expiresAt,
        messages: state.messages,
        endedReason: state.endedReason,
        error: state.error,
      }))
    );

  // Same duplicate-listener root cause as `uniqueMessages` below (Home.tsx's
  // still-mounted `useRoomSocket(null)` double-processing every room event)
  // also duplicates `addViewer` calls — confirmed on-device via the same
  // React duplicate-key warning, this time on the viewer list. Same minimal,
  // in-scope fix: de-dupe by `socketId` before using `viewers` for anything
  // rendered or counted.
  const uniqueViewers = useMemo(() => {
    const seen = new Set<string>();
    const result: typeof viewers = [];
    for (const viewer of viewers) {
      if (seen.has(viewer.socketId)) continue;
      seen.add(viewer.socketId);
      result.push(viewer);
    }
    return result;
  }, [viewers]);

  const clearPlayback = usePlaybackStore((state) => state.clearPlayback);
  const setLocalUri = usePlaybackStore((state) => state.setLocalUri);
  const setPendingLocal = usePlaybackStore((state) => state.setPendingLocal);
  const {
    sourceType,
    remoteURL,
    label,
    sizeBytes,
    localUri,
    isPlaying,
    lastSynced,
    currentTime: syncedTime,
  } = usePlaybackStore(
    useShallow((state) => ({
      sourceType: state.sourceType,
      remoteURL: state.remoteURL,
      label: state.label,
      sizeBytes: state.sizeBytes,
      localUri: state.localUri,
      isPlaying: state.isPlaying,
      lastSynced: state.lastSynced,
      currentTime: state.currentTime,
    }))
  );

  useRoomSocket(roomId);

  // Real bug found on-device (Phase 10a): `ensembleplay://room/:roomId` deep
  // links only parse `roomId` (confirmed in AppNavigator.tsx's linking
  // config) — `displayName`/`actionType` are always undefined on that path.
  // Emitting `join-room` with no `displayName` left the viewer on a
  // permanently empty, never-joined screen with no error and no explanation
  // (confirmed: no `viewer joined room` line on the backend at all). Falls
  // back to the persisted profile name for exactly this path; every other
  // entry into `Room` (SetSource/SyncStatus) already supplies a real
  // `route.params.displayName`, so this never overrides those.
  const [resolvedDisplayName, setResolvedDisplayName] = useState<string | null>(
    displayName?.trim() ? displayName : null
  );

  useEffect(() => {
    if (resolvedDisplayName) return;
    getPersistedDisplayName().then((name) => {
      if (name) setResolvedDisplayName(name);
    });
  }, [resolvedDisplayName]);

  useEffect(() => {
    if (!socket || !resolvedDisplayName) return;

    // Home (via SetSource) already creates/joins the room before navigating
    // here, so roomStore already holds it by the time this screen mounts —
    // re-emitting would silently create/join a duplicate. Only emit when the
    // store doesn't already reflect this room (e.g. the deep-link/direct-nav
    // path, which never went through create/join first).
    // A room that already ended (e.g. connection lost before this screen
    // mounted) is not rejoined; the ended overlay below explains why.
    const { roomId: storedRoomId, endedReason: storedEndedReason } = useRoomStore.getState();
    if (storedRoomId !== roomId && !storedEndedReason) {
      if (actionType === "create") {
        socket.emit("create-room", { displayName: resolvedDisplayName });
      } else {
        socket.emit("join-room", { roomId, displayName: resolvedDisplayName });
      }
    }

    return () => {
      clearRoom();
      clearPlayback();
    };
  }, [socket, actionType, roomId, resolvedDisplayName, clearRoom, clearPlayback]);

  // Local player readiness, independent of playbackStore — the store holds
  // server-synced state; the player's own load/error status is local-only.
  const [playerStatus, setPlayerStatus] = useState<"idle" | "ready" | "error">("idle");
  const [liveTime, setLiveTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // A local source plays this device's own pick, not a synced URL, so every
  // gate that used to key on `remoteURL` keys on the URI actually being played.
  const effectiveUri = sourceType === "local" ? localUri : remoteURL;
  const needsLocalPick = sourceType === "local" && !localUri;

  useEffect(() => {
    setPlayerStatus("idle");
    setLiveTime(0);
    setDuration(0);
  }, [effectiveUri]);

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

  const videoBlockState = needsLocalPick
    ? "pick"
    : !effectiveUri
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
    // The last sync event fired before this player existed (a late pick or
    // join), so the file would otherwise start at 0:00. Catch up once to where
    // the room is now: synced time plus however long it has been playing.
    const elapsed = isPlaying && lastSynced !== null ? (Date.now() - lastSynced) / 1000 : 0;
    const roomTime = Math.min(syncedTime + Math.max(0, elapsed), data.duration);
    if (roomTime > 0) {
      videoRef.current?.seek(roomTime);
      setLiveTime(roomTime);
    }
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
    socket?.emit("set-video-source", { roomId, sourceType: "remote", remoteURL: url });
  };

  // Host: the URI stays on this device. Only label + size go to the server,
  // and the pick is held as pending until the server's echo accepts it.
  const handleHostPickFile = async () => {
    const pick = await pickHostVideo();
    if (!pick) return;
    setPendingLocal(pick);
    socket?.emit("set-video-source", {
      roomId,
      sourceType: "local",
      label: pick.label,
      sizeBytes: pick.sizeBytes,
    });
  };

  // A different size usually means a different encode of the "same" video, so
  // warn — but never block: the user can always play their file anyway.
  const [sizeMismatch, setSizeMismatch] = useState<PickedVideo | null>(null);

  const handlePickOwnCopy = async () => {
    let file: PickedVideo | null;
    try {
      file = await pickLocalVideo();
    } catch {
      Toast.show({ type: "default", text1: "Couldn't open the file picker" });
      return;
    }
    if (!file) return;
    // An unknown size can't be compared, so it proceeds without a warning.
    if (file.size !== null && sizeBytes !== null && file.size !== sizeBytes) {
      setSizeMismatch(file);
      return;
    }
    setLocalUri(file.uri);
  };

  const handleUseAnyway = () => {
    if (sizeMismatch) setLocalUri(sizeMismatch.uri);
    setSizeMismatch(null);
  };

  const handlePickAgain = () => {
    setSizeMismatch(null);
    handlePickOwnCopy();
  };

  const nowPlayingLabel =
    sourceType === "local" ? (label ? `Local file: ${label}` : null) : remoteURL;

  const handleCopyCode = () => {
    Clipboard.setString(roomId);
    Toast.show({
      type: "default",
      text1: "Room code copied",
      props: { icon: "check", iconColor: colors.online },
    });
  };

  // Set right before any navigation this screen triggers on itself
  // (optimistic leave, or the ended-state overlay's CTA) so the
  // `beforeRemove` guard below doesn't intercept its own exit and reopen the
  // confirm sheet in a loop.
  const bypassRemoveRef = useRef(false);
  const exitToHome = () => {
    bypassRemoveRef.current = true;
    // Real bug found on-device (Phase 10a): `popToTop()` throws "action not
    // handled by any navigator" when `Room` is the only screen in the stack
    // — exactly what a deep-link cold start (`ensembleplay://room/:roomId`)
    // produces, since there's no `Home` beneath it to pop to. `reset()`
    // replaces the whole stack unconditionally, so it works the same whether
    // `Room` was reached via SetSource/SyncStatus (deep stack) or a deep
    // link (stack of one).
    navigation.reset({ index: 0, routes: [{ name: "Home" }] });
  };

  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);
  const [kickTarget, setKickTarget] = useState<ViewerData | null>(null);

  const handleConfirmExit = () => {
    setExitConfirmVisible(false);
    // While disconnected socket.io would buffer the emit and send it after
    // reconnecting, from a socket that is in no room. The server already drops
    // a disconnected viewer itself, so just leave.
    if (!socket?.connected) {
      exitToHome();
      return;
    }
    if (isHost) {
      // No navigation here — the `endedReason` effect (early return below)
      // handles it once the `room-destroyed` broadcast comes back, which
      // includes the sender (`io.to()` in the controller), same as every
      // other viewer. Keeps exit navigation on one single code path instead
      // of special-casing the destroyer.
      socket.emit("destroy-room", { roomId });
    } else {
      // Unlike destroy, `leave-room`'s plain-viewer path broadcasts via
      // `socket.to()`, which excludes the sender — nothing comes back to
      // wait for, so exit optimistically right after the emit.
      socket.emit("leave-room", { roomId });
      exitToHome();
    }
  };

  const handleConfirmKick = () => {
    if (!kickTarget) return;
    socket?.emit("kick-viewer", { roomId, targetSocketId: kickTarget.socketId });
    setKickTarget(null);
  };

  // Intercepts hardware back / swipe-back so leaving `Room` always goes
  // through the same confirm sheet as the "more" button, instead of silently
  // popping and leaving a zombie viewer connection server-side.
  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (bypassRemoveRef.current) return;
      e.preventDefault();
      setExitConfirmVisible(true);
    });
    return unsubscribe;
  }, [navigation]);

  // Real bug found in review (Phase 10a addendum): `beforeRemove` only fires
  // when the navigator actually attempts to remove/pop a screen. When `Room`
  // is reached via the deep link with nothing else in the stack (a cold
  // start straight into `Room`), Android's hardware back has nothing to pop
  // — it falls through to the OS default (backgrounds the app) without the
  // navigator ever attempting a removal, so `beforeRemove` never fires and
  // the confirm sheet gets silently bypassed. This is additive, not a
  // replacement: `beforeRemove` still covers iOS swipe-back and any
  // programmatic back action, which `BackHandler` doesn't see at all.
  // Declared before the back handler below, which reads it: a `const` used
  // in an earlier effect's dependency array would be in its temporal dead zone.
  const [activeTab, setActiveTab] = useState<PanelTab>("viewers");

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (bypassRemoveRef.current) return false;
      // The chat overlay covers the room, so back closes it before it can mean "leave".
      if (activeTab === "chat") {
        setActiveTab("viewers");
        return true;
      }
      setExitConfirmVisible(true);
      return true;
    });
    return () => subscription.remove();
  }, [activeTab]);

  useEffect(() => {
    if (!error) return;
    Toast.show({
      type: "default",
      text1: error,
      props: { icon: "alert", iconColor: colors.danger },
    });
    clearRoomError();
  }, [error, clearRoomError]);

  const [chatSeenCount, setChatSeenCount] = useState(0);
  const chatScrollRef = useRef<ScrollView>(null);
  const keyboardPadding = useKeyboardPadding();
  const insets = useSafeAreaInsets();

  // Real, reproducible bug found on-device: `roomStore.messages` can contain
  // the exact same message twice. Root cause confirmed by elimination — a
  // throwaway socket.io-client script proved the backend emits
  // "receive-message" exactly once per send — so the duplicate is added
  // client-side. `useRoomSocket` is also still mounted (and its listeners
  // still active) on `Home.tsx` (`useRoomSocket(null)`, needed there so the
  // create-room flow can populate the store before navigating away) because
  // React Navigation's native-stack doesn't unmount a screen just because
  // you've navigated past it — this is the exact gap Phase 4's lessons-log
  // entry already flagged ("events could be missed... worth a dedicated
  // small fix later, e.g. hoisting the subscription to always be active").
  // Every mounted `useRoomSocket` instance independently calls `addMessage`
  // for the same event, so the store ends up with two identical entries.
  // React's own duplicate-key warning on the resulting `.map()` ("Non-unique
  // keys may cause children to be duplicated and/or omitted — unsupported")
  // also explains the second, stranger-looking symptom this surfaced: one of
  // the two identical bubbles rendering with stale/wrong `isSelf`/`isHostMsg`
  // props, since React's reconciliation for colliding keys is explicitly
  // undefined behavior, not a bug in the `isSelf` comparison itself.
  //
  // The real fix is the architectural one Phase 4 already named (hoist
  // `useRoomSocket` to mount once, app-wide) — out of this phase's file
  // scope (`Room.tsx` only). De-duplicating by `id` here is a minimal,
  // in-scope fix for this screen's own rendering; `roomStore.messages`
  // itself still holds the duplicate underneath. `uniqueViewers` above
  // applies the exact same fix for the same reason — confirmed on-device,
  // same duplicate-key warning, this time on `addViewer`.
  const uniqueMessages = useMemo(() => {
    const seen = new Set<string>();
    const result: typeof messages = [];
    for (const message of messages) {
      if (seen.has(message.id)) continue;
      seen.add(message.id);
      result.push(message);
    }
    return result;
  }, [messages]);

  // Keeps the Chat badge's unread count honest: synced to the real message
  // count whenever the tab is active (including as new messages keep
  // arriving while already on it), not just on the transition into it.
  useEffect(() => {
    if (activeTab === "chat") {
      setChatSeenCount(uniqueMessages.length);
    }
  }, [activeTab, uniqueMessages.length]);

  const unreadCount = Math.max(0, uniqueMessages.length - chatSeenCount);

  const localViewer = uniqueViewers.find((viewer) => viewer.socketId === socket?.id);
  const isLocalReady = localViewer?.isReady ?? false;
  const readyCount = uniqueViewers.filter((viewer) => viewer.isReady).length;

  const handleToggleReady = () => {
    socket?.emit(isLocalReady ? "viewer-unready" : "viewer-ready", { roomId });
  };

  const handleSendMessage = (content: string) => {
    socket?.emit("send-message", { roomId, messageContent: content });
  };

  const othersCount = Math.max(0, uniqueViewers.length - 1);

  // There's no real room data left to show underneath once the room is
  // destroyed, lost, or the local viewer is kicked — an early return instead of
  // an overlay on top of (now-stale) screen content.
  if (endedReason) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <BlockingOverlay
          {...ENDED_OVERLAYS[endedReason]}
          cta="Back to home"
          onCtaPress={() => {
            clearEndedReason();
            exitToHome();
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <RoomTopBar
        roomId={roomId}
        hasPassword={hasPassword}
        expiryLabel={expiryLabel}
        onCopy={handleCopyCode}
        onMorePress={() => setExitConfirmVisible(true)}
      />

      <VideoBlock
        state={videoBlockState}
        isHost={isHost}
        remoteURL={effectiveUri}
        pickLabel={label}
        onPickFile={handlePickOwnCopy}
        paused={!isPlaying}
        videoRef={videoRef}
        onLoad={handleLoad}
        onProgress={handleProgress}
        onError={handleVideoError}
        watchingCount={uniqueViewers.length}
        playInBackground
        showNotificationControls
        roomId={roomId}
      />

      <PlaybackBar
        isPlaying={isPlaying}
        liveTime={liveTime}
        duration={duration}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
      />

      {isHost && (
        <HostUrlBar
          nowPlaying={nowPlayingLabel}
          onSubmit={handleSetSource}
          onPickFile={handleHostPickFile}
        />
      )}

      <PanelTabs
        active={activeTab}
        viewersCount={uniqueViewers.length}
        unreadCount={unreadCount}
        onChange={setActiveTab}
      />

      {activeTab === "viewers" ? (
        <View style={styles.panelBody}>
          <ScrollView style={styles.panelScroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionLabel}>In this room · {uniqueViewers.length}</Text>
            {uniqueViewers.map((viewer) => (
              <ViewerRow
                key={viewer.socketId}
                viewer={viewer}
                isHostRow={viewer.socketId === host?.socketId}
                isYou={viewer.socketId === socket?.id}
                canKick={isHost && viewer.socketId !== socket?.id}
                onKick={() => setKickTarget(viewer)}
              />
            ))}
          </ScrollView>
          <ReadyBar
            isReady={isLocalReady}
            readyCount={readyCount}
            total={uniqueViewers.length}
            onToggle={handleToggleReady}
          />
        </View>
      ) : null}

      {activeTab === "chat" && (
        <Animated.View
          style={[styles.chatOverlay, { top: insets.top, bottom: insets.bottom }, keyboardPadding]}
        >
          <PanelTabs
            active={activeTab}
            viewersCount={uniqueViewers.length}
            unreadCount={unreadCount}
            onChange={setActiveTab}
          />
          <ScrollView
            ref={chatScrollRef}
            style={styles.panelScroll}
            contentContainerStyle={styles.chatScrollContent}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}
          >
            {uniqueMessages.map((message) => (
              <ChatBubble
                key={message.id}
                message={message}
                isSelf={message.viewerSocketId === socket?.id}
                isHostMsg={message.viewerSocketId === host?.socketId}
              />
            ))}
          </ScrollView>
          <ChatComposer onSend={handleSendMessage} />
        </Animated.View>
      )}

      {exitConfirmVisible &&
        (isHost ? (
          <ConfirmSheet
            icon="door"
            title="End room?"
            body={
              othersCount > 0
                ? `This ends the watch party for everyone — including the ${othersCount} other ${othersCount === 1 ? "person" : "people"} here.`
                : "This ends the watch party for everyone here."
            }
            confirmLabel="End room"
            danger
            onCancel={() => setExitConfirmVisible(false)}
            onConfirm={handleConfirmExit}
          />
        ) : (
          <ConfirmSheet
            icon="door"
            title="Leave room?"
            body="You can rejoin later with the room code."
            confirmLabel="Leave"
            danger
            onCancel={() => setExitConfirmVisible(false)}
            onConfirm={handleConfirmExit}
          />
        ))}

      {sizeMismatch && (
        <ConfirmSheet
          icon="alert"
          title="File size doesn't match"
          body="This file's size doesn't match the host's — playback may drift."
          cancelLabel="Pick again"
          confirmLabel="Use anyway"
          danger={false}
          onCancel={handlePickAgain}
          onConfirm={handleUseAnyway}
        />
      )}

      {kickTarget && (
        <ConfirmSheet
          icon="userX"
          title={`Remove ${kickTarget.displayName}?`}
          body="They'll be disconnected from this room immediately."
          confirmLabel="Remove"
          danger
          onCancel={() => setKickTarget(null)}
          onConfirm={handleConfirmKick}
        />
      )}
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
  hostModeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  hostModeOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hostModeOptionActive: {
    backgroundColor: colors.surface3,
    borderColor: colors.brand,
  },
  hostModeLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
  },
  hostModeLabelActive: {
    color: colors.text,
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
  panelTabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  panelTab: {
    flex: 1,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  panelTabLabel: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  panelTabLabelActive: {
    color: colors.text,
  },
  panelTabBadge: {
    minWidth: 20,
    paddingHorizontal: 6,
    height: 18,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  panelTabBadgeActive: {
    backgroundColor: colors.surface3,
  },
  panelTabBadgeText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text,
  },
  panelTabUnderline: {
    position: "absolute",
    left: "50%",
    bottom: 0,
    marginLeft: -17,
    width: 34,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: colors.secondary,
  },
  panelBody: {
    flex: 1,
  },
  panelScroll: {
    flex: 1,
  },
  chatOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: colors.background,
  },
  sectionLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.text3,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  viewerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  viewerInfo: {
    flex: 1,
    minWidth: 0,
  },
  viewerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  viewerName: {
    fontFamily: fonts.display,
    fontSize: 15,
    color: colors.text,
    letterSpacing: -0.15,
    flexShrink: 1,
  },
  viewerStatus: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    marginTop: 2,
  },
  viewerStatusReady: {
    color: colors.online,
  },
  readyCheckCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: withAlpha(colors.online, 0.14),
    borderWidth: 1,
    borderColor: withAlpha(colors.online, 0.35),
    alignItems: "center",
    justifyContent: "center",
  },
  kickButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: withAlpha(colors.danger, 0.1),
    borderWidth: 1,
    borderColor: withAlpha(colors.danger, 0.25),
    alignItems: "center",
    justifyContent: "center",
  },
  readyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  readyBarInfo: {
    flex: 1,
  },
  readyBarTitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text,
  },
  readyBarSubtitle: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.text3,
    marginTop: 2,
  },
  chatScrollContent: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chatRowSelf: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginVertical: 7,
  },
  chatBubbleSelfWrap: {
    maxWidth: "78%",
  },
  chatBubbleSelf: {
    borderRadius: 16,
    borderBottomRightRadius: 4,
    overflow: "hidden",
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chatBubbleSelfText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  chatTimeSelf: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text4,
    textAlign: "right",
    marginTop: 3,
  },
  chatRowOther: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginVertical: 7,
  },
  chatBubbleOtherWrap: {
    maxWidth: "78%",
  },
  chatOtherHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
    marginLeft: 12,
    marginBottom: 3,
  },
  chatOtherName: {
    fontFamily: fonts.display,
    fontSize: 12,
    color: colors.text,
    flexShrink: 1,
  },
  chatHostTag: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.brand,
    backgroundColor: withAlpha(colors.primary, 0.15),
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
  },
  chatTimeOther: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text4,
  },
  chatBubbleOther: {
    borderRadius: 16,
    borderTopLeftRadius: 4,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  chatBubbleOtherText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  composer: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  composerCounter: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text4,
    textAlign: "right",
    marginTop: 5,
  },
});

export default Room;
