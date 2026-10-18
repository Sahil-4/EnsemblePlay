import { useId } from "react";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { colors } from "@constants/theme.ts";

type LogomarkProps = {
  size?: number;
  variant?: "gradient" | "mono";
};

// Ported 1:1 from components.jsx's Logomark — an "E" where the middle stroke is
// a play triangle, knocked out in white over a gradient (or mono) rounded square.
function Logomark({ size = 28, variant = "gradient" }: LogomarkProps) {
  const id = useId();
  const fill = variant === "mono" ? colors.text : `url(#${id})`;
  return (
    <Svg width={size} height={size} viewBox="0 0 28 28">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.primary} />
          <Stop offset="1" stopColor={colors.secondary} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="28" height="28" rx="8" fill={fill} />
      <Rect x="7" y="6" width="3" height="16" rx="1.5" fill={colors.text} />
      <Rect x="7" y="6" width="14" height="3" rx="1.5" fill={colors.text} />
      <Rect x="7" y="19" width="14" height="3" rx="1.5" fill={colors.text} />
      <Path d="M10.5 11 L10.5 17 L17 14 Z" fill={colors.text} strokeLinejoin="round" />
    </Svg>
  );
}

export default Logomark;
export type { LogomarkProps };
