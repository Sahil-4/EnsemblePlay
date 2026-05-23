import type Playback from "../models/Playback.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";
import { SERVICE_ERROR, ServiceError } from "./errors.js";

class PlaybackService {
  constructor(private readonly rooms: RoomRepository) {}

  setVideoSource(roomId: string, remoteURL: string): { remoteURL: string; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    room.setPlaybackRemoteURL(remoteURL);

    return { remoteURL, serverTime: Date.now() };
  }

  getPlaybackInfo(roomId: string): { playback: Playback } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    return { playback: room.getPlaybackInfo() };
  }

  play(
    roomId: string,
    playbackTime: number,
    socketId: string,
  ): { playbackTime: number; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "Room not found");
    }

    if (room.getHost().getSocketId() !== socketId) {
      throw new ServiceError(SERVICE_ERROR.FORBIDDEN, "only the host can control playback");
    }

    const serverTime = Date.now();
    room
      .setPlaybackIsPlaying(true)
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(new Date(serverTime).toUTCString());

    return { playbackTime, serverTime };
  }

  pause(
    roomId: string,
    playbackTime: number,
    socketId: string,
  ): { playbackTime: number; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    if (room.getHost().getSocketId() !== socketId) {
      throw new ServiceError(SERVICE_ERROR.FORBIDDEN, "only the host can control playback");
    }

    const serverTime = Date.now();
    room
      .setPlaybackIsPlaying(false)
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(new Date(serverTime).toUTCString());

    return { playbackTime, serverTime };
  }

  seek(
    roomId: string,
    playbackTime: number,
    socketId: string,
  ): { playbackTime: number; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    if (room.getHost().getSocketId() !== socketId) {
      throw new ServiceError(SERVICE_ERROR.FORBIDDEN, "only the host can control playback");
    }

    const serverTime = Date.now();
    room
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(new Date(serverTime).toUTCString());

    return { playbackTime, serverTime };
  }
}

export const playbackService = new PlaybackService(roomRepository);
export default PlaybackService;
