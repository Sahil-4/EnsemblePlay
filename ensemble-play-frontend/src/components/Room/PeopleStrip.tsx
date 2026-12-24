import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Button from "../Button/Button.tsx";
import Icon from "../Icon/Icon.tsx";
import AvatarStack from "./AvatarStack.tsx";
import { readyDescription, readySummary } from "../../lib/readySummary.ts";
import type { ViewerData } from "../../types/socket.types.ts";

type PeopleStripProps = {
  viewers: ViewerData[];
  isReady: boolean;
  onOpenPeople: () => void;
  onToggleReady: () => void;
};

/** Who is here and who is ready, under the video. */
function PeopleStrip({ viewers, isReady, onOpenPeople, onToggleReady }: PeopleStripProps) {
  return (
    <View style={styles.strip}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={readyDescription(viewers)}
        accessibilityHint="Opens the list of people"
        onPress={onOpenPeople}
        style={styles.people}
      >
        <AvatarStack viewers={viewers} size={32} />
        <Text style={styles.summary} numberOfLines={2}>
          {readySummary(viewers)}
        </Text>
      </Pressable>
      <Button
        variant={isReady ? "soft" : "primary"}
        icon={isReady ? <Icon name="check" size={18} color={colors.online} /> : undefined}
        accessibilityLabel={isReady ? "You're ready" : "I'm ready"}
        accessibilityHint={isReady ? "Marks you as not ready" : "Tells everyone you're ready"}
        onPress={onToggleReady}
        style={styles.readyButton}
      >
        {isReady ? "Ready" : "I'm ready"}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  people: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 44,
  },
  summary: {
    flexShrink: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
  },
  readyButton: {
    height: 44,
    paddingHorizontal: 16,
  },
});

export default memo(PeopleStrip);
