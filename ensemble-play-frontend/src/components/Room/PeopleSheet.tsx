import { memo } from "react";
import { StyleSheet, View } from "react-native";
import { colors } from "@constants/theme.ts";
import Button from "../Button/Button.tsx";
import Icon from "../Icon/Icon.tsx";
import Sheet from "../Sheet/Sheet.tsx";
import ViewerRow from "./ViewerRow.tsx";
import { shareInvite } from "../../lib/shareInvite.ts";
import type { ViewerData } from "../../types/socket.types.ts";

type PeopleSheetProps = {
  roomId: string;
  viewers: ViewerData[];
  hostSocketId?: string;
  localSocketId?: string;
  isHost: boolean;
  onRemove: (viewer: ViewerData) => void;
  onClose: () => void;
};

function PeopleSheet({
  roomId,
  viewers,
  hostSocketId,
  localSocketId,
  isHost,
  onRemove,
  onClose,
}: PeopleSheetProps) {
  return (
    <Sheet title="People" onClose={onClose}>
      {viewers.map((viewer) => (
        <ViewerRow
          key={viewer.socketId}
          viewer={viewer}
          isHostRow={viewer.socketId === hostSocketId}
          isYou={viewer.socketId === localSocketId}
          canRemove={isHost && viewer.socketId !== localSocketId}
          onRemove={() => onRemove(viewer)}
        />
      ))}
      <View style={styles.footer}>
        <Button
          variant="soft"
          fullWidth
          icon={<Icon name="share" size={20} color={colors.text} />}
          accessibilityHint="Opens your phone's share menu"
          onPress={() => shareInvite(roomId)}
          style={styles.invite}
        >
          Invite friends
        </Button>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  footer: {
    marginTop: "auto",
    paddingTop: 12,
    paddingHorizontal: 20,
  },
  invite: {
    height: 54,
  },
});

export default memo(PeopleSheet);
