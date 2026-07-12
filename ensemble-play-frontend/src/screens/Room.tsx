import { StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";

type RoomScreenProps = NativeStackScreenProps<RootStackParamList, "Room">;

const Room = ({ route }: RoomScreenProps) => {
  const { roomId, displayName, actionType } = route.params;

  return (
    <View style={styles.container}>
      <Text>{actionType === "create" ? "Create Room" : "Join Room"}</Text>
      <Text>roomId: {roomId}</Text>
      <Text>displayName: {displayName}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 4,
  },
});

export default Room;
