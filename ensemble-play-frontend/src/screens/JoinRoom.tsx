import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Clipboard from "@react-native-clipboard/clipboard";
import Toast from "react-native-toast-message";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import Icon from "@components/Icon/Icon.tsx";
import Button from "@components/Button/Button.tsx";
import Field from "@components/Field/Field.tsx";
import Chip from "@components/Chip/Chip.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";
import { addRecentRoom, getRecentRooms, RecentRoomEntry } from "../lib/recentRoomsStorage.ts";

type JoinRoomScreenProps = NativeStackScreenProps<RootStackParamList, "JoinRoom">;

const CODE_LENGTH = 8;

// Accepts either a bare 8-character code or a full `ensembleplay://room/<code>`
// deep link (the only reason the source calls this "paste a link", not just
// "paste a code") and returns a clean, length-correct code, or null.
function extractRoomCode(raw: string): string | null {
  const trimmed = raw.trim();
  const deepLinkMatch = trimmed.match(/ensembleplay:\/\/room\/([A-Za-z0-9]+)/i);
  const candidate = (deepLinkMatch ? deepLinkMatch[1] : trimmed).toUpperCase();
  const cleaned = candidate.replace(/[^A-Z0-9]/g, "");
  return cleaned.length === CODE_LENGTH ? cleaned : null;
}

type CodeInputProps = {
  value: string;
  onChangeText: (text: string) => void;
};

