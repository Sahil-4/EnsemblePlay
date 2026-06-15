export type ViewerSummary = {
  viewerSocketId: string;
  joinedAt: number;
  displayName: string;
};

export type DepartureResult =
  | { type: "viewerLeft"; roomId: string; viewerSocketId: string }
  | { type: "roomDestroyed"; roomId: string }
  | { type: "hostChanged"; roomId: string; newHost: { socketId: string; displayName: string } };

export type DisconnectResult = { type: "none" } | DepartureResult;
