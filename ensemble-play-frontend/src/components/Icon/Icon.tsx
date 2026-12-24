import Svg, { Circle, Path, Rect } from "react-native-svg";
import { colors } from "@constants/theme.ts";

const ICON_NAMES = [
  "play",
  "pause",
  "mic",
  "micOff",
  "send",
  "link",
  "copy",
  "share",
  "plus",
  "arrow",
  "back",
  "info",
  "chat",
  "folder",
  "url",
  "github",
  "bolt",
  "lock",
  "more",
  "userX",
  "check",
  "eye",
  "eyeOff",
  "clock",
  "logout",
  "users",
  "x",
  "alert",
  "door",
  "wifiOff",
  "chevron",
  "film",
  "expand",
  "shrink",
  "reactionHeart",
  "reactionFire",
  "reactionLaugh",
] as const;

type IconName = (typeof ICON_NAMES)[number];

type IconProps = {
  name: IconName;
  size?: number;
  color?: string;
};

function Icon({ name, size = 18, color = colors.text }: IconProps) {
  switch (name) {
    case "play":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <Path d="M7 5.5v13c0 .7.8 1.1 1.4.7l10.3-6.5a.85.85 0 000-1.4L8.4 4.8c-.6-.4-1.4 0-1.4.7z" />
        </Svg>
      );
    case "pause":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <Rect x="6" y="5" width="4" height="14" rx="1.2" />
          <Rect x="14" y="5" width="4" height="14" rx="1.2" />
        </Svg>
      );
    case "mic":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Rect x="9" y="3" width="6" height="11" rx="3" />
          <Path d="M5 11a7 7 0 0014 0M12 18v3" />
        </Svg>
      );
    case "micOff":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M9 9v2a3 3 0 005.12 2.12M15 12.5V6a3 3 0 00-5.83-1" />
          <Path d="M17 11a5 5 0 01-.55 2.27M5 11a7 7 0 0011.5 5.4M12 18v3" />
          <Path d="M3 3l18 18" />
        </Svg>
      );
    case "send":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <Path d="M3.4 20.4l17-7.4a1.1 1.1 0 000-2L3.4 3.6c-.8-.3-1.6.4-1.4 1.2L4 11l11 1-11 1-2 6.2c-.2.8.6 1.5 1.4 1.2z" />
        </Svg>
      );
    case "link":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1" />
          <Path d="M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1" />
        </Svg>
      );
    case "copy":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Rect x="9" y="9" width="11" height="11" rx="2.5" />
          <Path d="M5 15V6a2 2 0 012-2h9" />
        </Svg>
      );
    case "share":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Circle cx="6" cy="12" r="2.5" />
          <Circle cx="18" cy="6" r="2.5" />
          <Circle cx="18" cy="18" r="2.5" />
          <Path d="M8 11l8-4M8 13l8 4" />
        </Svg>
      );
    case "plus":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
        >
          <Path d="M12 5v14M5 12h14" />
        </Svg>
      );
    case "arrow":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M5 12h14M13 6l6 6-6 6" />
        </Svg>
      );
    case "back":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M19 12H5M11 18l-6-6 6-6" />
        </Svg>
      );
    case "info":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 11v6M12 7.5v.5" />
        </Svg>
      );
    case "chat":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.4A8 8 0 1121 12z" />
        </Svg>
      );
    case "folder":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
        </Svg>
      );
    case "url":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Circle cx="12" cy="12" r="9" />
          <Path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
        </Svg>
      );
    case "github":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <Path d="M12 2a10 10 0 00-3.2 19.5c.5.1.7-.2.7-.5v-1.9c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.6 1.1 1.6 1.1.9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.5-1.3.1-2.7 0 0 .9-.3 2.8 1A9.6 9.6 0 0112 6.8c.9 0 1.8.1 2.7.4 1.9-1.3 2.8-1 2.8-1 .6 1.4.2 2.4.1 2.7.7.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0012 2z" />
        </Svg>
      );
    case "bolt":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <Path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
        </Svg>
      );
    case "lock":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Rect x="5" y="11" width="14" height="9" rx="2.5" />
          <Path d="M8 11V8a4 4 0 018 0v3" />
        </Svg>
      );
    case "more":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <Circle cx="12" cy="5" r="1.8" />
          <Circle cx="12" cy="12" r="1.8" />
          <Circle cx="12" cy="19" r="1.8" />
        </Svg>
      );
    case "userX":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Circle cx="9" cy="8" r="3.4" />
          <Path d="M3.5 20a6 6 0 0111 0M16.5 9l4 4M20.5 9l-4 4" />
        </Svg>
      );
    case "check":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M4 12l5 5L20 6" />
        </Svg>
      );
    case "eye":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
          <Circle cx="12" cy="12" r="2.8" />
        </Svg>
      );
    case "eyeOff":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M9.9 5.2A9.8 9.8 0 0112 5c6.5 0 10 7 10 7a16 16 0 01-3.2 4M6.1 6.1A16 16 0 002 12s3.5 7 10 7a9.8 9.8 0 004.2-.9" />
          <Path d="M9.9 9.9a3 3 0 004.2 4.2M3 3l18 18" />
        </Svg>
      );
    case "clock":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Circle cx="12" cy="12" r="9" />
          <Path d="M12 7v5l3.5 2" />
        </Svg>
      );
    case "logout":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M14 4H6v16h8M10 12h11M17 8l4 4-4 4" />
        </Svg>
      );
    case "users":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Circle cx="8.5" cy="8" r="3.2" />
          <Path d="M2.5 20a6 6 0 0112 0M16 5.2a3.2 3.2 0 010 6M17.5 20a6 6 0 00-3-5.2" />
        </Svg>
      );
    case "x":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M6 6l12 12M18 6L6 18" />
        </Svg>
      );
    case "alert":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M12 3.5L21 19.5H3L12 3.5z" />
          <Path d="M12 10v4M12 17v.5" />
        </Svg>
      );
    case "door":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h8M14 3a2 2 0 012 2v14a2 2 0 01-2 2M14 3v18" />
          <Path d="M11 12h.01M17 12h4M19 10l2 2-2 2" />
        </Svg>
      );
    case "wifiOff":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M3 3l18 18M9 17l3-3 3 3M5.5 12.5A9 9 0 0110 10.2M19 12.8a9 9 0 00-3.3-2.4M2 8.8a14 14 0 014.5-2.9M22 8.8a14 14 0 00-8-3.3" />
        </Svg>
      );
    case "chevron":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M9 5l7 7-7 7" />
        </Svg>
      );
    case "film":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Rect x="3" y="5" width="18" height="14" rx="2" />
          <Path d="M8 5v14M16 5v14" />
        </Svg>
      );
    case "expand":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </Svg>
      );
    case "shrink":
      return (
        <Svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
        </Svg>
      );
    case "reactionHeart":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={colors.secondary}>
          <Path d="M12 21s-7-4.5-9.3-9C.8 8 3 4 7 4c2 0 3.5 1 5 3 1.5-2 3-3 5-3 4 0 6.2 4 4.3 8-2.3 4.5-9.3 9-9.3 9z" />
        </Svg>
      );
    case "reactionFire":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={colors.reactionFire}>
          <Path d="M12 2c1 4 5 4 5 9 0 3.5-2 6-5 6s-5-2-5-5c0-2 1-3 2-4-3 4 1 6 3 4 0-2-2-5 0-10z" />
        </Svg>
      );
    case "reactionLaugh":
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={colors.reactionLaugh}>
          <Circle cx="12" cy="12" r="10" />
          <Path
            d="M8 10h.01M16 10h.01M8 14c1 1.5 2.3 2.5 4 2.5s3-1 4-2.5z"
            stroke={colors.background}
            strokeWidth="1.5"
            fill="none"
            strokeLinecap="round"
          />
        </Svg>
      );
  }
}

export default Icon;
export { ICON_NAMES };
export type { IconName, IconProps };
