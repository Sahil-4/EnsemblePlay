import type { JoinFailure } from "../hooks/useRoomJoin.ts";

export type RootStackParamList = {
  Splash: undefined;
  Profile: undefined;
  Home: undefined;
  /** `failure`: why an invite link for `code` could not join directly. */
  JoinRoom: { code?: string; failure?: JoinFailure } | undefined;
  SetSource: { roomId: string };
  /** `entered`: the room was created or joined before opening Room. Links don't set it. */
  Room: { roomId: string; entered?: boolean };
};
