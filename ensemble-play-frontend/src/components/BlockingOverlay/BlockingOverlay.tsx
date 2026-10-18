import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import Button from "../Button/Button.tsx";
import Icon, { IconName } from "../Icon/Icon.tsx";

type BlockingOverlayTone = "brand" | "danger";

type BlockingOverlayProps = {
  tone?: BlockingOverlayTone;
  icon: IconName;
  title: string;
  body: string;
  cta: string;
  onCtaPress?: () => void;
};

// Ported from rn-states.jsx's BlockingOverlay — full-screen modal for
// room-ended/kicked states. The source's own BlockingOverlay also renders a
// fake dimmed room (`RoomBackdrop`) behind the scrim, hardcoding sample viewer
// names/counts — dropped here per the "no fabricated data" constraint. This
// primitive is only the scrim + card; whatever real screen mounts it later is
// responsible for having real content underneath.
function BlockingOverlay({
  tone = "brand",
  icon,
  title,
  body,
  cta,
  onCtaPress,
}: BlockingOverlayProps) {
  const danger = tone === "danger";
  const accent = danger ? colors.danger : colors.brand;
  const ring = danger ? colors.dangerBg : withAlpha(colors.primary, 0.3);
  const glow = danger ? colors.dangerBg : withAlpha(colors.primary, 0.25);

  return (
    <View style={[StyleSheet.absoluteFill, styles.scrim]}>
      <View style={styles.cardWrap}>
        <View style={styles.card}>
          <View style={[styles.glow, { backgroundColor: glow }]} />
          <View style={[styles.iconTile, { borderColor: ring }]}>
            <Icon name={icon} size={30} color={accent} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
          <Button
            variant="primary"
            fullWidth
            iconRight={<Icon name="arrow" size={18} color={colors.text} />}
            onPress={onCtaPress}
          >
            {cta}
          </Button>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: withAlpha(colors.background, 0.7),
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  cardWrap: {
    width: "100%",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    paddingTop: 30,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    overflow: "hidden",
  },
  glow: {
    position: "absolute",
    left: "50%",
    top: -40,
    marginLeft: -100,
    width: 200,
    height: 120,
    borderRadius: 100,
  },
  iconTile: {
    width: 64,
    height: 64,
    borderRadius: 20,
    marginBottom: 18,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 23,
    color: colors.text,
    letterSpacing: -0.46,
    marginBottom: 8,
    textAlign: "center",
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
    lineHeight: 20,
    textAlign: "center",
    marginBottom: 24,
  },
});

export default BlockingOverlay;
export type { BlockingOverlayProps, BlockingOverlayTone };
