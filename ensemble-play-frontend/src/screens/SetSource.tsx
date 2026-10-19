import { StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts } from "@constants/theme.ts";

type SetSourceScreenProps = NativeStackScreenProps<RootStackParamList, "SetSource">;

// TEMPORARY placeholder — real set-source screen (host-only, paste URL /
// from-device tabs) is built in Phase 6 of the UI redesign
// (ui-redesign-plan-27-08.md §10). Not real UI, just a routable stub.
function SetSource({ route }: SetSourceScreenProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set source</Text>
      <Text style={styles.subtitle}>Placeholder — built in Phase 6</Text>
      <Text style={styles.subtitle}>roomId: {route.params.roomId}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.text3,
  },
});

export default SetSource;
