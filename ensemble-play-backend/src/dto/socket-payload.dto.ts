import { config } from "../config.js";

export type CreateRoomDTO = {
  displayName: string;
  password?: string;
};

export type DestroyRoomDTO = {
  roomId: string;
};

export type JoinRoomDTO = {
  roomId: string;
  displayName: string;
  password?: string;
};

export type KickViewerDTO = {
  roomId: string;
  targetSocketId: string;
};

export type LeaveRoomDTO = {
  roomId: string;
};

export type ViewerReadyDTO = {
  roomId: string;
};

export type ViewerUnreadyDTO = {
  roomId: string;
};

export type SendMessageDTO = {
  roomId: string;
  messageContent: string;
};

export type VideoSourceType = "remote" | "local";

/** A local source carries no URL: the host's file URI is meaningless on other devices. */
export type VideoSourceDTO =
  | { sourceType: "remote"; remoteURL: string }
  | { sourceType: "local"; label: string; sizeBytes: number };

export type SetVideoSourceDTO = { roomId: string } & VideoSourceDTO;

export const MAX_LOCAL_LABEL_LEN = 255;

export type GetPlaybackInfoDTO = {
  roomId: string;
};

export type PlayDTO = {
  roomId: string;
  playbackTime: number;
};

export type PauseDTO = {
  roomId: string;
  playbackTime: number;
};

export type SeekDTO = {
  roomId: string;
  playbackTime: number;
};

type ValidationResult<T> = { success: true; data: T } | { success: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const validateString = (
  value: unknown,
  field: string,
  minLength: number = 1,
  maxLength?: number,
): ValidationResult<string> => {
  if (typeof value !== "string") {
    return { success: false, error: `${field} must be a string` };
  }

  if (value.length < minLength) {
    return { success: false, error: `${field} must be at least ${minLength} character(s)` };
  }

  if (maxLength !== undefined && value.length > maxLength) {
    return { success: false, error: `${field} must be at most ${maxLength} characters` };
  }

  return { success: true, data: value };
};

const validateNonNegativeNumber = (value: unknown, field: string): ValidationResult<number> => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { success: false, error: `${field} must be a finite number` };
  }

  if (value < 0) {
    return { success: false, error: `${field} must be non-negative` };
  }

  return { success: true, data: value };
};

const validatePositiveInteger = (value: unknown, field: string): ValidationResult<number> => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    return { success: false, error: `${field} must be a positive integer` };
  }

  return { success: true, data: value };
};

const validateRecord = (payload: unknown): ValidationResult<Record<string, unknown>> => {
  if (!isRecord(payload)) {
    return { success: false, error: "payload must be an object" };
  }

  return { success: true, data: payload };
};

const validateRoomIdPayload = <T extends { roomId: string }>(
  payload: unknown,
): ValidationResult<T> => {
  const record = validateRecord(payload);
  if (!record.success) return record;

  const roomId = validateString(record.data.roomId, "roomId");
  if (!roomId.success) return roomId;

  return { success: true, data: { roomId: roomId.data } as T };
};

export const validateCreateRoomDTO = (payload: unknown): ValidationResult<CreateRoomDTO> => {
  const record = validateRecord(payload);
  if (!record.success) return record;

  const displayName = validateString(
    record.data.displayName,
    "displayName",
    1,
    config.maxDisplayNameLen,
  );
  if (!displayName.success) return displayName;

  const data: CreateRoomDTO = { displayName: displayName.data };

  if (record.data.password !== undefined) {
    const password = validateString(record.data.password, "password", 1, config.maxPasswordLen);
    if (!password.success) return password;
    data.password = password.data;
  }

  return { success: true, data };
};

export const validateDestroyRoomDTO = (payload: unknown): ValidationResult<DestroyRoomDTO> =>
  validateRoomIdPayload<DestroyRoomDTO>(payload);

