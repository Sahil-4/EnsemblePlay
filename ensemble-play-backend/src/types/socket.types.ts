import type { Server, Socket } from "socket.io";
import type Room from "../models/Room.js";
import type Viewer from "../models/Viewer.js";
import type Message from "../models/Message.js";
import type Playback from "../models/Playback.js";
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
  [EVENTS.CREATE_ROOM]: (args: CreateRoomDTO) => void;
  [EVENTS.DESTROY_ROOM]: (args: DestroyRoomDTO) => void;
  [EVENTS.JOIN_ROOM]: (args: JoinRoomDTO) => void;
  [EVENTS.LEAVE_ROOM]: (args: LeaveRoomDTO) => void;
  [EVENTS.VIEWER_READY]: (args: ViewerReadyDTO) => void;
  [EVENTS.VIEWER_UNREADY]: (args: ViewerUnreadyDTO) => void;
  [EVENTS.KICK_VIEWER]: (args: KickViewerDTO) => void;
  [EVENTS.SEND_MESSAGE]: (args: SendMessageDTO) => void;
  [EVENTS.SET_VIDEO_SOURCE]: (args: SetVideoSourceDTO) => void;
  [EVENTS.GET_PLAYBACK_INFO]: (args: GetPlaybackInfoDTO) => void;
  [EVENTS.PLAY]: (args: PlayDTO) => void;
  [EVENTS.PAUSE]: (args: PauseDTO) => void;
  [EVENTS.SEEK]: (args: SeekDTO) => void;
}

// Events server to client
export interface ServerToClientEvents {
  [EVENTS.CONNECTED]: (res: SocketResponse<{ message: string }>) => void;
  [EVENTS.ROOM_CREATED]: (res: SocketResponse<{ host: Viewer; room: Room }>) => void;
  [EVENTS.ROOM_DESTROYED]: (res: SocketResponse<{ roomId: string }>) => void;
  [EVENTS.ROOM_JOIN_SUCCESS]: (res: SocketResponse<{ room: Room }>) => void;
  [EVENTS.ROOM_JOIN_FAILED]: (res: SocketResponse<{ message: string }>) => void;
  [EVENTS.VIEWER_JOINED]: (
    res: SocketResponse<{ viewerSocketId: string; joinedAt: string; displayName: string }>,
  ) => void;
  [EVENTS.VIEWER_LEFT]: (res: SocketResponse<{ viewerSocketId: string }>) => void;
  [EVENTS.VIEWER_READY]: (res: SocketResponse<{ viewerSocketId: string }>) => void;
  [EVENTS.VIEWER_UNREADY]: (res: SocketResponse<{ viewerSocketId: string }>) => void;
  [EVENTS.VIEWER_KICKED]: (res: SocketResponse<{ roomId: string; viewerSocketId: string }>) => void;
  [EVENTS.HOST_TRANSFERRED]: (
    res: SocketResponse<{ roomId: string; newHost: { socketId: string; displayName: string } }>,
  ) => void;
  [EVENTS.RECEIVE_MESSAGE]: (res: SocketResponse<{ message: Message }>) => void;
  [EVENTS.SET_VIDEO_SOURCE]: (
    res: SocketResponse<{ remoteURL: string; serverTime: number }>,
  ) => void;
  [EVENTS.GET_PLAYBACK_INFO]: (res: SocketResponse<{ playback: Playback }>) => void;
  [EVENTS.PLAY]: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  [EVENTS.PAUSE]: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  [EVENTS.SEEK]: (res: SocketResponse<{ playbackTime: number; serverTime: number }>) => void;
  [EVENTS.ERROR]: (res: SocketResponse<{ message: string }>) => void;
}

export type IOServerT = Server<ClientToServerEvents, ServerToClientEvents>;
export type SocketServerT = Socket<ClientToServerEvents, ServerToClientEvents>;
