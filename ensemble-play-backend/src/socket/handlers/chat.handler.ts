import type ChatController from "../../controllers/chat.controller.js";
import { chatController } from "../../controllers/chat.controller.js";
import type { SocketServerT } from "../../types/socket.types.js";
import { EVENTS } from "../events.js";
import logger from "../../utils/logger.js";

export const registerChatHandlers = (
  socket: SocketServerT,
  controller: ChatController = chatController,
): void => {
  socket.on(EVENTS.SEND_MESSAGE, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.SEND_MESSAGE, socketId: socket.id });
    controller.sendMessage(socket, payload, ack);
  });
};
