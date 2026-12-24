import { useState } from "react";
import { colors } from "@constants/theme.ts";
import Field from "../Field/Field.tsx";
import IconButton from "../Room/IconButton.tsx";

// The server rejects longer ones (MAX_PASSWORD_LEN).
const MAX_PASSWORD_LENGTH = 128;

type PasswordFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  onSubmitEditing?: () => void;
};

/** A room password, hidden until the eye is tapped. */
function PasswordField({ value, onChangeText, ...rest }: PasswordFieldProps) {
  const [shown, setShown] = useState(false);

  return (
    <Field
      {...rest}
      value={value}
      onChangeText={(text) => onChangeText(text.slice(0, MAX_PASSWORD_LENGTH))}
      secureTextEntry={!shown}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="go"
      // Keeps the keyboard: a wrong password is corrected right away.
      submitBehavior="submit"
      accessibilityLabel="Room password"
      accessibilityHint="People need it to join this room"
      right={
        <IconButton
          icon={shown ? "eyeOff" : "eye"}
          label={shown ? "Hide password" : "Show password"}
          hint="Changes whether the password is readable"
          color={colors.text2}
          onPress={() => setShown(!shown)}
        />
      }
    />
  );
}

export default PasswordField;
