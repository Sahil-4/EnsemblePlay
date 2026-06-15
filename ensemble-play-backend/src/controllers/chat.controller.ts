import { successResponse } from "../dto/socket-response.dto.js";
import { validateSendMessageDTO } from "../dto/socket-payload.dto.js";
import type MessageService from "../services/message.service.js";
import { messageService } from "../services/message.service.js";
import { EVENTS } from "../socket/events.js";
import type { SocketServerT } from "../types/socket.types.js";
import { emitControllerError, emitValidationError } from "./socket-controller.utils.js";
import logger from "../utils/logger.js";

class ChatController {
  constructor(private readonly service: MessageService) {}

  sendMessage(socket: SocketServerT, payload: unknown, ack?: (res: unknown) => void): void {
    const validation = validateSendMessageDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.sendMessage(
        validation.data.roomId,
        socket.id,
        validation.data.messageContent,
      );

      const response = successResponse(result);
      socket.to(validation.data.roomId).emit(EVENTS.RECEIVE_MESSAGE, response);
      if (typeof ack === "function") {
        ack(response);
      } else {
        socket.emit(EVENTS.RECEIVE_MESSAGE, response);
      }
      logger.debug("message sent", { roomId: validation.data.roomId, socketId: socket.id });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }
}

export const chatController = new ChatController(messageService);
export default ChatController;
