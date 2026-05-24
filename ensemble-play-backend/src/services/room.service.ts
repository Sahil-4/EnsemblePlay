import Room from "../models/Room.js";
import Viewer from "../models/Viewer.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";
import type { SessionRepository } from "../repositories/session.repository.js";
import { sessionRepository } from "../repositories/session.repository.js";
import { config } from "../config.js";
import { SERVICE_ERROR, ServiceError } from "./errors.js";

type ViewerSummary = {
  viewerSocketId: string;
  joinedAt: string;
  displayName: string;
};

type DepartureResult =
  | { type: "viewerLeft"; roomId: string; viewerSocketId: string }
  | { type: "roomDestroyed"; roomId: string }
  | { type: "hostTransferred"; roomId: string; newHost: { socketId: string; displayName: string } };

type DisconnectResult = { type: "none" } | DepartureResult;

class RoomService {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly sessions: SessionRepository,
  ) {}

  createRoom(
    socketId: string,
    displayName: string,
    password?: string,
  ): { host: Viewer; room: Room } {
    const host = new Viewer(socketId, new Date().toUTCString(), displayName);
    const expiryMs = config.roomExpiryMs > 0 ? config.roomExpiryMs : 3 * 60 * 60 * 1000;
    const room = new Room(host, expiryMs);

    if (password) room.setPassword(password);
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
    password?: string,
  ): { alreadyJoined: boolean; room: Room; viewer?: ViewerSummary } {
    const room = this.getExistingRoom(roomId);
    const existingViewer = room
      .getViewersList()
      .find((viewer) => viewer.getSocketId() === socketId);

    if (existingViewer) {
      return { alreadyJoined: true, room };
    }

    if (room.hasPassword() && !room.checkPassword(password ?? "")) {
      throw new ServiceError(SERVICE_ERROR.WRONG_PASSWORD, "wrong password");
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

  kickViewer(
    hostSocketId: string,
    targetSocketId: string,
    roomId: string,
  ): { roomId: string; viewerSocketId: string } {
    const room = this.getExistingRoom(roomId);

    if (room.getHost().getSocketId() !== hostSocketId) {
      throw new ServiceError(SERVICE_ERROR.FORBIDDEN, "only the host can kick viewers");
    }

    if (targetSocketId === hostSocketId) {
      throw new ServiceError(SERVICE_ERROR.FORBIDDEN, "host cannot kick themselves");
    }

    room.removeViewer(targetSocketId);
    this.sessions.delete(targetSocketId);

    return { roomId, viewerSocketId: targetSocketId };
  }

  leaveRoom(socketId: string, roomId: string): DepartureResult {
    const room = this.getExistingRoom(roomId);

    if (socketId === room.getHost().getSocketId()) {
      return this.handleHostDeparture(room, socketId, roomId);
    }

    room.removeViewer(socketId);
    this.sessions.delete(socketId);

    return { type: "viewerLeft", roomId, viewerSocketId: socketId };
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
      return this.handleHostDeparture(room, socketId, roomId);
    }

    this.sessions.delete(socketId);
    room.removeViewer(socketId);
    return { type: "viewerLeft", roomId, viewerSocketId: socketId };
  }

  private handleHostDeparture(room: Room, socketId: string, roomId: string): DepartureResult {
    const remaining = room.getViewersList().filter((v) => v.getSocketId() !== socketId);

    if (remaining.length === 0) {
      this.clearRoomSessions(room);
      this.rooms.delete(roomId);
      return { type: "roomDestroyed", roomId };
    }

    const newHost = remaining[0];
    room.setHost(newHost);
    room.removeViewer(socketId);
    this.sessions.delete(socketId);
    return {
      type: "hostTransferred",
      roomId,
      newHost: { socketId: newHost.getSocketId(), displayName: newHost.getDisplayName() },
    };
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
