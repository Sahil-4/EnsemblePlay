import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useShallow } from "zustand/react/shallow";

import { RootStackParamList } from "../navigation/types.ts";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

const Room = ({ route }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;
  const socket = useSocket();

  const clearRoom = useRoomStore((state) => state.clearRoom);
  const { isHost, viewers, messages, error, expiresAt } = useRoomStore(
    useShallow((state) => ({
      isHost: state.isHost,
      viewers: state.viewers,
      messages: state.messages,
      error: state.error,
      expiresAt: state.expiresAt,
    }))
  );

  const clearPlayback = usePlaybackStore((state) => state.clearPlayback);
  const { remoteURL, isPlaying, currentTime } = usePlaybackStore(
    useShallow((state) => ({
      remoteURL: state.remoteURL,
      isPlaying: state.isPlaying,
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

  const handlePlay = () => socket?.emit("play", { roomId, playbackTime: currentTime });
  const handlePause = () => socket?.emit("pause", { roomId, playbackTime: currentTime });
  const handleSeek = (time: number) => socket?.emit("seek", { roomId, playbackTime: time });
  const handleSendMessage = (content: string) =>
    socket?.emit("send-message", { roomId, messageContent: content });
  const handleSetVideoSource = (url: string) =>
    socket?.emit("set-video-source", { roomId, remoteURL: url });
  const handleLeave = () => socket?.emit("leave-room", { roomId });

  return (
    <View style={styles.container}>
      <Text>{actionType === "create" ? "Create Room" : "Join Room"}</Text>
      <Text>roomId: {roomId}</Text>
      <Text>displayName: {displayName}</Text>
      <Text>isHost: {String(isHost)}</Text>
      <Text>viewers: {viewers.length}</Text>
      <Text>messages: {messages.length}</Text>
      <Text>remoteURL: {remoteURL ?? "none"}</Text>
      <Text>isPlaying: {String(isPlaying)}</Text>
      <Text>expiresAt: {expiresAt ?? "n/a"}</Text>
      {error ? <Text>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 4,
  },
});

export default Room;
