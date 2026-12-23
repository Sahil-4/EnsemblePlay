import { useId } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
import { useShallow } from "zustand/react/shallow";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import AppBar from "@components/AppBar/AppBar.tsx";
import Avatar from "@components/Avatar/Avatar.tsx";
import Button from "@components/Button/Button.tsx";
import Icon from "@components/Icon/Icon.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomEndedExit } from "@hooks/useRoomEndedExit.ts";
import { useRoomStore } from "@store/roomStore.ts";

type SyncStatusScreenProps = NativeStackScreenProps<RootStackParamList, "SyncStatus">;

const RING_SIZE = 160;
const RING_RADIUS = 68;
const RING_CENTER = RING_SIZE / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// Ported from screens-2.jsx's ScreenSyncStatus — reached only from JoinRoom
// (joiners); hosts never see this screen (Home → SetSource → Room directly).
//
// Dropped/simplified from the mockup (flagged, not silent, per plan §8's
// "Sync status" row):
// - The ring's "72%"/"3 / 4 READY" and the per-user ping values ("12ms"
//   etc.)/buffer-progress bars are entirely fabricated — this app has no real
//   per-viewer network/buffer telemetry. The ring is a real
//   readyCount/totalViewers fraction, and each row shows only a real
//   ready/not-ready badge driven by `viewer.isReady`.
// - The subtitle invents a video title ("X18C53 · The Grand Budapest Hotel")
//   this app can't derive from a URL — reused the same real
//   `Room ${roomId}` pattern SetSource already established.
// - The waiting message assumed buffering state; built from real `isReady`
//   names/counts instead.
// - The mockup has no manual "ready" control (it assumes auto-detected
//   buffering). Added a "Mark me ready" / "You're ready — tap to undo"
//   toggle — an intentional, flagged deviation, since manual
//   `viewer-ready`/`viewer-unready` is the only real readiness signal this
//   app has.
function SyncStatus({ route, navigation }: SyncStatusScreenProps) {
  const { roomId } = route.params;
  const socket = useSocket();
  useRoomEndedExit();
  const gradientId = useId();
  const glowId = useId();

  const { viewers, host, displayName, error } = useRoomStore(
    useShallow((state) => ({
      viewers: state.viewers,
      host: state.host,
      displayName: state.displayName,
      error: state.error,
    }))
  );
  const clearError = useRoomStore((state) => state.clearError);

  const totalViewers = viewers.length;
  const readyCount = viewers.filter((viewer) => viewer.isReady).length;
  const fraction = readyCount / Math.max(totalViewers, 1);
  const percent = Math.round(fraction * 100);
  const ringOffset = RING_CIRCUMFERENCE * (1 - fraction);

  const notReady = viewers.filter((viewer) => !viewer.isReady);
  let statusMessage: string;
  if (notReady.length === 0) {
    statusMessage = "Everyone's ready!";
  } else if (notReady.length === 1) {
    statusMessage = `Waiting on ${notReady[0].displayName} to get ready`;
  } else {
    statusMessage = `Waiting on ${notReady.length} more to get ready`;
  }

  const localViewer = viewers.find((viewer) => viewer.socketId === socket?.id);
  const isLocalReady = localViewer?.isReady ?? false;

  const handleToggleReady = () => {
    if (!socket) return;
    clearError();
    socket.emit(isLocalReady ? "viewer-unready" : "viewer-ready", { roomId });
  };

  const handleSkip = () => {
    navigation.navigate("Room", { roomId, displayName: displayName ?? "", actionType: "join" });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <Svg style={styles.glow} width={380} height={380} viewBox="0 0 380 380" pointerEvents="none">
        <Defs>
          <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.28} />
            <Stop offset="0.7" stopColor={colors.primary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="380" height="380" fill={`url(#${glowId})`} />
      </Svg>

      <AppBar
        title="Getting in sync"
        subtitle={`Room ${roomId}`}
        back
        transparent
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.ringRow}>
          <View style={styles.ringWrap}>
            <Svg width={RING_SIZE} height={RING_SIZE} viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}>
              <Defs>
                <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0" stopColor={colors.gradient[0]} />
                  <Stop offset="1" stopColor={colors.gradient[1]} />
                </LinearGradient>
              </Defs>
              <Circle
                cx={RING_CENTER}
                cy={RING_CENTER}
                r={RING_RADIUS}
                fill="none"
                stroke={colors.surface2}
                strokeWidth={6}
              />
              <Circle
                cx={RING_CENTER}
                cy={RING_CENTER}
                r={RING_RADIUS}
                fill="none"
                stroke={`url(#${gradientId})`}
                strokeWidth={6}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={ringOffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={styles.ringPercent}>
                {percent}
                <Text style={styles.ringPercentSign}>%</Text>
              </Text>
              <Text style={styles.ringCaption}>
                {readyCount} / {totalViewers} READY
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.statusMessage}>{statusMessage}</Text>

        <View style={styles.viewerList}>
          {viewers.map((viewer, i) => (
            <View
              key={viewer.socketId}
              style={[styles.viewerRow, i > 0 && styles.viewerRowDivider]}
            >
              <Avatar
                name={viewer.displayName}
                size={36}
                host={viewer.socketId === host?.socketId}
              />
              <Text style={styles.viewerName} numberOfLines={1}>
                {viewer.displayName}
              </Text>
              <Text
                style={[
                  styles.readyBadge,
                  viewer.isReady ? styles.readyBadgeOn : styles.readyBadgeOff,
                ]}
              >
                {viewer.isReady ? "ready" : "not ready"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.readyButtonWrap}>
          {isLocalReady ? (
            <Button
              variant="ghost"
              fullWidth
              small
              icon={<Icon name="check" size={16} color={colors.online} />}
              onPress={handleToggleReady}
            >
              You're ready — tap to undo
            </Button>
          ) : (
            <Button
              variant="primary"
              fullWidth
              small
              icon={<Icon name="check" size={16} color={colors.text} />}
              onPress={handleToggleReady}
            >
              Mark me ready
            </Button>
          )}
          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button variant="ghost" fullWidth small onPress={handleSkip}>
          Skip — start anyway
        </Button>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  glow: {
    position: "absolute",
    left: "50%",
    top: 20,
    marginLeft: -190,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingTop: 12,
  },
  ringRow: {
    alignItems: "center",
    marginBottom: 22,
  },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
  },
  ringCenter: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  ringPercent: {
    fontFamily: fonts.display,
    fontSize: 44,
    color: colors.text,
    letterSpacing: -0.9,
  },
  ringPercentSign: {
    fontSize: 22,
    color: colors.text3,
  },
  ringCaption: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text3,
    letterSpacing: 1.4,
    marginTop: 6,
  },
  statusMessage: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
    textAlign: "center",
    marginBottom: 18,
  },
  viewerList: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    overflow: "hidden",
  },
  viewerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  viewerRowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  viewerName: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text,
  },
  readyBadge: {
    fontFamily: fonts.body,
    fontSize: 11,
  },
  readyBadgeOn: {
    color: colors.online,
  },
  readyBadgeOff: {
    color: colors.text3,
  },
  readyButtonWrap: {
    marginTop: 18,
    gap: 8,
  },
  errorText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.error,
    textAlign: "center",
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 14,
  },
});

export default SyncStatus;
