import Message from "../models/Message.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";
import { config } from "../config.js";
import { SERVICE_ERROR, ServiceError } from "./errors.js";

class MessageService {
  constructor(private readonly rooms: RoomRepository) {}

  sendMessage(roomId: string, socketId: string, messageContent: string): { message: Message } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    const viewer = room
      .getViewersList()
      .find((roomViewer) => roomViewer.getSocketId() === socketId);
    if (!viewer) {
      throw new ServiceError(SERVICE_ERROR.VIEWER_NOT_FOUND, "viewer not found");
    }

    const message = new Message(Date.now(), socketId, viewer.getDisplayName(), messageContent);

    room.addMessage(message);
    room.trimMessages(config.maxMessageHistoryLen);

    return { message };
  }
}

export const messageService = new MessageService(roomRepository);
export default MessageService;
