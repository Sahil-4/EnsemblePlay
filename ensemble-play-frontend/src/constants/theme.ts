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

  // Brand gradient
  gradient: ["#8B5CF6", "#FF4D8D"],
};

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

export { colors, fontSize, spacing, shadow, fonts };
