import { useCallback, useEffect, useMemo, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useShallow } from "zustand/react/shallow";
import Toast from "react-native-toast-message";
import Animated from "react-native-reanimated";

import { RootStackParamList } from "../navigation/types.ts";
import { colors } from "@constants/theme.ts";
import type { ViewerData } from "../types/socket.types.ts";
import ChangeVideoSheet from "@components/Room/ChangeVideoSheet.tsx";
import ChatPanel from "@components/Room/ChatPanel.tsx";
import PeopleSheet from "@components/Room/PeopleSheet.tsx";
import PeopleStrip from "@components/Room/PeopleStrip.tsx";
import RoomDialogs from "@components/Room/RoomDialogs.tsx";
import RoomEndedCard from "@components/Room/RoomEndedCard.tsx";
import RoomMenuSheet from "@components/Room/RoomMenuSheet.tsx";
import RoomPlayer from "@components/Room/RoomPlayer.tsx";
import SharedMediaDialog from "@components/SharedMedia/SharedMediaDialog.tsx";
import { useCompactTyping } from "@hooks/useCompactTyping.ts";
import { useFullScreen } from "@hooks/useFullScreen.ts";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useLocalFilePick } from "@hooks/useLocalFilePick.ts";
import { useMediaPermissions } from "@hooks/useMediaPermissions.ts";
import { useRoomEntry } from "@hooks/useRoomEntry.ts";
import { useRoomExit } from "@hooks/useRoomExit.ts";
import { useRoomSharedMedia } from "@hooks/useRoomSharedMedia.ts";
import { useRoomSheets } from "@hooks/useRoomSheets.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useSocket } from "@hooks/useSocket.ts";
import { useUnreadCount } from "@hooks/useUnreadCount.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { uniqueBy } from "../lib/uniqueBy.ts";

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

const hiddenIf = (hidden: boolean) => (hidden ? "no-hide-descendants" : "auto");

