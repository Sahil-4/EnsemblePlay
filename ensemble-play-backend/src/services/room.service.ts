import Room from "../models/Room.js";
import Viewer from "../models/Viewer.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";
import type { SessionRepository } from "../repositories/session.repository.js";
import { sessionRepository } from "../repositories/session.repository.js";
import { SERVICE_ERROR, ServiceError } from "./errors.js";

type ViewerSummary = {
  viewerSocketId: string;
  joinedAt: string;
  displayName: string;
};

type DisconnectResult =
  | { type: "none" }
  | { type: "roomDestroyed"; roomId: string }
  | { type: "viewerLeft"; roomId: string; viewerSocketId: string };

class RoomService {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly sessions: SessionRepository,
  ) {}

  createRoom(socketId: string, displayName: string): { host: Viewer; room: Room } {
    const host = new Viewer(socketId, new Date().toUTCString(), displayName);
    const room = new Room(host);

    room.addViewer(host);
    this.rooms.save(room);
    this.sessions.map(socketId, room.getRoomId());

    return { host, room };
  }

  destroyRoom(socketId: string, roomId: string): { roomId: string } {
    const room = this.getExistingRoom(roomId);

    if (room.getHost().getSocketId() !== socketId) {
      throw new ServiceError(SERVICE_ERROR.FORBIDDEN, "Only the host can destroy the room");
    }

    this.clearRoomSessions(room);
    this.rooms.delete(roomId);

    return { roomId };
  }

  joinRoom(
    socketId: string,
    displayName: string,
    roomId: string,
  ): { alreadyJoined: boolean; room: Room; viewer?: ViewerSummary } {
    const room = this.getExistingRoom(roomId);
    const existingViewer = room
      .getViewersList()
      .find((viewer) => viewer.getSocketId() === socketId);

    if (existingViewer) {
      return { alreadyJoined: true, room };
    }

    const viewer = new Viewer(socketId, new Date().toUTCString(), displayName);
    room.addViewer(viewer);
    this.sessions.map(socketId, room.getRoomId());

    return {
      alreadyJoined: false,
      room,
      viewer: {
        viewerSocketId: viewer.getSocketId(),
        joinedAt: viewer.getJoinedAt(),
        displayName: viewer.getDisplayName(),
      },
    };
  }

  leaveRoom(socketId: string, roomId: string): { roomId: string; viewerSocketId: string } {
    const room = this.getExistingRoom(roomId);

    room.removeViewer(socketId);
    this.sessions.delete(socketId);

    return { roomId, viewerSocketId: socketId };
  }

  setViewerReady(
    socketId: string,
    roomId: string,
    isReady: boolean,
  ): { roomId: string; viewerSocketId: string } {
    const room = this.getExistingRoom(roomId);

    room.setViewerIsReady(socketId, isReady);

    return { roomId, viewerSocketId: socketId };
  }

  handleDisconnect(socketId: string): DisconnectResult {
    const roomId = this.sessions.getRoomId(socketId);
    if (!roomId) {
      return { type: "none" };
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      this.sessions.delete(socketId);
      return { type: "none" };
    }

    if (socketId === room.getHost().getSocketId()) {
      this.clearRoomSessions(room);
      this.rooms.delete(roomId);
      return { type: "roomDestroyed", roomId };
    }

    this.sessions.delete(socketId);
    room.removeViewer(socketId);
    return { type: "viewerLeft", roomId, viewerSocketId: socketId };
  }

  private getExistingRoom(roomId: string): Room {
    const room = this.rooms.get(roomId);

    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    return room;
  }

  private clearRoomSessions(room: Room): void {
    for (const viewer of room.getViewersList()) {
      this.sessions.delete(viewer.getSocketId());
    }
  }
}

export const roomService = new RoomService(roomRepository, sessionRepository);
export default RoomService;
