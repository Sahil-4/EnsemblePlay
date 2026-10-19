import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";

// TEMPORARY placeholder — real join sheet (bottom sheet over Home, segmented
// code input) is built in Phase 5 of the UI redesign (ui-redesign-plan-27-08.md
// §10). Presented here as a transparentModal so the real sheet's "over Home"
// look can land without another navigation change. Not real UI, just a
// routable stub.
function JoinRoom() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Join room</Text>
      <Text style={styles.subtitle}>Placeholder — built in Phase 5</Text>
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

export default JoinRoom;
