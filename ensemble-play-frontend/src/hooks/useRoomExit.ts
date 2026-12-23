import { useEffect, useRef, useState } from "react";
import { BackHandler } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import { useSocket } from "./useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import type { PanelTab } from "@components/Room/PanelTabs.tsx";
import type { RootStackParamList } from "../navigation/types.ts";

/**
 * Leaving Room: every way out goes through one confirm sheet, except the exits
 * this hook triggers itself. Hardware back closes an open chat first.
 */
export function useRoomExit(
  roomId: string,
  activeTab: PanelTab,
  setActiveTab: (tab: PanelTab) => void
) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const socket = useSocket();
  const isHost = useRoomStore((state) => state.isHost);

  // Set before this screen's own navigation so `beforeRemove` lets it through.
  const bypassRemoveRef = useRef(false);
  const exitToHome = () => {
    bypassRemoveRef.current = true;
    // Not `popToTop()`: a deep link opens Room with no Home beneath it.
    navigation.reset({ index: 0, routes: [{ name: "Home" }] });
  };

  const [exitConfirmVisible, setExitConfirmVisible] = useState(false);

  const handleConfirmExit = () => {
    setExitConfirmVisible(false);
    // An emit made while disconnected would be buffered and sent after reconnecting,
    // from a socket in no room. The server drops the viewer itself, so just leave.
    if (!socket?.connected) {
      exitToHome();
      return;
    }
    if (isHost) {
      // The `room-destroyed` broadcast reaches the sender too, and Room's ended
      // overlay takes over from there.
      socket.emit("destroy-room", { roomId });
    } else {
      // The leave broadcast excludes the sender, so there is no reply to wait for.
      socket.emit("leave-room", { roomId });
      exitToHome();
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (bypassRemoveRef.current) return;
      e.preventDefault();
      setExitConfirmVisible(true);
    });
    return unsubscribe;
  }, [navigation]);

  // `beforeRemove` never fires when Room is the only screen (a deep-link start):
  // Android would just background the app, so hardware back is handled here too.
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
  }, [activeTab, setActiveTab]);

  return { exitConfirmVisible, setExitConfirmVisible, handleConfirmExit, exitToHome };
}
