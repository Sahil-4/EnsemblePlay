const PRIMARY_COLOR = "#8B5CF6";
const SECONDARY_COLOR = "#FF4D8D";
const TEXT_COLOR = "#FFFFFF";
const BACKGROUND_COLOR = "#0E0913";
const ACCENT_COLOR = "#FFB547";
const SHADOW_COLOR = "#3A2A4D";
const OUTLINE_COLOR = "#3A2A4D";
const ERROR_COLOR = "#FF5C5C";
const SUCCESS_COLOR = "#36E0A6";

const colors = {
  primary: PRIMARY_COLOR,
  secondary: SECONDARY_COLOR,
  text: TEXT_COLOR,
  background: BACKGROUND_COLOR,
  accent: ACCENT_COLOR,
  shadow: SHADOW_COLOR,
  outline: OUTLINE_COLOR,
  error: ERROR_COLOR,
  success: SUCCESS_COLOR,

  // Surfaces
  surface: "#1A1322",
  surface2: "#241A30",
  surface3: "#2F2240",
  border: "#3A2A4D",
  borderSoft: "#2B1F3B",

  // Secondary text
  text2: "#CBBED6",
  text3: "#8E7F9B",
  text4: "#5E5269",

  // Status
  live: "#FF4D8D",
  online: "#36E0A6",
  warn: "#FFB547",

  // Player area, and the shade over a video that keeps white controls readable (4.6:1
  // on a white picture)
  playerBackground: "#000000",
  playerShade: "rgba(0, 0, 0, 0.55)",

  // Fill of the main button; white text on it is 5.7:1
  buttonFill: "#7C3AED",

  // Brand gradient
  gradient: ["#8B5CF6", "#FF4D8D"],

  // Avatar palette — 2-stop gradient per index, cycled by name hash
  avatars: [
    ["#FF6B9D", "#C44569"],
    ["#FFA94D", "#E8590C"],
    ["#FFD93D", "#F59F00"],
    ["#69DB7C", "#2F9E44"],
    ["#4DABF7", "#1971C2"],
    ["#9775FA", "#6741D9"],
    ["#FF8787", "#C92A2A"],
    ["#63E6BE", "#0CA678"],
  ],
  // The same hues, dark enough for white initials (4.5:1), which the gradients are not
  avatarsFlat: [
    "#B8326A",
    "#B84A06",
    "#8A6100",
    "#2B7D39",
    "#1868B0",
    "#6741D9",
    "#C92A2A",
    "#0A7A5C",
  ],

  // Destructive accent — distinct from `error`/`secondary`, used by danger buttons & overlays
  danger: "#FF6B85",
  dangerBg: "rgba(255, 77, 109, 0.12)",

  // Brand-tinted text (chips, link icons)
  brand: "#C7B3FF",

  // Reaction icon colors
  reactionFire: "#FFA94D",
  reactionLaugh: "#FFD93D",
};

/** Returns `hex` as an rgba() string at the given alpha. */
function withAlpha(hex: string, alpha: number): string {
  const normalized = hex.replace("#", "");
  const r = parseInt(normalized.substring(0, 2), 16);
  const g = parseInt(normalized.substring(2, 4), 16);
  const b = parseInt(normalized.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const fontSize = {
  base: 16,
  small: 14,
  large: 20,
};

const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
};

const shadow = {
  default: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.24,
    shadowRadius: 4,
    elevation: 2,
  },
};

const fonts = {
  display: "BricolageGrotesque",
  body: "Geist",
  mono: "GeistMono",
};

export { colors, fontSize, spacing, shadow, fonts, withAlpha };
