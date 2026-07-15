import { successResponse, errorResponse } from "../dto/socket-response.dto.js";
import {
  validateCreateRoomDTO,
  validateDestroyRoomDTO,
  validateJoinRoomDTO,
  validateKickViewerDTO,
  validateLeaveRoomDTO,
  validateViewerReadyDTO,
  validateViewerUnreadyDTO,
} from "../dto/socket-payload.dto.js";
import type RoomService from "../services/room.service.js";
import { roomService } from "../services/room.service.js";
import { ServiceError, SERVICE_ERROR } from "../services/errors.js";
import { EVENTS } from "../socket/events.js";
import type { IOServerT, SocketServerT } from "../types/socket.types.js";
import { emitControllerError, emitValidationError } from "./socket-controller.utils.js";
import logger from "../utils/logger.js";

class RoomController {
  constructor(private readonly service: RoomService) {}

  async createRoom(socket: SocketServerT, payload: unknown): Promise<void> {
    const validation = validateCreateRoomDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const { host, room } = this.service.createRoom(
        socket.id,
        validation.data.displayName,
        validation.data.password,
      );
      await socket.join(room.getRoomId());
      const response = successResponse({ host, room });
      socket.emit(EVENTS.ROOM_CREATED, response);
      logger.info("room created", { roomId: room.getRoomId(), hostSocketId: socket.id });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  destroyRoom(socket: SocketServerT, io: IOServerT, payload: unknown): void {
    const validation = validateDestroyRoomDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.destroyRoom(socket.id, validation.data.roomId);
      io.to(result.roomId).emit(EVENTS.ROOM_DESTROYED, successResponse(result));
      logger.info("room destroyed", { roomId: result.roomId, bySocketId: socket.id });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  async joinRoom(socket: SocketServerT, payload: unknown): Promise<void> {
    const validation = validateJoinRoomDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.joinRoom(
        socket.id,
        validation.data.displayName,
        validation.data.roomId,
        validation.data.password,
      );

      if (result.alreadyJoined) {
        await socket.join(validation.data.roomId);
        socket.emit(EVENTS.ROOM_JOIN_SUCCESS, successResponse({ room: result.room }));
        return;
      }

      await socket.join(validation.data.roomId);
      socket.emit(EVENTS.ROOM_JOIN_SUCCESS, successResponse({ room: result.room }));

      if (result.viewer) {
        socket
          .to(validation.data.roomId)
          .emit(EVENTS.VIEWER_JOINED, successResponse(result.viewer));
      }

      logger.info("viewer joined room", {
        roomId: validation.data.roomId,
        socketId: socket.id,
        displayName: validation.data.displayName,
      });
    } catch (error) {
      if (error instanceof ServiceError && error.code === SERVICE_ERROR.ROOM_NOT_FOUND) {
        socket.emit(
          EVENTS.ROOM_JOIN_FAILED,
          errorResponse("room not found", SERVICE_ERROR.ROOM_NOT_FOUND),
        );
        return;
      }

      if (error instanceof ServiceError && error.code === SERVICE_ERROR.WRONG_PASSWORD) {
        socket.emit(
          EVENTS.ROOM_JOIN_FAILED,
          errorResponse("wrong password", SERVICE_ERROR.WRONG_PASSWORD),
        );
        return;
      }

      emitControllerError(socket, error);
    }
  }

  async leaveRoom(socket: SocketServerT, io: IOServerT, payload: unknown): Promise<void> {
    const validation = validateLeaveRoomDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.leaveRoom(socket.id, validation.data.roomId);
      await socket.leave(result.roomId);

      if (result.type === "roomDestroyed") {
        io.to(result.roomId).emit(
          EVENTS.ROOM_DESTROYED,
          successResponse({ roomId: result.roomId }),
        );
        logger.info("room destroyed on host leave", { roomId: result.roomId });
        return;
      }

      if (result.type === "hostChanged") {
        io.to(result.roomId).emit(
          EVENTS.VIEWER_LEFT,
          successResponse({ viewerSocketId: socket.id }),
        );
        io.to(result.roomId).emit(
          EVENTS.HOST_CHANGED,
          successResponse({ newHost: result.newHost }),
        );
        logger.info("host changed on leave", {
          roomId: result.roomId,
          newHostSocketId: result.newHost.socketId,
        });
        return;
      }

      socket
        .to(result.roomId)
        .emit(EVENTS.VIEWER_LEFT, successResponse({ viewerSocketId: result.viewerSocketId }));
      logger.info("viewer left room", { roomId: result.roomId, socketId: socket.id });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  setViewerReady(socket: SocketServerT, payload: unknown, ack?: (res: unknown) => void): void {
    const validation = validateViewerReadyDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.setViewerReady(socket.id, validation.data.roomId, true);
      const response = successResponse({ viewerSocketId: result.viewerSocketId });
      socket.to(result.roomId).emit(EVENTS.VIEWER_READY, response);
      if (typeof ack === "function") {
        ack(response);
      } else {
        socket.emit(EVENTS.VIEWER_READY, response);
      }
      logger.debug("viewer ready", { roomId: result.roomId, socketId: socket.id });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  setViewerUnready(socket: SocketServerT, payload: unknown, ack?: (res: unknown) => void): void {
    const validation = validateViewerUnreadyDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.setViewerReady(socket.id, validation.data.roomId, false);
      const response = successResponse({ viewerSocketId: result.viewerSocketId });
      socket.to(result.roomId).emit(EVENTS.VIEWER_UNREADY, response);
      if (typeof ack === "function") {
        ack(response);
      } else {
        socket.emit(EVENTS.VIEWER_UNREADY, response);
      }
      logger.debug("viewer unready", { roomId: result.roomId, socketId: socket.id });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  kickViewer(socket: SocketServerT, io: IOServerT, payload: unknown): void {
    const validation = validateKickViewerDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.kickViewer(
        socket.id,
        validation.data.targetSocketId,
        validation.data.roomId,
      );
      io.to(result.roomId).emit(EVENTS.VIEWER_KICKED, successResponse(result));
      io.sockets.sockets.get(result.viewerSocketId)?.disconnect(true);
      logger.info("viewer kicked", {
        roomId: result.roomId,
        targetSocketId: result.viewerSocketId,
        bySocketId: socket.id,
      });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  disconnect(socket: SocketServerT, io: IOServerT): void {
    try {
      const result = this.service.handleDisconnect(socket.id);

      if (result.type === "roomDestroyed") {
        io.to(result.roomId).emit(
          EVENTS.ROOM_DESTROYED,
          successResponse({ roomId: result.roomId }),
        );
        logger.info("room destroyed on disconnect", { roomId: result.roomId, socketId: socket.id });
        return;
      }

      if (result.type === "hostChanged") {
        io.to(result.roomId).emit(
          EVENTS.VIEWER_LEFT,
          successResponse({ viewerSocketId: socket.id }),
        );
        io.to(result.roomId).emit(
          EVENTS.HOST_CHANGED,
          successResponse({ newHost: result.newHost }),
        );
        logger.info("host changed on disconnect", {
          roomId: result.roomId,
          socketId: socket.id,
          newHostSocketId: result.newHost.socketId,
        });
        return;
      }

      if (result.type === "viewerLeft") {
        socket
          .to(result.roomId)
          .emit(EVENTS.VIEWER_LEFT, successResponse({ viewerSocketId: result.viewerSocketId }));
        logger.info("viewer disconnected", { roomId: result.roomId, socketId: socket.id });
      }
    } catch (error) {
      emitControllerError(socket, error);
    }
  }
}

export const roomController = new RoomController(roomService);
export default RoomController;
