export const SERVICE_ERROR = {
  ROOM_NOT_FOUND: "ROOM_NOT_FOUND",
  VIEWER_NOT_FOUND: "VIEWER_NOT_FOUND",
  FORBIDDEN: "FORBIDDEN",
  WRONG_PASSWORD: "WRONG_PASSWORD",
} as const;

export type ServiceErrorCode = (typeof SERVICE_ERROR)[keyof typeof SERVICE_ERROR];

export class ServiceError extends Error {
  code: ServiceErrorCode;

  constructor(code: ServiceErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