export const validateJoinRoomDTO = (payload: unknown): ValidationResult<JoinRoomDTO> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = payload as Record<string, unknown>;

  const displayName = validateString(
    record.displayName,
    "displayName",
    1,
    config.maxDisplayNameLen,
  );
  if (!displayName.success) return displayName;

  const data: JoinRoomDTO = { roomId: room.data.roomId, displayName: displayName.data };

  if (record.password !== undefined) {
    const password = validateString(record.password, "password", 1, config.maxPasswordLen);
    if (!password.success) return password;
    data.password = password.data;
  }

  return { success: true, data };
};

export const validateKickViewerDTO = (payload: unknown): ValidationResult<KickViewerDTO> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = payload as Record<string, unknown>;

  const targetSocketId = validateString(record.targetSocketId, "targetSocketId");
  if (!targetSocketId.success) return targetSocketId;

  return { success: true, data: { roomId: room.data.roomId, targetSocketId: targetSocketId.data } };
};

export const validateLeaveRoomDTO = (payload: unknown): ValidationResult<LeaveRoomDTO> =>
  validateRoomIdPayload<LeaveRoomDTO>(payload);

export const validateViewerReadyDTO = (payload: unknown): ValidationResult<ViewerReadyDTO> =>
  validateRoomIdPayload<ViewerReadyDTO>(payload);

export const validateViewerUnreadyDTO = (payload: unknown): ValidationResult<ViewerUnreadyDTO> =>
  validateRoomIdPayload<ViewerUnreadyDTO>(payload);

export const validateSendMessageDTO = (payload: unknown): ValidationResult<SendMessageDTO> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = payload as Record<string, unknown>;

  const messageContent = validateString(
    record.messageContent,
    "messageContent",
    1,
    config.maxMessageLen,
  );
  if (!messageContent.success) return messageContent;

  return { success: true, data: { roomId: room.data.roomId, messageContent: messageContent.data } };
};

export const validateSetVideoSourceDTO = (
  payload: unknown,
): ValidationResult<SetVideoSourceDTO> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = payload as Record<string, unknown>;

  // Older clients omit sourceType; treat them as remote-URL sources.
  const sourceType = record.sourceType ?? "remote";
  if (sourceType !== "remote" && sourceType !== "local") {
    return { success: false, error: 'sourceType must be "remote" or "local"' };
  }

  if (sourceType === "local") {
    const label = validateString(record.label, "label", 1, MAX_LOCAL_LABEL_LEN);
    if (!label.success) return label;

    const sizeBytes = validatePositiveInteger(record.sizeBytes, "sizeBytes");
    if (!sizeBytes.success) return sizeBytes;

    return {
      success: true,
      data: {
        roomId: room.data.roomId,
        sourceType: "local",
        label: label.data,
        sizeBytes: sizeBytes.data,
      },
    };
  }

  const remoteURL = validateString(record.remoteURL, "remoteURL", 1, config.maxRemoteUrlLen);
  if (!remoteURL.success) return remoteURL;

  return {
    success: true,
    data: { roomId: room.data.roomId, sourceType: "remote", remoteURL: remoteURL.data },
  };
};

export const validateGetPlaybackInfoDTO = (
  payload: unknown,
): ValidationResult<GetPlaybackInfoDTO> => validateRoomIdPayload<GetPlaybackInfoDTO>(payload);

const validatePlaybackTimePayload = <T extends { roomId: string; playbackTime: number }>(
  payload: unknown,
): ValidationResult<T> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = payload as Record<string, unknown>;

  const playbackTime = validateNonNegativeNumber(record.playbackTime, "playbackTime");
  if (!playbackTime.success) return playbackTime;

  return {
    success: true,
    data: { roomId: room.data.roomId, playbackTime: playbackTime.data } as T,
  };
};

export const validatePlayDTO = (payload: unknown): ValidationResult<PlayDTO> =>
  validatePlaybackTimePayload<PlayDTO>(payload);

export const validatePauseDTO = (payload: unknown): ValidationResult<PauseDTO> =>
  validatePlaybackTimePayload<PauseDTO>(payload);

export const validateSeekDTO = (payload: unknown): ValidationResult<SeekDTO> =>
  validatePlaybackTimePayload<SeekDTO>(payload);
