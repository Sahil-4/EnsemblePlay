import type { RootStackParamList } from "../navigation/types.ts";

/** What to do with media that another app shared, given where the person is. */
export type SharedMediaStep =
  | "wait"
  | "askName"
  | "createRoom"
  | "fillIn"
  | "goHome"
  | "askHost"
  | "askGuest";

export type SharedMediaPlace = {
  screen: keyof RootStackParamList;
  /** A request that must finish first: joining, creating, or setting a video. */
  busy?: boolean;
  hasName?: boolean;
  connected?: boolean;
  /** Room only. "none" while an invite link is still joining. */
  room?: "none" | "host" | "guest" | "ended";
};

const ROOM_STEPS = { none: "wait", host: "askHost", guest: "askGuest", ended: "goHome" } as const;

/** The next step for waiting media. Splash and a first Profile lead to Home by themselves. */
export function sharedMediaStep({
  screen,
  busy = false,
  hasName = false,
  connected = false,
  room = "none",
}: SharedMediaPlace): SharedMediaStep {
  switch (screen) {
    case "Splash":
      return "wait";
    case "Profile":
      return hasName ? "goHome" : "wait";
    case "JoinRoom":
      return busy ? "wait" : "goHome";
    case "SetSource":
      return busy ? "wait" : "fillIn";
    case "Room":
      return ROOM_STEPS[room];
    case "Home":
      if (!hasName) return "askName";
      return connected && !busy ? "createRoom" : "wait";
  }
}
