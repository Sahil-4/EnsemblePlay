import { errorResponse } from "../dto/socket-response.dto.js";
import { ServiceError } from "../services/errors.js";
import { EVENTS } from "../socket/events.js";
import type { SocketServerT } from "../types/socket.types.js";

const VALIDATION_ERROR = "VALIDATION_ERROR";

type ValidationResult<T> = { success: true; data: T } | { success: false; error: string };

export const emitValidationError = <T>(
  socket: SocketServerT,
  validation: ValidationResult<T>,
): validation is { success: true; data: T } => {
  if (validation.success) {
    return true;
  }

  socket.emit(EVENTS.ERROR, errorResponse(validation.error, VALIDATION_ERROR));
  return false;
};

export const emitControllerError = (socket: SocketServerT, error: unknown): void => {
  if (error instanceof ServiceError) {
    socket.emit(EVENTS.ERROR, errorResponse(error.message, error.code));
    return;
  }

  if (error instanceof Error) {
    socket.emit(EVENTS.ERROR, errorResponse(error.message));
    return;
  }

  socket.emit(EVENTS.ERROR, errorResponse("unexpected error"));
};
