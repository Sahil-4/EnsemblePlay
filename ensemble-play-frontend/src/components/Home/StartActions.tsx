import { StyleSheet, View } from "react-native";
import { colors } from "@constants/theme.ts";
import Button from "../Button/Button.tsx";
import Icon from "../Icon/Icon.tsx";
import PasswordField from "../PasswordField/PasswordField.tsx";
import IconButton from "../Room/IconButton.tsx";
import TextButton from "../Button/TextButton.tsx";

type StartActionsProps = {
  canCreate: boolean;
  creating: boolean;
  /** Null while the password field is closed. */
  password: string | null;
  onChangePassword: (password: string | null) => void;
  onCreate: () => void;
  onJoin: () => void;
};

/** Home's buttons: create, join, and an optional password for the new room. */
function StartActions({
  canCreate,
  creating,
  password,
  onChangePassword,
  onCreate,
  onJoin,
}: StartActionsProps) {
  return (
    <View style={styles.actions}>
      <Button
        fullWidth
        disabled={!canCreate}
        icon={<Icon name="plus" size={20} color={colors.text} />}
        onPress={onCreate}
        style={styles.button}
      >
        {creating ? "Creating…" : "Create a room"}
      </Button>
      <Button variant="soft" fullWidth disabled={creating} onPress={onJoin} style={styles.button}>
        Join with a code
      </Button>
      {password === null ? (
        <TextButton
          icon="lock"
          hint="Opens a password field for the room you create"
          onPress={() => onChangePassword("")}
        >
          Add a room password
        </TextButton>
      ) : (
        <View style={styles.passwordRow}>
          <View style={styles.passwordField}>
            <PasswordField
              autoFocus
              value={password}
              onChangeText={onChangePassword}
              placeholder="Room password"
              onSubmitEditing={onCreate}
            />
          </View>
          <IconButton
            icon="x"
            label="Remove password"
            hint="Creates the room without a password"
            onPress={() => onChangePassword(null)}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    gap: 10,
  },
  button: {
    height: 54,
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    // The bare icon's own padding already insets it.
    marginRight: -11,
  },
  passwordField: {
    flex: 1,
  },
});

export default StartActions;
