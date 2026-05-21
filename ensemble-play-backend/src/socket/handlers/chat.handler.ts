import type ChatController from "../../controllers/chat.controller.js";
import { chatController } from "../../controllers/chat.controller.js";
import type { SocketServerT } from "../../types/socket.types.js";
import { EVENTS } from "../events.js";

export const registerChatHandlers = (
  socket: SocketServerT,
  controller: ChatController = chatController,
): void => {
  socket.on(EVENTS.SEND_MESSAGE, (payload: unknown) => controller.sendMessage(socket, payload));
};
