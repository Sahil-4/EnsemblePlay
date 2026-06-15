import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import { successResponse } from "../dto/socket-response.dto.js";
import { config } from "../config.js";
import type { IOServerT, SocketServerT } from "../types/socket.types.js";
import { EVENTS } from "./events.js";
import { registerChatHandlers } from "./handlers/chat.handler.js";
import { registerPlaybackHandlers } from "./handlers/playback.handler.js";
import { registerRoomHandlers } from "./handlers/room.handler.js";
import logger from "../utils/logger.js";

const initiateSocketIO = (httpServer: HttpServer): IOServerT => {
  const ioServer: IOServerT = new Server(httpServer, {
    pingTimeout: 60000,
    cors: { origin: config.corsOrigins, credentials: true },
  });

  ioServer.on(EVENTS.CONNECTION, (socket: SocketServerT) => {
    logger.info("socket connected", { socketId: socket.id });

    socket.emit(
      EVENTS.CONNECTED,
      successResponse({ message: "connected to the Socket.IO server" }),
    );

    registerRoomHandlers(socket, ioServer);
    registerPlaybackHandlers(socket, ioServer);
    registerChatHandlers(socket);
  });

  return ioServer;
};

export { initiateSocketIO };
