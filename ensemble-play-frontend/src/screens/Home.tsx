import { useState } from "react";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import Avatar from "@components/Avatar/Avatar.tsx";
import TextButton from "@components/Button/TextButton.tsx";
import ConfirmSheet from "@components/ConfirmSheet/ConfirmSheet.tsx";
import ConnStatus from "@components/ConnStatus/ConnStatus.tsx";
import RecentRooms from "@components/Home/RecentRooms.tsx";
import StartActions from "@components/Home/StartActions.tsx";
import LogoLockup from "@components/Logo/LogoLockup.tsx";
import MediaCard from "@components/SharedMedia/MediaCard.tsx";
import { useKeyboardPadding } from "@hooks/useKeyboardPadding.ts";
import { useRecentRooms } from "@hooks/useRecentRooms.ts";
import { useRoomCreate } from "@hooks/useRoomCreate.ts";
import { useRoomSocket } from "@hooks/useRoomSocket.ts";
import { useSavedProfile } from "@hooks/useSavedProfile.ts";
import { useSharedMediaStart } from "@hooks/useSharedMediaStart.ts";
import { useSocketConnected } from "@hooks/useSocketConnected.ts";
import { addRecentRoom } from "../lib/recentRoomsStorage.ts";

type HomeScreenProps = NativeStackScreenProps<RootStackParamList, "Home">;

function Home({ navigation }: HomeScreenProps) {
  const insets = useSafeAreaInsets();
  useRoomSocket(null);
  const connected = useSocketConnected();
  const profile = useSavedProfile();
  const { rooms, clear } = useRecentRooms();

  const [password, setPassword] = useState<string | null>(null);
  const [clearConfirmVisible, setClearConfirmVisible] = useState(false);
  const closeClearConfirm = () => setClearConfirmVisible(false);

  const { creating, create } = useRoomCreate({
    onCreated: (roomId) => {
      setPassword(null);
      addRecentRoom(roomId);
      navigation.navigate("SetSource", { roomId });
    },
    onFailed: (message) =>
      Toast.show({
        type: "default",
        text1: message,
        props: { icon: "alert", iconColor: colors.danger },
      }),
  });

  const name = profile?.name;
  const canCreate = !!name && connected && !creating;
  const handleCreate = () => {
    if (canCreate) create(name, password?.trim());
  };

  const shared = useSharedMediaStart({
    name,
    connected,
    creating,
    manual: password !== null,
    create: handleCreate,
    onArrive: closeClearConfirm,
  });

  const openProfile = () => navigation.navigate("Profile");
  const keyboardPadding = useKeyboardPadding(Math.max(20, insets.bottom + 8), 12);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[styles.content, { paddingTop: insets.top }, keyboardPadding]}
        importantForAccessibility={clearConfirmVisible ? "no-hide-descendants" : "auto"}
      >
        <View style={styles.topBar}>
          <LogoLockup size={26} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Your profile"
            accessibilityHint="Opens your name and colour"
            onPress={openProfile}
            style={styles.profileButton}
          >
            <Avatar name={name ?? "?"} size={36} paletteIdx={profile?.colorIdx ?? 0} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.heading} accessibilityRole="header">
            Start a watch party in seconds.
          </Text>
          <RecentRooms
            rooms={rooms}
            onOpen={(code) => navigation.navigate("JoinRoom", { code })}
            onClear={() => {
              Keyboard.dismiss();
              setClearConfirmVisible(true);
            }}
          />
        </ScrollView>

        {shared.media && (
          <MediaCard
            media={shared.media}
            note={shared.status}
            removeLabel="Cancel"
            removeHint="Doesn't start a room with this video"
            onRemove={shared.cancel}
          />
        )}
        {!connected && <ConnStatus />}
        {profile && !name && (
          <TextButton accent hint="Opens your profile" onPress={openProfile}>
            Add your name to create a room
          </TextButton>
        )}
        <StartActions
          canCreate={canCreate}
          creating={creating}
          password={password}
          onChangePassword={setPassword}
          onCreate={handleCreate}
          onJoin={() => navigation.navigate("JoinRoom")}
        />
      </Animated.View>

      {clearConfirmVisible && (
        <ConfirmSheet
          icon="alert"
          title="Clear recent rooms?"
          body="This only clears the list on this device. The rooms themselves are not affected."
          confirmLabel="Clear"
          danger={false}
          onCancel={closeClearConfirm}
          onBack={closeClearConfirm}
          onConfirm={() => {
            closeClearConfirm();
            clear();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    gap: 10,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  profileButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 38,
    gap: 32,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.5,
    color: colors.text,
  },
});

export default Home;