const Room = ({ route }: RoomScreenProps) => {
  const { roomId } = route.params;
  const socket = useSocket();
  const insets = useSafeAreaInsets();

  // Without this, Android 13+ silently hides the background-playback notification. Asked
  // only once inside: an invite link that can't join goes to Join instead.
  const { requestNotificationPermission } = useMediaPermissions();
  const joined = useRoomStore((state) => state.roomId === roomId);
  useEffect(() => {
    if (joined) requestNotificationPermission();
  }, [joined, requestNotificationPermission]);

  useRoomSocket(roomId);

  const room = useRoomStore(
    useShallow((state) => ({
      isHost: state.isHost,
      viewers: state.viewers,
      host: state.host,
      expiresAt: state.expiresAt,
      messages: state.messages,
      endedReason: state.endedReason,
      error: state.error,
      clearError: state.clearError,
    }))
  );
  const { isHost, host, endedReason, error, clearError } = room;

  // Home stays mounted under Room, and each `useRoomSocket` instance adds the same
  // viewer or message, so the store can hold duplicates.
  const viewers = useMemo(() => uniqueBy(room.viewers, (v) => v.socketId), [room.viewers]);
  const messages = useMemo(() => uniqueBy(room.messages, (m) => m.id), [room.messages]);

  useEffect(() => {
    if (!error) return;
    Toast.show({
      type: "default",
      text1: error,
      props: { icon: "alert", iconColor: colors.danger },
    });
    clearError();
  }, [error, clearError]);

  const {
    exitConfirmVisible,
    askToLeave,
    cancelExit,
    confirmExit,
    leaveNow,
    exitToHome,
    exitToJoin,
  } = useRoomExit(roomId);
  useRoomEntry(route.params, exitToJoin);
  const { isFullScreen, enter, exit: exitFullScreen } = useFullScreen();
  const { sheet, openMenu, openPeople, openChangeVideo, closeSheet } = useRoomSheets();
  const { sizeMismatch, dismissSizeMismatch, handlePickOwnCopy, handleUseAnyway, handlePickAgain } =
    useLocalFilePick();
  const [removeTarget, setRemoveTarget] = useState<ViewerData | null>(null);
  const cancelRemove = useCallback(() => setRemoveTarget(null), []);

  useEffect(() => {
    if (!endedReason) return;
    exitFullScreen();
    cancelRemove();
    dismissSizeMismatch();
  }, [endedReason, exitFullScreen, cancelRemove, dismissSizeMismatch]);

  const closeOverlays = useCallback(() => {
    Keyboard.dismiss();
    exitFullScreen();
    closeSheet();
    cancelExit();
    cancelRemove();
    dismissSizeMismatch();
  }, [exitFullScreen, closeSheet, cancelExit, cancelRemove, dismissSizeMismatch]);
  const sharedMedia = useRoomSharedMedia(route.params, { closeOverlays, exitToHome, leaveNow });

  const enterFullScreen = useCallback(() => {
    Keyboard.dismiss();
    closeSheet();
    enter();
  }, [closeSheet, enter]);

  // The sheet it was opened from only exists in portrait.
  const chooseVideo = useCallback(() => {
    exitFullScreen();
    openChangeVideo();
  }, [exitFullScreen, openChangeVideo]);

  const confirmRemove = () => {
    if (!removeTarget) return;
    socket?.emit("kick-viewer", { roomId, targetSocketId: removeTarget.socketId });
    setRemoveTarget(null);
  };

  const localSocketId = socket?.id;
  const isReady = viewers.find((viewer) => viewer.socketId === localSocketId)?.isReady ?? false;
  const toggleReady = useCallback(() => {
    socket?.emit(isReady ? "viewer-unready" : "viewer-ready", { roomId });
  }, [socket, isReady, roomId]);
  const sendMessage = useCallback(
    (content: string) => {
      // An invite link opens Room before there is a connection. Offline, the message
      // would be buffered and sent some time later.
      if (!socket?.connected) return;
      socket.emit("send-message", { roomId, messageContent: content });
    },
    [socket, roomId]
  );

  const unreadCount = useUnreadCount(isFullScreen, messages.length);
  const keyboardPadding = useKeyboardPadding(Math.max(16, insets.bottom), 8);
  const compactTyping = useCompactTyping();

  if (endedReason) return <RoomEndedCard reason={endedReason} onGoHome={exitToHome} />;

  const dialogOpen =
    exitConfirmVisible ||
    removeTarget !== null ||
    sizeMismatch !== null ||
    sharedMedia.question !== null;
  const overlayOpen = dialogOpen || sheet !== null;

  return (
    <View style={styles.container}>
      {/* `collapsable` keeps this a native view at all times. Otherwise the accessibility
          prop below adds and removes it, which moves the video to another parent. */}
      <View
        collapsable={false}
        style={isFullScreen ? styles.fill : undefined}
        importantForAccessibility={hiddenIf(dialogOpen)}
      >
        <RoomPlayer
          roomId={roomId}
          isHost={isHost}
          hostName={host?.displayName}
          viewers={viewers}
          isFullScreen={isFullScreen}
          unreadCount={unreadCount}
          overlayOpen={overlayOpen}
          onLeave={askToLeave}
          onOpenMenu={openMenu}
          onChooseVideo={chooseVideo}
          onPickOwnCopy={handlePickOwnCopy}
          onEnterFullScreen={enterFullScreen}
          onExitFullScreen={exitFullScreen}
        />
      </View>

      {/* Hidden, not unmounted, in full screen: a half-typed message must survive. */}
      <View
        style={isFullScreen ? styles.hidden : styles.fill}
        importantForAccessibility={hiddenIf(dialogOpen)}
      >
        <Animated.View
          style={[styles.fill, keyboardPadding]}
          importantForAccessibility={hiddenIf(sheet !== null)}
        >
          {viewers.length > 0 && !compactTyping && (
            <PeopleStrip
              viewers={viewers}
              isReady={isReady}
              onOpenPeople={openPeople}
              onToggleReady={toggleReady}
            />
          )}
          <ChatPanel messages={messages} localSocketId={localSocketId} onSend={sendMessage} />
        </Animated.View>

        {sheet === "menu" && (
          <RoomMenuSheet
            roomId={roomId}
            isHost={isHost}
            expiresAt={room.expiresAt}
            peopleCount={viewers.length}
            readyCount={viewers.filter((viewer) => viewer.isReady).length}
            onChangeVideo={openChangeVideo}
            onOpenPeople={openPeople}
            onLeave={askToLeave}
            onClose={closeSheet}
          />
        )}
        {sheet === "people" && (
          <PeopleSheet
            roomId={roomId}
            viewers={viewers}
            hostSocketId={host?.socketId}
            localSocketId={localSocketId}
            isHost={isHost}
            onRemove={setRemoveTarget}
            onClose={closeSheet}
          />
        )}
        {sheet === "changeVideo" && <ChangeVideoSheet roomId={roomId} onClose={closeSheet} />}
      </View>

      <RoomDialogs
        isHost={isHost}
        othersCount={Math.max(0, viewers.length - 1)}
        exitVisible={exitConfirmVisible}
        onCancelExit={cancelExit}
        onConfirmExit={confirmExit}
        removeTarget={removeTarget}
        onCancelRemove={cancelRemove}
        onConfirmRemove={confirmRemove}
        sizeMismatch={sizeMismatch !== null}
        onPickAgain={handlePickAgain}
        onUseAnyway={handleUseAnyway}
        onDismissMismatch={dismissSizeMismatch}
      />
      {sharedMedia.question && (
        <SharedMediaDialog
          media={sharedMedia.question}
          isHost={isHost}
          onChangeVideo={sharedMedia.changeVideo}
          onStartNewRoom={sharedMedia.startNewRoom}
          onCancel={sharedMedia.cancel}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  fill: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
});

// An invite link opened inside a room only changes the params: start over for the new code.
const RoomByCode = (props: RoomScreenProps) => <Room key={props.route.params.roomId} {...props} />;

export default RoomByCode;
