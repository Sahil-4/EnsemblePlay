import { roomRepository } from "../repositories/room.repository.js";
import { sessionRepository } from "../repositories/session.repository.js";
import { getIOInstance } from "../socket/index.js";
import { EVENTS } from "../socket/events.js";
import { successResponse } from "../dto/socket-response.dto.js";

export const startRoomExpiryScheduler = (checkIntervalMs: number): NodeJS.Timeout => {
  return setInterval(() => {
    const now = Date.now();

    for (const room of roomRepository.getAll()) {
      if (new Date(room.getExpiresAt()).getTime() > now) continue;

      try {
        getIOInstance()
          .to(room.getRoomId())
          .emit(EVENTS.ROOM_DESTROYED, successResponse({ roomId: room.getRoomId() }));
      } catch {
        // socket.io not initialised yet — skip emit, still clean up
      }

      for (const viewer of room.getViewersList()) {
        sessionRepository.delete(viewer.getSocketId());
      }

      roomRepository.delete(room.getRoomId());
    }
  }, checkIntervalMs);
};
