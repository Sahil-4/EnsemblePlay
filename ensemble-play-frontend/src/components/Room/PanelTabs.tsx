import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";

type PanelTab = "viewers" | "chat";

type PanelTabsProps = {
  active: PanelTab;
  viewersCount: number;
  unreadCount: number;
  onChange: (tab: PanelTab) => void;
};

function PanelTabs({ active, viewersCount, unreadCount, onChange }: PanelTabsProps) {
  const viewersActive = active === "viewers";
  const chatActive = active === "chat";

  return (
    <View style={styles.panelTabs}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Viewers"
        accessibilityHint="Shows everyone in this room"
        accessibilityState={{ selected: viewersActive }}
        onPress={() => onChange("viewers")}
        style={styles.panelTab}
      >
        <Icon name="users" size={18} color={viewersActive ? colors.text : colors.text3} />
        <Text style={[styles.panelTabLabel, viewersActive && styles.panelTabLabelActive]}>
          Viewers
        </Text>
        {viewersCount > 0 && (
          <View style={[styles.panelTabBadge, viewersActive && styles.panelTabBadgeActive]}>
            <Text style={styles.panelTabBadgeText}>{viewersCount}</Text>
          </View>
        )}
        {viewersActive && <View style={styles.panelTabUnderline} />}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chat"
        accessibilityHint="Shows the room chat"
        accessibilityState={{ selected: chatActive }}
        onPress={() => onChange("chat")}
        style={styles.panelTab}
      >
        <Icon name="chat" size={18} color={chatActive ? colors.text : colors.text3} />
        <Text style={[styles.panelTabLabel, chatActive && styles.panelTabLabelActive]}>Chat</Text>
        {unreadCount > 0 && (
          <View style={[styles.panelTabBadge, chatActive && styles.panelTabBadgeActive]}>
            <Text style={styles.panelTabBadgeText}>{unreadCount}</Text>
          </View>
        )}
        {chatActive && <View style={styles.panelTabUnderline} />}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panelTabs: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  panelTab: {
    flex: 1,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  panelTabLabel: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  panelTabLabelActive: {
    color: colors.text,
  },
  panelTabBadge: {
    minWidth: 20,
    paddingHorizontal: 6,
    height: 18,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  panelTabBadgeActive: {
    backgroundColor: colors.surface3,
  },
  panelTabBadgeText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.text,
  },
  panelTabUnderline: {
    position: "absolute",
    left: "50%",
    bottom: 0,
    marginLeft: -17,
    width: 34,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: colors.secondary,
  },
});

export default PanelTabs;
export type { PanelTab };
