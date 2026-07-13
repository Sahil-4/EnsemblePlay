import type RoomController from "../../controllers/room.controller.js";
import { roomController } from "../../controllers/room.controller.js";
import { EVENTS } from "../events.js";
import type { IOServerT, SocketServerT } from "../../types/socket.types.js";
import logger from "../../utils/logger.js";

export const registerRoomHandlers = (
  socket: SocketServerT,
  io: IOServerT,
  controller: RoomController = roomController,
): void => {
  socket.on(EVENTS.CREATE_ROOM, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.CREATE_ROOM, socketId: socket.id });
    void controller.createRoom(socket, payload);
    // create-room response is emitted via room-created event; ack not applicable here
    void ack;
  });

  socket.on(EVENTS.DESTROY_ROOM, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.DESTROY_ROOM, socketId: socket.id });
    controller.destroyRoom(socket, io, payload);
    void ack;
  });

  socket.on(EVENTS.JOIN_ROOM, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.JOIN_ROOM, socketId: socket.id });
    void controller.joinRoom(socket, payload);
    void ack;
  });

  socket.on(EVENTS.LEAVE_ROOM, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.LEAVE_ROOM, socketId: socket.id });
    void controller.leaveRoom(socket, io, payload);
    void ack;
  });

  socket.on(EVENTS.VIEWER_READY, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.VIEWER_READY, socketId: socket.id });
    controller.setViewerReady(socket, payload, ack);
  });

  socket.on(EVENTS.VIEWER_UNREADY, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.VIEWER_UNREADY, socketId: socket.id });
    controller.setViewerUnready(socket, payload, ack);
  });

  socket.on(EVENTS.KICK_VIEWER, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.KICK_VIEWER, socketId: socket.id });
    controller.kickViewer(socket, io, payload);
    void ack;
  });

  socket.on(EVENTS.DISCONNECT, () => {
    controller.disconnect(socket, io);
  });
};
