import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useShallow } from "zustand/react/shallow";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";
import AppBar from "@components/AppBar/AppBar.tsx";
import VideoBlock from "@components/VideoBlock/VideoBlock.tsx";
import SegmentedControl from "@components/SegmentedControl/SegmentedControl.tsx";
import Field from "@components/Field/Field.tsx";
import Button from "@components/Button/Button.tsx";
import Icon from "@components/Icon/Icon.tsx";
import Avatar from "@components/Avatar/Avatar.tsx";
import { useSocket } from "@hooks/useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { isPlayableUrl } from "../lib/isPlayableUrl.ts";

type SetSourceScreenProps = NativeStackScreenProps<RootStackParamList, "SetSource">;

// Ported from screens-2.jsx's ScreenSetSource — host-only "pick a video"
// screen shown right after room creation. Paste-URL tab is fully functional;
// From-device tab is visible but disabled, per plan §11 (already settled).
//
// Dropped/simplified from the source (flagged, not silent):
// - The source's literal "Room X18C53 · 3 friends waiting" subtitle and the
//   4-person "Alex/Sam/Riya/J" avatar stack are fixed sample text for an
//   already-populated room. Built from real `roomStore` state instead —
//   immediately after creation this will almost always read "just you so
//   far" / "Just you for now", which is correct, not a regression.
// - "Looks playable · MP4 · 44m 08s" is fabricated — nothing here can
//   determine file format or duration. The positive state only claims
//   "Valid link" (syntactic URL check), per the brief's explicit instruction.
// - The URL field's inline leading icon isn't built — `Field` has no
//   leading-icon slot, and adding one for this single use isn't worth
//   extending the primitive for; reusing `Field` as-is per the brief.
function SetSource({ route, navigation }: SetSourceScreenProps) {
  const { roomId } = route.params;
  const socket = useSocket();

  const { viewers, host, displayName, isHost } = useRoomStore(
    useShallow((state) => ({
      viewers: state.viewers,
      host: state.host,
      displayName: state.displayName,
      isHost: state.isHost,
    }))
  );

  const [activeTab, setActiveTab] = useState("url");
  const [url, setUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Defensive hardening, not a fix for an observed bug here: Phase 8b found
  // (and root-caused) `roomStore.viewers`/`messages` ending up with duplicate
  // entries when more than one `useRoomSocket` instance is simultaneously
  // mounted (screens don't unmount just because you've navigated past them).
  // Not currently reachable from this screen in the live nav graph — while
  // on SetSource, only Home's listener is mounted, and a second listener
  // only exists once you're on Room, by which point you're past this screen
  // — but applying the same one-`useMemo` fix removes the risk permanently
  // rather than leaving it to resurface if the navigation structure changes.
  const uniqueViewers = useMemo(() => {
    const seen = new Set<string>();
    const result: typeof viewers = [];
    for (const viewer of viewers) {
      if (seen.has(viewer.socketId)) continue;
      seen.add(viewer.socketId);
      result.push(viewer);
    }
    return result;
  }, [viewers]);

  const othersCount = Math.max(0, uniqueViewers.length - 1);
  const subtitle = `Room ${roomId} · ${othersCount > 0 ? `${othersCount} waiting` : "just you so far"}`;

  const urlValid = isPlayableUrl(url);
  const clientError = url.trim().length > 0 && !urlValid ? "Enter a valid http(s) link" : undefined;
  const fieldError = submitError ?? clientError;

  const canSubmit = urlValid && !submitting;

  const handleUrlChange = (text: string) => {
    setUrl(text);
    if (submitError) setSubmitError(null);
  };

  // Same one-shot-listener pattern Phase 5's JoinRoom used for its join-room
  // fix: attach listeners for this specific submit, remove both on whichever
  // fires first. Backend validation/service failures go out on the generic
  // "error" event, not the ack (confirmed in playback.controller.ts —
  // `emitValidationError` returns before the ack is ever called), so the ack
  // alone isn't a reliable success/failure signal here.
  const handleStartPlayback = () => {
    if (!canSubmit || !socket) return;
    setSubmitting(true);
    setSubmitError(null);

    const cleanup = () => {
      socket.off("set-video-source", handleSuccess);
      socket.off("error", handleError);
    };

    const handleSuccess: Parameters<typeof socket.on<"set-video-source">>[1] = () => {
      cleanup();
      setSubmitting(false);
      navigation.navigate("Room", { roomId, displayName: displayName ?? "", actionType: "create" });
    };

    const handleError: Parameters<typeof socket.on<"error">>[1] = (response) => {
      cleanup();
      setSubmitting(false);
      setSubmitError(response.error ?? response.data?.message ?? "Failed to set video source");
    };

    socket.on("set-video-source", handleSuccess);
    socket.on("error", handleError);
    socket.emit("set-video-source", { roomId, remoteURL: url.trim() });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <AppBar title="Set source" subtitle={subtitle} back onBackPress={() => navigation.goBack()} />
      <VideoBlock state="empty" isHost={isHost} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SegmentedControl
          options={[
            { id: "url", label: "Paste URL" },
            { id: "file", label: "From device", disabled: true },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />

        {activeTab === "url" ? (
          <>
            <View style={styles.fieldWrap}>
              <Field
                label="Video URL"
                mono
                value={url}
                onChangeText={handleUrlChange}
                placeholder="https://files.example/movie.mp4"
                maxLength={2048}
                error={fieldError}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {urlValid && !submitError && (
              <View style={styles.validRow}>
                <Icon name="check" size={14} color={colors.online} />
                <Text style={styles.validText}>Valid link</Text>
              </View>
            )}
          </>
        ) : (
          <View style={styles.comingSoon}>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>
        )}

        <View style={styles.viewersSection}>
          <Text style={styles.sectionLabel}>Already in the room</Text>
          <View style={styles.viewersRow}>
            <View style={styles.avatarStack}>
              {uniqueViewers.map((viewer, i) => (
                <View key={viewer.socketId} style={i > 0 && styles.avatarOverlap}>
                  <Avatar
                    name={viewer.displayName}
                    size={36}
                    host={viewer.socketId === host?.socketId}
                  />
                </View>
              ))}
            </View>
            <Text style={styles.viewersCaption}>
              {othersCount > 0 ? `You + ${othersCount} others` : "Just you for now"}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button variant="ghost" small onPress={() => navigation.goBack()}>
          Cancel
        </Button>
        <View style={styles.footerPrimary}>
          <Button
            variant="primary"
            small
            fullWidth
            icon={<Icon name="play" size={16} color={colors.text} />}
            disabled={!canSubmit}
            onPress={handleStartPlayback}
          >
            {submitting ? "Starting…" : "Start playback"}
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  fieldWrap: {
    marginTop: 18,
  },
  validRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },
  validText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.online,
  },
  comingSoon: {
    marginTop: 18,
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  comingSoonText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text3,
  },
  viewersSection: {
    marginTop: 22,
  },
  sectionLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: 10,
  },
  viewersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarStack: {
    flexDirection: "row",
  },
  avatarOverlap: {
    marginLeft: -8,
  },
  viewersCaption: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text2,
  },
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 14,
  },
  footerPrimary: {
    flex: 1,
  },
});

export default SetSource;
