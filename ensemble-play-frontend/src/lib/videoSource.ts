import type { ReactVideoSource } from "react-native-video";

/** The player's source for `uri`, with the text for the media notification. */
export const buildVideoSource = (uri: string, roomId?: string): ReactVideoSource => ({
  uri,
  metadata: {
    title: "EnsemblePlay",
    subtitle: roomId ? `Room ${roomId}` : undefined,
  },
});
