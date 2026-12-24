import { useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Clipboard from "@react-native-clipboard/clipboard";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import Button from "@components/Button/Button.tsx";
import TextButton from "@components/Button/TextButton.tsx";
import CodeInput from "@components/CodeInput/CodeInput.tsx";
import ConnStatus from "@components/ConnStatus/ConnStatus.tsx";
import Icon from "@components/Icon/Icon.tsx";
import PasswordField from "@components/PasswordField/PasswordField.tsx";
import ScreenHeader from "@components/ScreenHeader/ScreenHeader.tsx";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useRoomJoin } from "@hooks/useRoomJoin.ts";
import { useSavedProfile } from "@hooks/useSavedProfile.ts";
import { useSharedMediaExit } from "@hooks/useSharedMediaExit.ts";
import { useSocketConnected } from "@hooks/useSocketConnected.ts";
import { extractRoomCode, ROOM_CODE_LENGTH } from "../lib/extractRoomCode.ts";
import { addRecentRoom } from "../lib/recentRoomsStorage.ts";

type JoinRoomScreenProps = NativeStackScreenProps<RootStackParamList, "JoinRoom">;

function JoinRoom({ navigation, route }: JoinRoomScreenProps) {
  const insets = useSafeAreaInsets();
  const connected = useSocketConnected();
  const profile = useSavedProfile();
  const name = profile?.name;

  const [code, setCode] = useState(route.params?.code ?? "");
  const [password, setPassword] = useState("");
  const [pasteFailed, setPasteFailed] = useState(false);

  const { joining, failure, needsPassword, join, reset } = useRoomJoin((roomId) => {
    addRecentRoom(roomId);
    dropOlderMedia();
    navigation.replace("Room", { roomId, entered: true });
  }, route.params?.failure);
  const dropOlderMedia = useSharedMediaExit("JoinRoom", joining);

  const handleCodeChange = (nextCode: string) => {
    setPasteFailed(false);
    // While joining, the answer on its way belongs to the code that was sent.
    if (nextCode === code || joining) return;
    setCode(nextCode);
    setPassword("");
    reset();
  };

  const handlePaste = async () => {
    const pasted = extractRoomCode(await Clipboard.getString());
    if (pasted) handleCodeChange(pasted);
    else setPasteFailed(true);
  };

  const canJoin =
    code.length === ROOM_CODE_LENGTH &&
    !!name &&
    connected &&
    !joining &&
    (!needsPassword || password.trim().length > 0);

  const handleJoin = () => {
    if (!canJoin) return;
    setPasteFailed(false);
    join({ roomId: code, displayName: name, password: password.trim() });
  };

  const message = pasteFailed ? "No room code found in what you copied" : failure?.message;

  return (
    <Animated.View
      style={[styles.container, { paddingTop: insets.top }, useKeyboardPadding(insets.bottom)]}
    >
      <ScreenHeader title="Join a room" icon="x" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <CodeInput
          autoFocus={!needsPassword}
          value={code}
          onChangeText={handleCodeChange}
          onSubmitEditing={handleJoin}
        />
        {!!message && (
          <Text style={styles.message} accessibilityLiveRegion="polite">
            {message}
          </Text>
        )}
        {needsPassword && (
          <PasswordField
            autoFocus
            value={password}
            onChangeText={setPassword}
            placeholder="Room password"
            onSubmitEditing={handleJoin}
          />
        )}
        {!connected && <ConnStatus />}
        {profile && !name && (
          <TextButton
            accent
            hint="Opens your profile and comes back here"
            onPress={() => navigation.navigate("Profile")}
          >
            Add your name to join
          </TextButton>
        )}
        <Button fullWidth disabled={!canJoin} onPress={handleJoin} style={styles.join}>
          {joining ? "Joining…" : "Join"}
        </Button>
        <Button
          variant="soft"
          fullWidth
          disabled={joining}
          icon={<Icon name="copy" size={20} color={colors.text} />}
          onPress={handlePaste}
        >
          Paste invite link
        </Button>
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
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
  },
  message: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.error,
  },
  join: {
    height: 54,
  },
});

export default JoinRoom;
