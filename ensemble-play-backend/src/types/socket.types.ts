import type { Server, Socket } from "socket.io";
import type Room from "../models/Room.js";
import type Viewer from "../models/Viewer.js";
import type Message from "../models/Message.js";
import type Playback from "../models/Playback.js";
import type { VideoSource } from "../models/Playback.js";
import type { SocketResponse } from "../dto/socket-response.dto.js";
import type {
  CreateRoomDTO,
  DestroyRoomDTO,
  GetPlaybackInfoDTO,
  JoinRoomDTO,
  KickViewerDTO,
  LeaveRoomDTO,
  PauseDTO,
  PlayDTO,
  SeekDTO,
  SendMessageDTO,
  SetVideoSourceDTO,
  ViewerReadyDTO,
  ViewerUnreadyDTO,
} from "../dto/socket-payload.dto.js";
import type { EVENTS } from "../socket/events.js";

// Events client to server
export interface ClientToServerEvents {
  [EVENTS.CREATE_ROOM]: (args: CreateRoomDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.DESTROY_ROOM]: (args: DestroyRoomDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.JOIN_ROOM]: (args: JoinRoomDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.LEAVE_ROOM]: (args: LeaveRoomDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.VIEWER_READY]: (args: ViewerReadyDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.VIEWER_UNREADY]: (args: ViewerUnreadyDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.KICK_VIEWER]: (args: KickViewerDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.SEND_MESSAGE]: (args: SendMessageDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.SET_VIDEO_SOURCE]: (args: SetVideoSourceDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.GET_PLAYBACK_INFO]: (args: GetPlaybackInfoDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.PLAY]: (args: PlayDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.PAUSE]: (args: PauseDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.SEEK]: (args: SeekDTO, ack?: (res: unknown) => void) => void;
  [EVENTS.TIME_SYNC]: (args: unknown, ack?: (res: unknown) => void) => void;
}

// Events server to client
export interface ServerToClientEvents {
  [EVENTS.CONNECTED]: (res: SocketResponse<{ message: string }>) => void;
  [EVENTS.ROOM_CREATED]: (res: SocketResponse<{ host: Viewer; room: Room }>) => void;
  [EVENTS.ROOM_DESTROYED]: (res: SocketResponse<{ roomId: string }>) => void;
  [EVENTS.ROOM_JOIN_SUCCESS]: (res: SocketResponse<{ room: Room }>) => void;
  [EVENTS.ROOM_JOIN_FAILED]: (res: SocketResponse<{ message: string }>) => void;
  [EVENTS.VIEWER_JOINED]: (
    res: SocketResponse<{ viewerSocketId: string; joinedAt: number; displayName: string }>,
  ) => void;
  [EVENTS.VIEWER_LEFT]: (res: SocketResponse<{ viewerSocketId: string }>) => void;
  [EVENTS.VIEWER_READY]: (res: SocketResponse<{ viewerSocketId: string }>) => void;
  [EVENTS.VIEWER_UNREADY]: (res: SocketResponse<{ viewerSocketId: string }>) => void;
  [EVENTS.VIEWER_KICKED]: (res: SocketResponse<{ roomId: string; viewerSocketId: string }>) => void;
  [EVENTS.HOST_CHANGED]: (
    res: SocketResponse<{ newHost: { socketId: string; displayName: string } }>,
  ) => void;
  [EVENTS.RECEIVE_MESSAGE]: (res: SocketResponse<{ message: Message }>) => void;
  [EVENTS.SET_VIDEO_SOURCE]: (res: SocketResponse<VideoSource & { serverTime: number }>) => void;
  [EVENTS.GET_PLAYBACK_INFO]: (res: SocketResponse<{ playback: Playback }>) => void;
  [EVENTS.PLAY]: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  [EVENTS.PAUSE]: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  [EVENTS.SEEK]: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  [EVENTS.ERROR]: (res: SocketResponse<{ message: string }>) => void;
}

export type IOServerT = Server<ClientToServerEvents, ServerToClientEvents>;
export type SocketServerT = Socket<ClientToServerEvents, ServerToClientEvents>;
