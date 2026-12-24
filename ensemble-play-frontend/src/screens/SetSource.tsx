import { ScrollView, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors } from "@constants/theme.ts";
import InviteCard from "@components/Room/InviteCard.tsx";
import ScreenHeader from "@components/ScreenHeader/ScreenHeader.tsx";
import SourceForm from "@components/SourceForm/SourceForm.tsx";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useRoomEndedExit } from "@hooks/useRoomEndedExit.ts";

type SetSourceScreenProps = NativeStackScreenProps<RootStackParamList, "SetSource">;

/** "Pick a video": the host's step between creating a room and entering it. */
function SetSource({ route, navigation }: SetSourceScreenProps) {
  const { roomId } = route.params;
  const insets = useSafeAreaInsets();
  const keyboardPadding = useKeyboardPadding(insets.bottom);
  useRoomEndedExit();

  return (
    <Animated.View style={[styles.container, { paddingTop: insets.top }, keyboardPadding]}>
      <ScreenHeader title="Pick a video" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <InviteCard roomId={roomId} />
        <SourceForm
          roomId={roomId}
          acceptShared
          onDone={() => navigation.replace("Room", { roomId, entered: true })}
        />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
  },
});

export default SetSource;
