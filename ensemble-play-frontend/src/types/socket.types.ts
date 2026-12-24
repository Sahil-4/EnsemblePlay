import type { Socket } from "socket.io-client";

export type SocketResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
};

export type ViewerData = {
  socketId: string;
  joinedAt: number;
  isReady: boolean;
  displayName: string;
};

export type MessageData = {
  id: string;
  timestamp: number;
  viewerSocketId: string;
  viewerDisplayName: string;
  content: string;
};

export type VideoSourceType = "remote" | "local";

/**
 * A local source never carries a URL: the host's file URI is meaningless on
 * other devices. sourceType is optional on the wire (older servers omit it).
 */
export type VideoSourcePayload =
  | { sourceType?: "remote"; remoteURL: string }
  | { sourceType: "local"; label: string; sizeBytes: number };

export type PlaybackData = {
  sourceType?: VideoSourceType;
  remoteURL: string | null;
  label?: string | null;
  sizeBytes?: number | null;
  isPlaying: boolean;
  currentTime: number;
  lastSynced: number | null;
};

export type RoomData = {
  _id: string;
  host: ViewerData;
  expiresAt: number;
  hasPassword: boolean;
  playbackInfo: PlaybackData;
  viewers: ViewerData[];
  messages: MessageData[];
};

type Ack = (res: unknown) => void;

// Events client -> server
export interface ClientToServerEvents {
  "create-room": (payload: { displayName: string; password?: string }, ack?: Ack) => void;
  "destroy-room": (payload: { roomId: string }, ack?: Ack) => void;
  "join-room": (
    payload: { roomId: string; displayName: string; password?: string },
    ack?: Ack
  ) => void;
  "leave-room": (payload: { roomId: string }, ack?: Ack) => void;
  "viewer-ready": (payload: { roomId: string }, ack?: Ack) => void;
  "viewer-unready": (payload: { roomId: string }, ack?: Ack) => void;
  "kick-viewer": (payload: { roomId: string; targetSocketId: string }, ack?: Ack) => void;
  "send-message": (payload: { roomId: string; messageContent: string }, ack?: Ack) => void;
  "set-video-source": (payload: { roomId: string } & VideoSourcePayload, ack?: Ack) => void;
  "get-playback-info": (payload: { roomId: string }, ack?: Ack) => void;
  play: (payload: { roomId: string; playbackTime: number }, ack?: Ack) => void;
  pause: (payload: { roomId: string; playbackTime: number }, ack?: Ack) => void;
  seek: (payload: { roomId: string; playbackTime: number }, ack?: Ack) => void;
  /** Answered only through the ack. Older servers don't answer at all. */
  "time-sync": (
    payload: Record<string, never>,
    ack: (res?: SocketResponse<{ serverTime: number }>) => void
  ) => void;
}

// Events server -> client
export interface ServerToClientEvents {
  connected: (res: SocketResponse<{ message: string }>) => void;
  "room-created": (res: SocketResponse<{ host: ViewerData; room: RoomData }>) => void;
  "room-destroyed": (res: SocketResponse<{ roomId: string }>) => void;
  "room-join-success": (res: SocketResponse<{ room: RoomData }>) => void;
  "room-join-failed": (res: SocketResponse<{ message: string }>) => void;
  "viewer-joined": (
    res: SocketResponse<{ viewerSocketId: string; joinedAt: number; displayName: string }>
  ) => void;
  "viewer-left": (res: SocketResponse<{ viewerSocketId: string }>) => void;
  "viewer-ready": (res: SocketResponse<{ viewerSocketId: string }>) => void;
  "viewer-unready": (res: SocketResponse<{ viewerSocketId: string }>) => void;
  "viewer-kicked": (res: SocketResponse<{ roomId: string; viewerSocketId: string }>) => void;
  "host-changed": (
    res: SocketResponse<{ newHost: { socketId: string; displayName: string } }>
  ) => void;
  "receive-message": (res: SocketResponse<{ message: MessageData }>) => void;
  "set-video-source": (res: SocketResponse<VideoSourcePayload & { serverTime: number }>) => void;
  "get-playback-info": (res: SocketResponse<{ playback: PlaybackData }>) => void;
  play: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  pause: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  seek: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  error: (res: SocketResponse<{ message: string }>) => void;
}

export type SocketClientT = Socket<ServerToClientEvents, ClientToServerEvents>;
