import type Playback from "../models/Playback.js";
import type { VideoSource } from "../models/Playback.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";
import { SERVICE_ERROR, ServiceError } from "./errors.js";

class PlaybackService {
  constructor(private readonly rooms: RoomRepository) {}

  setVideoSource(roomId: string, source: VideoSource): VideoSource & { serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    const serverTime = Date.now();
    room.setPlaybackSource(source, serverTime);

    return { ...source, serverTime };
  }

  getPlaybackInfo(roomId: string): { playback: Playback } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    return { playback: room.getPlaybackInfo() };
  }

  play(roomId: string, playbackTime: number): { playbackTime: number; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "Room not found");
    }

    const serverTime = Date.now();
    room
      .setPlaybackIsPlaying(true)
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(serverTime);

    return { playbackTime, serverTime };
  }

  pause(roomId: string, playbackTime: number): { playbackTime: number; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    const serverTime = Date.now();
    room
      .setPlaybackIsPlaying(false)
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(serverTime);

    return { playbackTime, serverTime };
  }

  seek(roomId: string, playbackTime: number): { playbackTime: number; serverTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    const serverTime = Date.now();
    room.setPlaybackCurrentTime(playbackTime).setPlaybackLastSynced(serverTime);

    return { playbackTime, serverTime };
  }

  /** The clock every `serverTime` and `lastSynced` is stamped with, in ms. */
  getServerTime(): { serverTime: number } {
    return { serverTime: Date.now() };
  }
}

export const playbackService = new PlaybackService(roomRepository);
export default PlaybackService;
