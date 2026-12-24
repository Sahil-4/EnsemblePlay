import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Sheet from "../Sheet/Sheet.tsx";
import SourceForm from "../SourceForm/SourceForm.tsx";

type ChangeVideoSheetProps = {
  roomId: string;
  onClose: () => void;
};

function ChangeVideoSheet({ roomId, onClose }: ChangeVideoSheetProps) {
  return (
    <Sheet title="Change video" onClose={onClose}>
      <View style={styles.form}>
        <SourceForm roomId={roomId} onDone={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  form: {
    paddingTop: 8,
    paddingHorizontal: 20,
  },
});

export default memo(ChangeVideoSheet);
