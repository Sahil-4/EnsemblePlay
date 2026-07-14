import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { RootStackParamList } from "../navigation/types.ts";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

const EVENTS = {
  CREATE_ROOM: "create-room",
  JOIN_ROOM: "join-room",
  ROOM_CREATED: "room-created",
  ROOM_JOIN_SUCCESS: "room-join-success",
  ROOM_JOIN_FAILED: "room-join-failed",
  ERROR: "error",
} as const;

type SocketResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
};

type RoomPayload = {
  room: { _id: string };
};

const Room = ({ route }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;
  const socket = useSocket();
  const setRoom = useRoomStore((state) => state.setRoom);
  const clearRoom = useRoomStore((state) => state.clearRoom);
  const [status, setStatus] = useState<"pending" | "joined" | "error">("pending");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handleRoomCreated = (response: SocketResponse<RoomPayload>) => {
      if (!response.data) return;
      setRoom({
        roomId: response.data.room._id,
        displayName,
        isHost: true,
      });
      setStatus("joined");
    };

    const handleRoomJoinSuccess = (response: SocketResponse<RoomPayload>) => {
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

    socket.on(EVENTS.ROOM_CREATED, handleRoomCreated);
    socket.on(EVENTS.ROOM_JOIN_SUCCESS, handleRoomJoinSuccess);
    socket.on(EVENTS.ROOM_JOIN_FAILED, handleRoomJoinFailed);
    socket.on(EVENTS.ERROR, handleError);

    if (actionType === "create") {
      socket.emit(EVENTS.CREATE_ROOM, { displayName });
    } else {
      socket.emit(EVENTS.JOIN_ROOM, { roomId, displayName });
    }

    return () => {
      socket.off(EVENTS.ROOM_CREATED, handleRoomCreated);
      socket.off(EVENTS.ROOM_JOIN_SUCCESS, handleRoomJoinSuccess);
      socket.off(EVENTS.ROOM_JOIN_FAILED, handleRoomJoinFailed);
      socket.off(EVENTS.ERROR, handleError);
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
