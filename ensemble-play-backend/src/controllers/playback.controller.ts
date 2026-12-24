import { successResponse } from "../dto/socket-response.dto.js";
import {
  validateGetPlaybackInfoDTO,
  validatePauseDTO,
  validatePlayDTO,
  validateSeekDTO,
  validateSetVideoSourceDTO,
} from "../dto/socket-payload.dto.js";
import type PlaybackService from "../services/playback.service.js";
import { playbackService } from "../services/playback.service.js";
import { EVENTS } from "../socket/events.js";
import type { IOServerT, SocketServerT } from "../types/socket.types.js";
import { emitControllerError, emitValidationError } from "./socket-controller.utils.js";
import logger from "../utils/logger.js";

class PlaybackController {
  constructor(private readonly service: PlaybackService) {}

  setVideoSource(
    socket: SocketServerT,
    io: IOServerT,
    payload: unknown,
    ack?: (res: unknown) => void,
  ): void {
    const validation = validateSetVideoSourceDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const { roomId, ...source } = validation.data;
      const result = this.service.setVideoSource(roomId, source);
      const response = successResponse(result);
      io.to(validation.data.roomId).emit(EVENTS.SET_VIDEO_SOURCE, response);
      if (typeof ack === "function") ack(response);
      logger.info("video source set", {
        roomId: validation.data.roomId,
        socketId: socket.id,
        sourceType: source.sourceType,
      });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  getPlaybackInfo(socket: SocketServerT, payload: unknown, ack?: (res: unknown) => void): void {
    const validation = validateGetPlaybackInfoDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.getPlaybackInfo(validation.data.roomId);
      const response = successResponse(result);
      if (typeof ack === "function") {
        ack(response);
      } else {
        socket.emit(EVENTS.GET_PLAYBACK_INFO, response);
      }
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  play(socket: SocketServerT, io: IOServerT, payload: unknown, ack?: (res: unknown) => void): void {
    const validation = validatePlayDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.play(validation.data.roomId, validation.data.playbackTime);
      const response = successResponse(result);
      io.to(validation.data.roomId).emit(EVENTS.PLAY, response);
      if (typeof ack === "function") ack(response);
      logger.debug("play", {
        roomId: validation.data.roomId,
        socketId: socket.id,
        playbackTime: validation.data.playbackTime,
      });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  pause(
    socket: SocketServerT,
    io: IOServerT,
    payload: unknown,
    ack?: (res: unknown) => void,
  ): void {
    const validation = validatePauseDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.pause(validation.data.roomId, validation.data.playbackTime);
      const response = successResponse(result);
      io.to(validation.data.roomId).emit(EVENTS.PAUSE, response);
      if (typeof ack === "function") ack(response);
      logger.debug("pause", {
        roomId: validation.data.roomId,
        socketId: socket.id,
        playbackTime: validation.data.playbackTime,
      });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  seek(socket: SocketServerT, io: IOServerT, payload: unknown, ack?: (res: unknown) => void): void {
    const validation = validateSeekDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.seek(validation.data.roomId, validation.data.playbackTime);
      const response = successResponse(result);
      io.to(validation.data.roomId).emit(EVENTS.SEEK, response);
      if (typeof ack === "function") ack(response);
      logger.debug("seek", {
        roomId: validation.data.roomId,
        socketId: socket.id,
        playbackTime: validation.data.playbackTime,
      });
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  /** Answers only through the ack, so the caller can time the round trip. */
  timeSync(ack?: (res: unknown) => void): void {
    if (typeof ack === "function") ack(successResponse(this.service.getServerTime()));
  }
}

export const playbackController = new PlaybackController(playbackService);
export default PlaybackController;
