import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import LogoLockup from "@components/Logo/LogoLockup.tsx";
import Avatar from "@components/Avatar/Avatar.tsx";
import Button from "@components/Button/Button.tsx";
import Field from "@components/Field/Field.tsx";
import Icon from "@components/Icon/Icon.tsx";
import ConnStatus from "@components/ConnStatus/ConnStatus.tsx";
import GradientFill from "@components/GradientFill/GradientFill.tsx";
import ConfirmSheet from "@components/ConfirmSheet/ConfirmSheet.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useSocketConnected } from "@hooks/useSocketConnected.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { getPersistedAvatarColorIdx, getPersistedDisplayName } from "../lib/profileStorage.ts";
import {
  addRecentRoom,
  clearRecentRooms,
  getRecentRooms,
  RecentRoomEntry,
} from "../lib/recentRoomsStorage.ts";

type HomeScreenProps = NativeStackScreenProps<RootStackParamList, "Home">;

function greetingPeriod(): string {
  const hour = new Date().getHours();
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function formatRelativeTime(timestamp: number): string {
  const diffMin = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

// Ported from screens-1.jsx's ScreenHome — greeting, create-room hero card,
// join card, recent rooms. Wires the hero card's "Create a room" button into
// the real create-room socket flow (ui-redesign-plan-27-08.md §2.3's password
// toggle included); the join card only routes to JoinRoom, whose own room-code
// entry/join flow is Phase 5's job.
//
// Dropped from the source (flagged, not silent):
// - The 3-avatar "Sam/Jules/Riya" stack on the hero card and both recent-room
//   entries' title/"with Sam, Jules + 2" text — fabricated social proof and
//   participant data with no backing model anywhere in this app.
// - The dotted-texture overlay on the hero card and the recent row's trailing
//   arrow icon — the arrow implies a tap interaction recent rows don't have
//   this phase (see below); the texture is a decorative micro-pattern with no
//   straightforward react-native-svg equivalent, same call as Splash's.
// - "Friday night" / "Hey Alex 👋" were sample mockup values. The greeting
//   name is the real persisted display name; the period label is computed
//   live from the device clock (Good morning/afternoon/evening/night) rather
//   than dropped, since that part of the label can be made genuinely real.
// - "See all" above recent rooms — there's no "all rooms" screen to route to.
function Home({ navigation }: HomeScreenProps) {
  useRoomSocket(null);
  const socket = useSocket();
  const connected = useSocketConnected();
  const setLocalDisplayName = useRoomStore((state) => state.setLocalDisplayName);
  const roomId = useRoomStore((state) => state.roomId);
  const roomError = useRoomStore((state) => state.error);
  const clearError = useRoomStore((state) => state.clearError);

  const [displayName, setDisplayName] = useState<string | null>(null);
  const [colorIdx, setColorIdx] = useState(0);
  const [recentRooms, setRecentRooms] = useState<RecentRoomEntry[]>([]);
  const [passwordOn, setPasswordOn] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [clearConfirmVisible, setClearConfirmVisible] = useState(false);

  const awaitingCreateRef = useRef(false);

  useEffect(() => {
    (async () => {
      const [name, idx, recent] = await Promise.all([
        getPersistedDisplayName(),
        getPersistedAvatarColorIdx(),
        getRecentRooms(),
      ]);
      setDisplayName(name);
      setColorIdx(idx ?? 0);
      setRecentRooms(recent);
    })();
  }, []);

  // `room-created` only lands in roomStore (via useRoomSocket), not as a
  // return value from `socket.emit` — this effect is what actually completes
  // the create-room flow once that store write happens.
  useEffect(() => {
    if (!awaitingCreateRef.current || !roomId) return;
    awaitingCreateRef.current = false;
    setCreating(false);
    (async () => {
      const updated = await addRecentRoom(roomId);
      setRecentRooms(updated);
    })();
    navigation.navigate("SetSource", { roomId });
  }, [roomId, navigation]);

  useEffect(() => {
    if (!awaitingCreateRef.current || !roomError) return;
    awaitingCreateRef.current = false;
    setCreating(false);
    Toast.show({
      type: "default",
      text1: roomError,
      props: { icon: "alert", iconColor: colors.danger },
    });
    clearError();
  }, [roomError, clearError]);

  const canCreate = !!displayName?.trim() && !!socket && !creating;

  const handleCreateRoom = () => {
    if (!canCreate || !socket || !displayName) return;
    setCreating(true);
    awaitingCreateRef.current = true;
    setLocalDisplayName(displayName);
    socket.emit(
      "create-room",
      passwordOn && password.trim() ? { displayName, password: password.trim() } : { displayName }
    );
  };

  const handleConfirmClear = async () => {
    setClearConfirmVisible(false);
    await clearRecentRooms();
    setRecentRooms([]);
  };

  const connState = !socket ? "offline" : connected ? "connected" : "connecting";

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <LogoLockup size={20} />
        <ConnStatus state={connState} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.greetingRow}>
          <Avatar name={displayName ?? "?"} size={44} paletteIdx={colorIdx} />
          <View>
            <Text style={styles.greetingPeriod}>{greetingPeriod()}</Text>
            <Text style={styles.greetingName}>
              {displayName ? `Hey ${displayName} \u{1F44B}` : "Hey there \u{1F44B}"}
            </Text>
          </View>
        </View>

        <View style={styles.heroCard}>
          <GradientFill colors={colors.gradient as [string, string]} borderRadius={22} />
          <Text style={styles.heroTitle}>Start a watch party in seconds.</Text>
          <Text style={styles.heroSubtitle}>Share a code, hit play, vibe out together.</Text>

          <Pressable
            accessibilityRole="switch"
            accessibilityLabel="Set a password"
            accessibilityHint="Toggles a password field for the room you're about to create"
            accessibilityState={{ checked: passwordOn }}
            onPress={() => setPasswordOn((value) => !value)}
            style={styles.toggleRow}
          >
            <Text style={styles.toggleLabel}>Set a password</Text>
            <View style={[styles.toggleTrack, passwordOn && styles.toggleTrackOn]}>
              <View style={[styles.toggleThumb, passwordOn && styles.toggleThumbOn]} />
            </View>
          </Pressable>

          {passwordOn && (
            <View style={styles.passwordFieldWrap}>
              <Field
                value={password}
                onChangeText={setPassword}
                placeholder="Choose a password"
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
          )}

          <Button
            variant="light"
            icon={<Icon name="plus" size={18} color={colors.surface} />}
            disabled={!canCreate}
            onPress={handleCreateRoom}
            style={styles.createButton}
          >
            {creating ? "Creating…" : "Create a room"}
          </Button>

          {!displayName?.trim() && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add your name"
              accessibilityHint="Opens Profile to set a display name before creating a room"
              onPress={() => navigation.navigate("Profile")}
            >
              <Text style={styles.heroHint}>Add your name in Profile to create a room.</Text>
            </Pressable>
          )}
        </View>

        <View style={styles.joinCard}>
          <View style={styles.joinIconSquare}>
            <Icon name="link" size={20} color={colors.brand} />
          </View>
          <View style={styles.joinTextWrap}>
            <Text style={styles.joinTitle}>Got a room code?</Text>
            <Text style={styles.joinSubtitle}>Jump straight in.</Text>
          </View>
          <Button variant="ghost" small onPress={() => navigation.navigate("JoinRoom")}>
            Join
          </Button>
        </View>

        <View style={styles.recentHeader}>
          <Text style={styles.recentTitle}>Recent rooms</Text>
          {recentRooms.length > 0 && (
            <Button variant="ghost" small onPress={() => setClearConfirmVisible(true)}>
              Clear all
            </Button>
          )}
        </View>

        {recentRooms.length === 0 ? (
          <Text style={styles.recentEmpty}>No rooms yet — create one to get started.</Text>
        ) : (
          recentRooms.map((entry, i) => (
            <View
              key={`${entry.roomCode}-${entry.timestamp}`}
              style={[styles.recentRow, i > 0 && styles.recentRowDivider]}
            >
              <View style={styles.recentCodeBox}>
                <Text style={styles.recentCodeText}>{entry.roomCode.slice(0, 3)}</Text>
                <Text style={styles.recentCodeText}>{entry.roomCode.slice(3)}</Text>
              </View>
              <View style={styles.recentInfo}>
                <Text style={styles.recentCode}>{entry.roomCode}</Text>
                <Text style={styles.recentWhen}>{formatRelativeTime(entry.timestamp)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {clearConfirmVisible && (
        <ConfirmSheet
          icon="alert"
          title="Clear recent rooms?"
          body="This only clears the list on this device. The rooms themselves are not affected."
          confirmLabel="Clear"
          danger={false}
          onCancel={() => setClearConfirmVisible(false)}
          onConfirm={handleConfirmClear}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 8,
    marginBottom: 18,
  },
  greetingPeriod: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    letterSpacing: 0.3,
  },
  greetingName: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.text,
    letterSpacing: -0.3,
  },
  heroCard: {
    position: "relative",
    overflow: "hidden",
    borderRadius: 22,
    padding: 22,
    marginBottom: 14,
  },
  heroTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: colors.text,
    letterSpacing: -0.6,
    lineHeight: 30,
    marginBottom: 6,
  },
  heroSubtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: withAlpha(colors.text, 0.85),
    marginBottom: 16,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  toggleLabel: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text,
  },
  toggleTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    flexDirection: "row",
    backgroundColor: withAlpha(colors.text, 0.25),
  },
  toggleTrackOn: {
    backgroundColor: colors.text,
    justifyContent: "flex-end",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.text,
  },
  toggleThumbOn: {
    backgroundColor: colors.primary,
  },
  passwordFieldWrap: {
    position: "relative",
    justifyContent: "center",
    marginBottom: 14,
  },
  eyeButton: {
    position: "absolute",
    right: 18,
    top: 19,
  },
  createButton: {
    marginTop: 2,
  },
  heroHint: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: withAlpha(colors.text, 0.85),
    textDecorationLine: "underline",
    marginTop: 10,
    textAlign: "center",
  },
  joinCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    padding: 18,
    marginBottom: 14,
  },
  joinIconSquare: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  joinTextWrap: {
    flex: 1,
  },
  joinTitle: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.text,
    letterSpacing: -0.2,
  },
  joinSubtitle: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
  },
  recentHeader: {
    marginTop: 10,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  recentTitle: {
    fontFamily: fonts.display,
    fontSize: 14,
    color: colors.text,
    letterSpacing: -0.2,
  },
  recentEmpty: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text3,
    paddingVertical: 8,
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  recentRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  recentCodeBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  recentCodeText: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text2,
    letterSpacing: 0.3,
  },
  recentInfo: {
    flex: 1,
  },
  recentCode: {
    fontFamily: fonts.display,
    fontSize: 14,
    color: colors.text,
    letterSpacing: -0.1,
  },
  recentWhen: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
  },
});

export default Home;
