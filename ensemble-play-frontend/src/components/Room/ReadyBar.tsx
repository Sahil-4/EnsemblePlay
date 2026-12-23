import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import Button from "../Button/Button.tsx";

type ReadyBarProps = {
  isReady: boolean;
  readyCount: number;
  total: number;
  onToggle: () => void;
};

function ReadyBar({ isReady, readyCount, total, onToggle }: ReadyBarProps) {
  return (
    <View style={styles.readyBar}>
      <View style={styles.readyBarInfo}>
        <Text style={styles.readyBarTitle}>
          {isReady ? "You're ready" : "Let everyone know you're set"}
        </Text>
        <Text style={styles.readyBarSubtitle}>
          {readyCount} of {total} ready to watch
        </Text>
      </View>
      <Button
        variant={isReady ? "ghost" : "primary"}
        small
        icon={isReady ? <Icon name="check" size={16} color={colors.online} /> : undefined}
        onPress={onToggle}
      >
        {isReady ? "Ready" : "I'm ready"}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  readyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  readyBarInfo: {
    flex: 1,
  },
  readyBarTitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text,
  },
  readyBarSubtitle: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.text3,
    marginTop: 2,
  },
});

export default ReadyBar;
