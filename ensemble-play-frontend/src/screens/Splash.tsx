import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";

// TEMPORARY placeholder — real splash screen (branding/loading, ambient
// gradient, floating avatars) is built in Phase 3 of the UI redesign
// (ui-redesign-plan-27-08.md §10). Not real UI, just a routable stub.
function Splash() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Splash</Text>
      <Text style={styles.subtitle}>Placeholder — built in Phase 3</Text>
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

export default Splash;
