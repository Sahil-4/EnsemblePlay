export const EVENTS = {
  CONNECTION: "connection",
  CONNECTED: "connected",
  ERROR: "error",

  CREATE_ROOM: "create-room",
  ROOM_CREATED: "room-created",
  DESTROY_ROOM: "destroy-room",
  ROOM_DESTROYED: "room-destroyed",
  JOIN_ROOM: "join-room",
  ROOM_JOIN_SUCCESS: "room-join-success",
  ROOM_JOIN_FAILED: "room-join-failed",
  LEAVE_ROOM: "leave-room",
  VIEWER_JOINED: "viewer-joined",
  VIEWER_LEFT: "viewer-left",
  VIEWER_READY: "viewer-ready",
  VIEWER_UNREADY: "viewer-unready",
  KICK_VIEWER: "kick-viewer",
  VIEWER_KICKED: "viewer-kicked",
  HOST_CHANGED: "host-changed",

  SEND_MESSAGE: "send-message",
  RECEIVE_MESSAGE: "receive-message",

  SET_VIDEO_SOURCE: "set-video-source",
  GET_PLAYBACK_INFO: "get-playback-info",
  PLAY: "play",
  PAUSE: "pause",
  SEEK: "seek",

  TIME_SYNC: "time-sync",

  DISCONNECT: "disconnect",
} as const;
