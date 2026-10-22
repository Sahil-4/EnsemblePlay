import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/types.ts";
import { colors, fonts, withAlpha } from "@constants/theme.ts";
import Avatar from "@components/Avatar/Avatar.tsx";
import Logomark from "@components/Logo/Logomark.tsx";
import Wordmark from "@components/Logo/Wordmark.tsx";
import { getPersistedDisplayName } from "../lib/profileStorage.ts";

type SplashScreenProps = NativeStackScreenProps<RootStackParamList, "Splash">;

// Ported from screens-1.jsx's ScreenSplash — floating friends gathered
// around a central "screen" silhouette, logo lockup, loading band.
//
// Simplifications from the source (flagged, not silent):
// - The mesh background's 3 stacked CSS radial-gradients + a 3-stop dark
//   vignette are approximated with react-native-svg RadialGradients over a
//   flat `colors.background` base, not a literal 1:1 port of every stop.
//   The vignette's own near-black stops and one deep-violet blob color from
//   the source have no theme.ts equivalent; reused colors.primary and
//   colors.background rather than inventing new hex values for a
//   decorative backdrop.
// - The dotted-grid texture and SVG film-grain filter are dropped — both
//   are subtle micro-textures with no straightforward react-native-svg
//   equivalent worth the implementation risk for a decorative background.
// - CSS inset box-shadows (the central screen silhouette's inner glow, the
//   logo tile's inner highlights) have no RN equivalent; approximated with
//   flat fills/borders instead of true insets.
const FRIENDS: { x: number; y: number; size: number; idx: number; glow: boolean }[] = [
  { x: 8, y: 10, size: 38, idx: 0, glow: false },
  { x: 78, y: 6, size: 30, idx: 2, glow: true },
  { x: 28, y: 30, size: 26, idx: 3, glow: false },
  { x: 70, y: 32, size: 34, idx: 4, glow: false },
  { x: 4, y: 56, size: 28, idx: 5, glow: false },
  { x: 84, y: 60, size: 32, idx: 6, glow: true },
  { x: 14, y: 82, size: 24, idx: 7, glow: false },
  { x: 78, y: 86, size: 28, idx: 1, glow: false },
];

const MIN_DISPLAY_MS = 1800;

function Splash({ navigation }: SplashScreenProps) {
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(barAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(barAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [barAnim]);

  useEffect(() => {
    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const start = Date.now();

    (async () => {
      const name = await getPersistedDisplayName();
      if (cancelled) return;
      const remaining = Math.max(0, MIN_DISPLAY_MS - (Date.now() - start));
      timeoutId = setTimeout(() => {
        if (cancelled) return;
        navigation.replace(name ? "Home" : "Profile");
      }, remaining);
    })();

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [navigation]);

  const barTranslate = barAnim.interpolate({ inputRange: [0, 1], outputRange: [-96, 96] });

  return (
    <View style={styles.container}>
      <Svg style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="blob1" cx="18%" cy="8%" r="75%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.55} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="blob2" cx="88%" cy="18%" r="75%">
            <Stop offset="0" stopColor={colors.secondary} stopOpacity={0.55} />
            <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="blob3" cx="50%" cy="110%" r="85%">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.45} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="sync-line" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0} />
            <Stop offset="0.5" stopColor={colors.secondary} stopOpacity={0.4} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#blob1)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#blob2)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#blob3)" />
        <Path
          d="M 38 130 Q 140 80 220 80"
          stroke="url(#sync-line)"
          strokeWidth="1"
          strokeDasharray="2 4"
          fill="none"
        />
        <Path
          d="M 24 310 Q 140 270 240 330"
          stroke="url(#sync-line)"
          strokeWidth="1"
          strokeDasharray="2 4"
          fill="none"
        />
      </Svg>

      <View style={styles.silhouette} />

      {FRIENDS.map((f, i) => (
        <View key={i} style={[styles.friend, { left: `${f.x}%`, top: `${f.y}%` }]}>
          <Avatar
            decorative
            size={f.size}
            paletteIdx={f.idx}
            ring={f.glow}
            ringColor={withAlpha(colors.text, 0.35)}
          />
        </View>
      ))}

      <View style={styles.brandBlock}>
        <View style={styles.logoTile}>
          <Logomark size={76} />
        </View>
        <View style={styles.wordmarkRow}>
          <Wordmark size={34} color={colors.text} />
        </View>
        <Text style={styles.tagline}>Watch together. Always in sync.</Text>
      </View>

      <View style={styles.loadingBand}>
        <View style={styles.loadingTrack}>
          <Animated.View
            style={[styles.loadingFill, { transform: [{ translateX: barTranslate }] }]}
          />
        </View>
        <Text style={styles.caption}>v0.2 · WARMING UP THE PROJECTOR</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: "hidden",
  },
  silhouette: {
    position: "absolute",
    left: "50%",
    top: "32%",
    marginLeft: -110,
    marginTop: -69,
    width: 220,
    height: 138,
    borderRadius: 22,
    backgroundColor: withAlpha(colors.text, 0.04),
    borderWidth: 1,
    borderColor: withAlpha(colors.text, 0.08),
  },
  friend: {
    position: "absolute",
  },
  brandBlock: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "60%",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  logoTile: {
    marginBottom: 18,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.55,
    shadowRadius: 30,
    elevation: 12,
  },
  wordmarkRow: {
    marginBottom: 10,
  },
  tagline: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.text2,
    letterSpacing: -0.07,
    textAlign: "center",
  },
  loadingBand: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 32,
    alignItems: "center",
  },
  loadingTrack: {
    width: 96,
    height: 3,
    borderRadius: 2,
    backgroundColor: withAlpha(colors.text, 0.08),
    overflow: "hidden",
  },
  loadingFill: {
    width: 40,
    height: "100%",
    borderRadius: 2,
    backgroundColor: colors.secondary,
  },
  caption: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: withAlpha(colors.text, 0.4),
    marginTop: 14,
    letterSpacing: 1.4,
  },
});

export default Splash;
