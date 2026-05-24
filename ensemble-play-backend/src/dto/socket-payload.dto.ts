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

export type SetVideoSourceDTO = {
  roomId: string;
  remoteURL: string;
};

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
  maxLength?: number,
): ValidationResult<string> => {
  if (typeof value !== "string") {
    return { success: false, error: `${field} must be a string` };
  }

  if (maxLength !== undefined && value.length > maxLength) {
    return { success: false, error: `${field} must be at most ${maxLength} characters` };
  }

  return { success: true, data: value };
};

const validateNumber = (value: unknown, field: string): ValidationResult<number> => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { success: false, error: `${field} must be a finite number` };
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
    config.maxDisplayNameLen,
  );
  if (!displayName.success) return displayName;

  const data: CreateRoomDTO = { displayName: displayName.data };

  if (record.data.password !== undefined) {
    const password = validateString(record.data.password, "password", config.maxPasswordLen);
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

  const record = validateRecord(payload);
  if (!record.success) return record;

  const displayName = validateString(
    record.data.displayName,
    "displayName",
    config.maxDisplayNameLen,
  );
  if (!displayName.success) return displayName;

  const data: JoinRoomDTO = { roomId: room.data.roomId, displayName: displayName.data };

  if (record.data.password !== undefined) {
    const password = validateString(record.data.password, "password", config.maxPasswordLen);
    if (!password.success) return password;
    data.password = password.data;
  }

  return { success: true, data };
};

export const validateKickViewerDTO = (payload: unknown): ValidationResult<KickViewerDTO> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = validateRecord(payload);
  if (!record.success) return record;

  const targetSocketId = validateString(record.data.targetSocketId, "targetSocketId");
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

  const record = validateRecord(payload);
  if (!record.success) return record;

  const messageContent = validateString(
    record.data.messageContent,
    "messageContent",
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

  const record = validateRecord(payload);
  if (!record.success) return record;

  const remoteURL = validateString(record.data.remoteURL, "remoteURL", config.maxRemoteUrlLen);
  if (!remoteURL.success) return remoteURL;

  return { success: true, data: { roomId: room.data.roomId, remoteURL: remoteURL.data } };
};

export const validateGetPlaybackInfoDTO = (
  payload: unknown,
): ValidationResult<GetPlaybackInfoDTO> => validateRoomIdPayload<GetPlaybackInfoDTO>(payload);

const validatePlaybackTimePayload = <T extends { roomId: string; playbackTime: number }>(
  payload: unknown,
): ValidationResult<T> => {
  const room = validateRoomIdPayload<DestroyRoomDTO>(payload);
  if (!room.success) return room;

  const record = validateRecord(payload);
  if (!record.success) return record;

  const playbackTime = validateNumber(record.data.playbackTime, "playbackTime");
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
