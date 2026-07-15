import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { RootStackParamList } from "../navigation/types.ts";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import type { RoomData, SocketResponse } from "../types/socket.types.ts";

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

const Room = ({ route }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;
  const socket = useSocket();
  const setRoom = useRoomStore((state) => state.setRoom);
  const clearRoom = useRoomStore((state) => state.clearRoom);
  const [status, setStatus] = useState<"pending" | "joined" | "error">("pending");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handleRoomCreated = (response: SocketResponse<{ room: RoomData }>) => {
      if (!response.data) return;
      setRoom({
        roomId: response.data.room._id,
        displayName,
        isHost: true,
      });
      setStatus("joined");
    };

    const handleRoomJoinSuccess = (response: SocketResponse<{ room: RoomData }>) => {
      if (!response.data) return;
      setRoom({
        roomId: response.data.room._id,
        displayName,
        isHost: false,
      });
      setStatus("joined");
    };

    const handleRoomJoinFailed = (response: SocketResponse<{ message: string }>) => {
      setErrorMessage(response.error ?? "Failed to join room");
      setStatus("error");
    };

    const handleError = (response: SocketResponse<{ message: string }>) => {
      setErrorMessage(response.error ?? "Something went wrong");
      setStatus("error");
    };

    socket.on("room-created", handleRoomCreated);
    socket.on("room-join-success", handleRoomJoinSuccess);
    socket.on("room-join-failed", handleRoomJoinFailed);
    socket.on("error", handleError);

    if (actionType === "create") {
      socket.emit("create-room", { displayName });
    } else {
      socket.emit("join-room", { roomId, displayName });
    }

    return () => {
      socket.off("room-created", handleRoomCreated);
      socket.off("room-join-success", handleRoomJoinSuccess);
      socket.off("room-join-failed", handleRoomJoinFailed);
      socket.off("error", handleError);
      clearRoom();
    };
  }, [socket, actionType, roomId, displayName, setRoom, clearRoom]);

  return (
    <View style={styles.container}>
      <Text>{actionType === "create" ? "Create Room" : "Join Room"}</Text>
      <Text>roomId: {roomId}</Text>
      <Text>displayName: {displayName}</Text>
      <Text>status: {status}</Text>
      {errorMessage ? <Text>{errorMessage}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 4,
  },
});

export default Room;
