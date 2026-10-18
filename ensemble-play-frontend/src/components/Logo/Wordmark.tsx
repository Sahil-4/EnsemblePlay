import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@constants/theme.ts";
import GradientFill from "../GradientFill/GradientFill.tsx";

type WordmarkProps = {
  size?: number;
  color?: string;
};

// Ported from components.jsx's Wordmark. The source renders "ensemble" at
// fontWeight 400/italic and "play" at fontWeight 800 — only the Regular (400)
// static instance of fonts.display is bundled right now (see Phase 1 flags),
// so both words render at plain Regular here rather than fabricating a
// weight/style the bundled font file can't actually produce.
function Wordmark({ size = 22, color = colors.text }: WordmarkProps) {
  return (
    <View style={styles.row}>
      <Text style={[styles.ensemble, { fontSize: size, color }]}>ensemble</Text>
      <Text style={[styles.play, { fontSize: size, color }]}>play</Text>
      <View style={styles.dot}>
        <GradientFill colors={colors.gradient as [string, string]} borderRadius={2} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 1,
  },
  ensemble: {
    fontFamily: fonts.display,
    letterSpacing: -0.4,
  },
  play: {
    fontFamily: fonts.display,
    letterSpacing: -0.6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 2,
    marginLeft: 4,
    alignSelf: "center",
    overflow: "hidden",
  },
});

export default Wordmark;
export type { WordmarkProps };