// Screen-local "OTP style" segmented input — a real `TextInput` rendered
// invisibly (opacity 0) over a row of boxes that just display `value`. Nothing
// else in the app needs a 1-character-box input yet, so this stays local
// rather than becoming a new shared primitive (brief's own call to make).
//
// The active box's cursor is a static bar, not a blinking one: an
// `Animated.loop` here never settles, which means `uiautomator`'s idle-wait
// (used for every on-device bounds lookup in this project) never completes
// while this screen is open — a real cost to this app's own verification
// tooling, not just a nice-to-have dropped for convenience.
function CodeInput({ value, onChangeText }: CodeInputProps) {
  const inputRef = useRef<TextInput>(null);

  return (
    <Pressable
      style={styles.codeInputWrap}
      onPress={() => inputRef.current?.focus()}
      accessibilityRole="none"
    >
      <View style={styles.codeRow} pointerEvents="none">
        {Array.from({ length: CODE_LENGTH }).map((_, i) => {
          const isCursor = i === value.length;
          return (
            <View key={i} style={[styles.codeBox, isCursor && styles.codeBoxActive]}>
              {isCursor ? (
                <View style={styles.cursor} />
              ) : (
                <Text style={styles.codeChar}>{value[i] ?? ""}</Text>
              )}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) =>
          onChangeText(
            text
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, "")
              .slice(0, CODE_LENGTH)
          )
        }
        maxLength={CODE_LENGTH}
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        caretHidden
        style={[StyleSheet.absoluteFill, styles.hiddenInput]}
        accessibilityLabel="Room code"
        accessibilityHint="Type the 8-character room code from your friend"
      />
    </Pressable>
  );
}

// Ported from screens-2.jsx's ScreenJoinPopup — segmented code input, paste,
// recent-code chips, over a dimmed Home. Wires the real join-room socket flow
// (same `setLocalDisplayName`-then-emit pattern Phase 4's Home used for
// create-room); `JoinRoom`'s `transparentModal` presentation (Phase 2) is what
// lets Home show dimmed behind this screen — nothing to change there.
//
// Corrected from the source (not this phase's call to revisit, per the
// brief): 8 code boxes and an 8-character subtitle, not 6 — this backend's
// room codes are 8 characters (already corrected once for Home's recent-rooms
// display in Phase 4).
//
// Dropped/simplified from the source (flagged, not silent):
// - The blurred-Home backdrop (CSS `filter: blur()`) — no RN blur without a
//   new dependency, which the brief explicitly ruled out. Used a flat dim
//   scrim instead, reusing `colors.background` via `withAlpha` rather than
//   inventing a new near-black hex (same call Splash made for its backdrop).
// - The source's two sample recent-code chips ("X18C53"/"KL92ZA") — real
//   persisted codes from `recentRoomsStorage.ts` (Phase 4) only; the whole
//   "Recent:" row is hidden rather than shown empty when there's nothing yet.
// - The header icon square's `EP.gradSoft` background has no theme.ts token —
//   reused the same tinted-primary formula Chip's `brand` tone already uses
//   (`withAlpha(colors.primary, 0.15)`) instead of inventing a new value.
function JoinRoom({ navigation }: JoinRoomScreenProps) {
  useRoomSocket(null);
  const socket = useSocket();
  const setLocalDisplayName = useRoomStore((state) => state.setLocalDisplayName);

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [recentRooms, setRecentRooms] = useState<RecentRoomEntry[]>([]);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    (async () => {
      const [name, recent] = await Promise.all([getPersistedDisplayName(), getRecentRooms()]);
      setDisplayName(name);
      setRecentRooms(recent);
    })();
  }, []);

  const canJoin = code.length === CODE_LENGTH && !!displayName?.trim() && !!socket && !joining;

  const handleDismiss = () => navigation.goBack();

  const handlePaste = async () => {
    const clipboardText = await Clipboard.getString();
    const extracted = extractRoomCode(clipboardText);
    if (!extracted) {
      Toast.show({
        type: "default",
        text1: "Clipboard doesn't contain a room code or link",
        props: { icon: "alert", iconColor: colors.danger },
      });
      return;
    }
    setCode(extracted);
  };

  // Listens directly for this one join attempt's own response rather than
  // reacting to `roomStore.roomId` changing (what useRoomSocket writes it to).
  // A store-diff effect misses the case where the code you're joining is the
  // room already reflected in the store — e.g. re-joining the room you just
  // created, or tapping a Recent chip for the room you're still in — because
  // the "new" roomId is identical to the old one, so nothing looks like a
  // change and the effect never fires. Found exactly this on-device: joining
  // a just-created room hung on "Joining…" forever with no error either.
  const handleJoin = () => {
    if (!canJoin || !socket || !displayName) return;
    setJoining(true);
    setLocalDisplayName(displayName);

    const cleanup = () => {
      socket.off("room-join-success", handleSuccess);
      socket.off("room-join-failed", handleFailed);
    };

    const handleSuccess: Parameters<typeof socket.on<"room-join-success">>[1] = (response) => {
      cleanup();
      setJoining(false);
      if (!response.data) return;
      const joinedRoomId = response.data.room._id;
      addRecentRoom(joinedRoomId);
      navigation.navigate("SyncStatus", { roomId: joinedRoomId });
    };

    const handleFailed: Parameters<typeof socket.on<"room-join-failed">>[1] = (response) => {
      cleanup();
      setJoining(false);
      Toast.show({
        type: "default",
        text1: response.error ?? response.data?.message ?? "Failed to join room",
        props: { icon: "alert", iconColor: colors.danger },
      });
    };

    socket.on("room-join-success", handleSuccess);
    socket.on("room-join-failed", handleFailed);
    socket.emit(
      "join-room",
      password.trim()
        ? { roomId: code, displayName, password: password.trim() }
        : { roomId: code, displayName }
    );
  };

  return (
    <View style={styles.root}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={handleDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        accessibilityHint="Closes this sheet and returns to Home"
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardAvoider}
        pointerEvents="box-none"
      >
        <SafeAreaView edges={["bottom"]} style={styles.sheetSafeArea} pointerEvents="box-none">
          {/* Swallows taps so content inside the sheet doesn't bubble up to the
              backdrop Pressable above and dismiss the sheet. */}
          <Pressable onPress={() => {}} style={styles.sheet} accessibilityRole="none">
            <View style={styles.grabber} />

            <View style={styles.headerRow}>
              <View style={styles.headerIconSquare}>
                <Icon name="link" size={20} color={colors.brand} />
              </View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.headerTitle}>Join a room</Text>
                <Text style={styles.headerSubtitle}>
                  Enter the 8-character code from your friend.
                </Text>
              </View>
            </View>

            <CodeInput value={code} onChangeText={setCode} />

            <Pressable
              onPress={handlePaste}
              accessibilityRole="button"
              accessibilityLabel="Paste a link or code"
              accessibilityHint="Fills the code from your clipboard"
            >
              <Text style={styles.pasteLabel}>OR PASTE A LINK</Text>
            </Pressable>

            <View style={styles.passwordFieldWrap}>
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Leave blank if the room has none"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                accessibilityHint="Toggles password visibility"
                style={styles.eyeButton}
                onPress={() => setShowPassword((value) => !value)}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} size={18} color={colors.text3} />
              </Pressable>
            </View>

            <Button
              variant="primary"
              fullWidth
              iconRight={<Icon name="arrow" size={18} color={colors.text} />}
              disabled={!canJoin}
              onPress={handleJoin}
              style={styles.joinButton}
            >
              {joining ? "Joining…" : "Take me there"}
            </Button>

            {!displayName?.trim() && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add your name"
                accessibilityHint="Opens Profile to set a display name before joining a room"
                onPress={() => navigation.navigate("Profile")}
              >
                <Text style={styles.hint}>Add your name in Profile to join a room.</Text>
              </Pressable>
            )}

            {recentRooms.length > 0 && (
              <View style={styles.recentRow}>
                <Text style={styles.recentLabel}>Recent:</Text>
                {recentRooms.map((entry) => (
                  <Chip key={entry.roomCode} onPress={() => setCode(entry.roomCode)}>
                    {entry.roomCode}
                  </Chip>
                ))}
              </View>
            )}
          </Pressable>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: withAlpha(colors.background, 0.65),
  },
  keyboardAvoider: {
    justifyContent: "flex-end",
  },
  sheetSafeArea: {
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 24,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: "center",
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  headerIconSquare: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: withAlpha(colors.primary, 0.15),
    borderWidth: 1,
    borderColor: withAlpha(colors.primary, 0.4),
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.text,
    letterSpacing: -0.4,
  },
  headerSubtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text3,
    marginTop: 2,
  },
  codeInputWrap: {
    position: "relative",
  },
  codeRow: {
    flexDirection: "row",
    gap: 8,
  },
  codeBox: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  codeBoxActive: {
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  codeChar: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.text,
  },
  cursor: {
    width: 2,
    height: 22,
    borderRadius: 1,
    backgroundColor: colors.primary,
  },
  hiddenInput: {
    opacity: 0,
  },
  pasteLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text4,
    textAlign: "center",
    letterSpacing: 0.6,
    marginTop: 10,
    marginBottom: 18,
  },
  passwordFieldWrap: {
    position: "relative",
    justifyContent: "center",
    marginBottom: 18,
  },
  eyeButton: {
    position: "absolute",
    right: 18,
    bottom: 19,
  },
  joinButton: {
    marginBottom: 4,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    textDecorationLine: "underline",
    marginTop: 10,
    textAlign: "center",
  },
  recentRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
    justifyContent: "center",
  },
  recentLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
  },
});

export default JoinRoom;
