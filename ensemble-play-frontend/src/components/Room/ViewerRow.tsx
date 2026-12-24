import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import Icon from "../Icon/Icon.tsx";
import Avatar from "../Avatar/Avatar.tsx";
import IconButton from "./IconButton.tsx";
import type { ViewerData } from "../../types/socket.types.ts";

type ViewerRowProps = {
  viewer: ViewerData;
  isHostRow: boolean;
  isYou: boolean;
  canRemove: boolean;
  onRemove: () => void;
};

function ViewerRow({ viewer, isHostRow, isYou, canRemove, onRemove }: ViewerRowProps) {
  const role = isHostRow ? (isYou ? "Host, you" : "Host") : isYou ? "You" : null;
  const status = viewer.isReady ? "Ready" : "Not ready";

  return (
    <View style={styles.row}>
      <View
        style={styles.person}
        accessible
        aria-label={[viewer.displayName, role, status].filter(Boolean).join(", ")}
      >
        <Avatar name={viewer.displayName} size={40} flat />
        <View style={styles.names}>
          <Text style={styles.name} numberOfLines={1}>
            {viewer.displayName}
          </Text>
          {role && <Text style={styles.role}>{role}</Text>}
        </View>
        {viewer.isReady && <Icon name="check" size={18} color={colors.online} />}
        <Text style={[styles.status, viewer.isReady && styles.statusReady]}>{status}</Text>
      </View>
      {canRemove ? (
        <IconButton
          icon="more"
          label={`Remove ${viewer.displayName}`}
          hint="Asks before removing this person from the room"
          color={colors.text2}
          onPress={onRemove}
        />
      ) : (
        <View style={styles.buttonSpace} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 64,
    paddingLeft: 20,
    paddingRight: 8,
  },
  person: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingRight: 8,
  },
  names: {
    flex: 1,
    marginLeft: 8,
  },
  name: {
    fontFamily: fonts.body,
    fontSize: 17,
    color: colors.text,
  },
  role: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text3,
  },
  status: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text3,
  },
  statusReady: {
    color: colors.online,
  },
  buttonSpace: {
    width: 44,
  },
});

export default ViewerRow;
