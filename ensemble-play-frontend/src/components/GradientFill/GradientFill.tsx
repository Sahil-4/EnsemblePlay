import { useId } from "react";
import { StyleProp, StyleSheet, ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

type GradientFillProps = {
  colors: readonly [string, string];
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
};

// Paints a 2-stop diagonal gradient behind a view's content. react-native-svg's
// <LinearGradient> only fills SVG shapes, not arbitrary View backgrounds, so this
// renders an absolutely-positioned Svg+Rect sized to the parent as a stand-in —
// the standard zero-extra-dependency way to get a gradient "background" in RN.
function GradientFill({ colors, borderRadius = 0, style }: GradientFillProps) {
  const id = useId();
  return (
    <Svg style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors[0]} />
          <Stop offset="1" stopColor={colors[1]} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" rx={borderRadius} fill={`url(#${id})`} />
    </Svg>
  );
}

export default GradientFill;
export type { GradientFillProps };
