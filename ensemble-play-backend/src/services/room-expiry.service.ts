import { roomRepository } from "../repositories/room.repository.js";
import { sessionRepository } from "../repositories/session.repository.js";
import { EVENTS } from "../socket/events.js";
import { successResponse } from "../dto/socket-response.dto.js";
import type { IOServerT } from "../types/socket.types.js";
import logger from "../utils/logger.js";

export const startRoomExpiryScheduler = (
  io: IOServerT,
  checkIntervalMs: number,
): NodeJS.Timeout => {
  return setInterval(() => {
    const now = Date.now();

    for (const room of roomRepository.getAll()) {
      if (room.getExpiresAt() > now) continue;

      const roomId = room.getRoomId();

      try {
        io.to(roomId).emit(EVENTS.ROOM_DESTROYED, successResponse({ roomId }));
      } catch (err) {
        logger.warn("room-expiry: failed to emit ROOM_DESTROYED", {
          roomId,
          error: err instanceof Error ? err.message : String(err),
        });
      }

      for (const viewer of room.getViewersList()) {
        sessionRepository.delete(viewer.getSocketId());
      }

      roomRepository.delete(roomId);
      logger.info("room expired and destroyed", { roomId });
    }
  }, checkIntervalMs);
};
