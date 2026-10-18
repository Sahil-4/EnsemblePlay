import { StyleSheet, View } from "react-native";
import Logomark from "./Logomark.tsx";
import Wordmark from "./Wordmark.tsx";

type LogoLockupProps = {
  size?: number;
};

function LogoLockup({ size = 26 }: LogoLockupProps) {
  return (
    <View style={styles.row}>
      <Logomark size={size + 4} />
      <Wordmark size={size * 0.78} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
});

export default LogoLockup;
export type { LogoLockupProps };
