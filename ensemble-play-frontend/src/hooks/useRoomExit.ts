import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useHardwareBack } from "./useHardwareBack.ts";
import { useSocket } from "./useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import type { JoinFailure } from "./useRoomJoin.ts";
import type { RootStackParamList } from "../navigation/types.ts";

/**
 * Leaving Room: every way out goes through one confirm dialog, except once the room
 * has ended. Whatever opens later (full screen, a sheet, a dialog) registers its own
 * back handler and so closes before this one asks to leave.
 */
export function useRoomExit(roomId: string) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const socket = useSocket();
  const isHost = useRoomStore((state) => state.isHost);
  const endedReason = useRoomStore((state) => state.endedReason);
  const clearEndedReason = useRoomStore((state) => state.clearEndedReason);

  // Set before this screen's own navigation so `beforeRemove` lets it through.
  const bypassRemoveRef = useRef(false);
  const exitToHome = useCallback(() => {
    bypassRemoveRef.current = true;
    clearEndedReason();
    // Not `popToTop()`: a deep link opens Room with no Home beneath it.
    navigation.reset({ index: 0, routes: [{ name: "Home" }] });
  }, [navigation, clearEndedReason]);

  /** For an invite link that can't join as it is: Join takes over, with the code filled in. */
  const exitToJoin = useCallback(
    (failure?: JoinFailure) => {
      bypassRemoveRef.current = true;
      navigation.reset({
        index: 1,
        routes: [{ name: "Home" }, { name: "JoinRoom", params: { code: roomId, failure } }],
      });
    },
    [navigation, roomId]
  );

  /** Leaves without asking. A host ends the room for everyone and skips the ended card. */
  const leaveNow = useCallback(() => {
    if (socket?.connected) socket.emit(isHost ? "destroy-room" : "leave-room", { roomId });
    exitToHome();
  }, [socket, isHost, roomId, exitToHome]);

  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);
  const askToLeave = useCallback(() => setExitConfirmVisible(true), []);
  const cancelExit = useCallback(() => setExitConfirmVisible(false), []);

  useEffect(() => {
    if (endedReason) setExitConfirmVisible(false);
  }, [endedReason]);

  const confirmExit = () => {
    setExitConfirmVisible(false);
    // An emit made while disconnected would be buffered and sent after reconnecting,
    // from a socket in no room. The server drops the viewer itself, so just leave.
    if (!socket?.connected) {
      exitToHome();
      return;
    }
    if (isHost) {
      // The `room-destroyed` broadcast reaches the sender too, and Room's ended
      // card takes over from there.
      socket.emit("destroy-room", { roomId });
    } else {
      // The leave broadcast excludes the sender, so there is no reply to wait for.
      socket.emit("leave-room", { roomId });
      exitToHome();
    }
  };

  const requestExit = endedReason ? exitToHome : askToLeave;

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (bypassRemoveRef.current) return;
      e.preventDefault();
      requestExit();
    });
    return unsubscribe;
  }, [navigation, requestExit]);

  // `beforeRemove` never fires when Room is the only screen (a deep-link start):
  // Android would just background the app, so hardware back is handled here too.
  useHardwareBack(requestExit);

  return {
    exitConfirmVisible,
    askToLeave,
    cancelExit,
    confirmExit,
    leaveNow,
    exitToHome,
    exitToJoin,
  };
}
