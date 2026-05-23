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

class PlaybackController {
  constructor(private readonly service: PlaybackService) {}

  setVideoSource(socket: SocketServerT, io: IOServerT, payload: unknown): void {
    const validation = validateSetVideoSourceDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.setVideoSource(validation.data.roomId, validation.data.remoteURL);
      io.to(validation.data.roomId).emit(EVENTS.SET_VIDEO_SOURCE, successResponse(result));
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  getPlaybackInfo(socket: SocketServerT, payload: unknown): void {
    const validation = validateGetPlaybackInfoDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.getPlaybackInfo(validation.data.roomId);
      socket.emit(EVENTS.GET_PLAYBACK_INFO, successResponse(result));
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  play(socket: SocketServerT, io: IOServerT, payload: unknown): void {
    const validation = validatePlayDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.play(
        validation.data.roomId,
        validation.data.playbackTime,
        socket.id,
      );
      io.to(validation.data.roomId).emit(EVENTS.PLAY, successResponse(result));
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  pause(socket: SocketServerT, io: IOServerT, payload: unknown): void {
    const validation = validatePauseDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.pause(
        validation.data.roomId,
        validation.data.playbackTime,
        socket.id,
      );
      io.to(validation.data.roomId).emit(EVENTS.PAUSE, successResponse(result));
    } catch (error) {
      emitControllerError(socket, error);
    }
  }

  seek(socket: SocketServerT, io: IOServerT, payload: unknown): void {
    const validation = validateSeekDTO(payload);
    if (!emitValidationError(socket, validation)) return;

    try {
      const result = this.service.seek(
        validation.data.roomId,
        validation.data.playbackTime,
        socket.id,
      );
      io.to(validation.data.roomId).emit(EVENTS.SEEK, successResponse(result));
    } catch (error) {
      emitControllerError(socket, error);
    }
  }
}

export const playbackController = new PlaybackController(playbackService);
export default PlaybackController;
