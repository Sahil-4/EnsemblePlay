import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import Field from "../Field/Field.tsx";
import Button from "../Button/Button.tsx";
import { isPlayableUrl } from "../../lib/isPlayableUrl.ts";

type HostSourceMode = "url" | "file";

type HostUrlBarProps = {
  /** What is currently set as the room's source, already formatted for display. */
  nowPlaying: string | null;
  onSubmit: (url: string) => void;
  onPickFile: () => void;
};

function HostUrlBar({ nowPlaying, onSubmit, onPickFile }: HostUrlBarProps) {
  const [mode, setMode] = useState<HostSourceMode>("url");
  const [value, setValue] = useState("");
  const valid = isPlayableUrl(value);

  const handleSubmit = () => {
    if (!valid) return;
    onSubmit(value.trim());
    setValue("");
  };

  return (
    <View style={styles.hostUrlBar}>
      <View style={styles.hostModeRow}>
        {(["url", "file"] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityLabel={option === "url" ? "Enter URL" : "Pick local file"}
            accessibilityHint="Chooses how to set the room's video"
            accessibilityState={{ selected: mode === option }}
            onPress={() => setMode(option)}
            style={[styles.hostModeOption, mode === option && styles.hostModeOptionActive]}
          >
            <Text style={[styles.hostModeLabel, mode === option && styles.hostModeLabelActive]}>
              {option === "url" ? "Enter URL" : "Pick local file"}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === "url" ? (
        <View style={styles.hostUrlRow}>
          <View style={styles.hostUrlField}>
            <Field
              mono
              value={value}
              onChangeText={setValue}
              placeholder="Enter video URL…"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          <Button variant="primary" disabled={!valid} onPress={handleSubmit}>
            Set
          </Button>
        </View>
      ) : (
        <Button variant="soft" fullWidth onPress={onPickFile}>
          Choose a video file
        </Button>
      )}

      {nowPlaying && (
        <View style={styles.nowPlayingRow}>
          <Icon name="check" size={12} color={colors.online} />
          <Text style={styles.nowPlayingLabel}>Now playing:</Text>
          <Text style={styles.nowPlayingValue} numberOfLines={1}>
            {nowPlaying}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hostUrlBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  hostUrlRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  hostUrlField: {
    flex: 1,
  },
  hostModeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  hostModeOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hostModeOptionActive: {
    backgroundColor: colors.surface3,
    borderColor: colors.brand,
  },
  hostModeLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.text3,
  },
  hostModeLabelActive: {
    color: colors.text,
  },
  nowPlayingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  nowPlayingLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.text3,
  },
  nowPlayingValue: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.text2,
  },
});

export default HostUrlBar;
