import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { successResponse } from "../dto/socket-response.dto.js";
import { config } from "../config.js";
import type { IOServerT, SocketServerT } from "../types/socket.types.js";
import { EVENTS } from "./events.js";
import { registerChatHandlers } from "./handlers/chat.handler.js";
import { registerPlaybackHandlers } from "./handlers/playback.handler.js";
import { registerRoomHandlers } from "./handlers/room.handler.js";

let io: IOServerT | null = null;

const initiateSocketIO = (httpServer: HttpServer): void => {
  const ioServer: IOServerT = new Server(httpServer, {
    pingTimeout: 60000,
    cors: { origin: config.corsOrigins, credentials: true },
  });
  io = ioServer;

  ioServer.on(EVENTS.CONNECTION, (socket: SocketServerT) => {
    socket.emit(
      EVENTS.CONNECTED,
      successResponse({ message: "connected to the Socket.IO server" }),
    );

    registerRoomHandlers(socket, ioServer);
    registerPlaybackHandlers(socket, ioServer);
    registerChatHandlers(socket);
  });
};

const getIOInstance = (): IOServerT => {
  if (!io) throw new Error("Socket.IO not initialized");
  return io;
};

export { initiateSocketIO, getIOInstance };
