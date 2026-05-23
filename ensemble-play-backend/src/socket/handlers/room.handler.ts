import type RoomController from "../../controllers/room.controller.js";
import { roomController } from "../../controllers/room.controller.js";
import { EVENTS } from "../events.js";
import type { IOServerT, SocketServerT } from "../../types/socket.types.js";

export const registerRoomHandlers = (
  socket: SocketServerT,
  io: IOServerT,
  controller: RoomController = roomController,
): void => {
  socket.on(EVENTS.CREATE_ROOM, (payload: unknown) => controller.createRoom(socket, payload));
  socket.on(EVENTS.DESTROY_ROOM, (payload: unknown) => controller.destroyRoom(socket, io, payload));
  socket.on(EVENTS.JOIN_ROOM, (payload: unknown) => controller.joinRoom(socket, payload));
  socket.on(EVENTS.LEAVE_ROOM, (payload: unknown) => controller.leaveRoom(socket, io, payload));
  socket.on(EVENTS.VIEWER_READY, (payload: unknown) => controller.setViewerReady(socket, payload));
  socket.on(EVENTS.VIEWER_UNREADY, (payload: unknown) =>
    controller.setViewerUnready(socket, payload),
  );
  socket.on(EVENTS.KICK_VIEWER, (payload: unknown) => controller.kickViewer(socket, io, payload));
  socket.on(EVENTS.DISCONNECT, () => controller.disconnect(socket, io));
};
