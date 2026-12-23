import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useShallow } from "zustand/react/shallow";
import Clipboard from "@react-native-clipboard/clipboard";
import Toast from "react-native-toast-message";
import Animated from "react-native-reanimated";

import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import type { ViewerData } from "../types/socket.types.ts";
import VideoBlock from "@components/VideoBlock/VideoBlock.tsx";
import BlockingOverlay from "@components/BlockingOverlay/BlockingOverlay.tsx";
import ConfirmSheet from "@components/ConfirmSheet/ConfirmSheet.tsx";
import RoomTopBar from "@components/Room/RoomTopBar.tsx";
import PlaybackBar from "@components/Room/PlaybackBar.tsx";
import HostUrlBar from "@components/Room/HostUrlBar.tsx";
import PanelTabs, { type PanelTab } from "@components/Room/PanelTabs.tsx";
import ViewerRow from "@components/Room/ViewerRow.tsx";
import ReadyBar from "@components/Room/ReadyBar.tsx";
import ChatPanel from "@components/Room/ChatPanel.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { usePlaybackSync } from "@hooks/usePlaybackSync.ts";
import { useLocalFilePick } from "@hooks/useLocalFilePick.ts";
import { useRoomExit } from "@hooks/useRoomExit.ts";
import { useMediaPermissions } from "@hooks/useMediaPermissions.ts";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { formatExpiryRemaining } from "../lib/formatRoom.ts";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";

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

const Room = ({ route }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;
  const socket = useSocket();

  // Without this, Android 13+ silently hides the background-playback notification.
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

  // Home stays mounted under Room, and each `useRoomSocket` instance adds the same
  // viewer or message, so the store can hold duplicates.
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
  const { sourceType, remoteURL, label } = usePlaybackStore(
    useShallow((state) => ({
      sourceType: state.sourceType,
      remoteURL: state.remoteURL,
      label: state.label,
    }))
  );

  useRoomSocket(roomId);

  // A deep link only carries `roomId`, so fall back to the saved profile name.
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

    // Usually the room was entered before navigating here, and emitting again would
    // create or join a duplicate. A deep link hasn't entered it yet. A room that
    // already ended is not rejoined; the overlay below explains why.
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

  const {
    videoRef,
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
  } = usePlaybackSync(roomId);

  const [expiryLabel, setExpiryLabel] = useState(() => formatExpiryRemaining(expiresAt));
  useEffect(() => {
    setExpiryLabel(formatExpiryRemaining(expiresAt));
    const interval = setInterval(() => setExpiryLabel(formatExpiryRemaining(expiresAt)), 60000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const handleSetSource = (url: string) => {
    socket?.emit("set-video-source", { roomId, sourceType: "remote", remoteURL: url });
  };

  const { sizeMismatch, handleHostPickFile, handlePickOwnCopy, handleUseAnyway, handlePickAgain } =
    useLocalFilePick(roomId);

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

  const [activeTab, setActiveTab] = useState<PanelTab>("viewers");
  const { exitConfirmVisible, setExitConfirmVisible, handleConfirmExit, exitToHome } = useRoomExit(
    roomId,
    activeTab,
    setActiveTab
  );

  const [kickTarget, setKickTarget] = useState<ViewerData | null>(null);

  const handleConfirmKick = () => {
    if (!kickTarget) return;
    socket?.emit("kick-viewer", { roomId, targetSocketId: kickTarget.socketId });
    setKickTarget(null);
  };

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
  const keyboardPadding = useKeyboardPadding();
  const insets = useSafeAreaInsets();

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

  // While the chat is open, new messages count as read.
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

  // No room data is left to show, so this replaces the screen instead of covering it.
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
          <ChatPanel
            messages={uniqueMessages}
            localSocketId={socket?.id}
            hostSocketId={host?.socketId}
            onSend={handleSendMessage}
          />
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
});

export default Room;
