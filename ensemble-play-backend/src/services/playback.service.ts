import type Playback from "../models/Playback.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";
import { SERVICE_ERROR, ServiceError } from "./errors.js";

class PlaybackService {
  constructor(private readonly rooms: RoomRepository) {}

  setVideoSource(roomId: string, remoteURL: string): { remoteURL: string } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    room.setPlaybackRemoteURL(remoteURL);

    return { remoteURL };
  }

  getPlaybackInfo(roomId: string): { playback: Playback } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    return { playback: room.getPlaybackInfo() };
  }

  play(roomId: string, playbackTime: number): { playbackTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "Room not found");
    }

    room
      .setPlaybackIsPlaying(true)
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(new Date().toUTCString());

    return { playbackTime };
  }

  pause(roomId: string, playbackTime: number): { playbackTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    room
      .setPlaybackIsPlaying(false)
      .setPlaybackCurrentTime(playbackTime)
      .setPlaybackLastSynced(new Date().toUTCString());

    return { playbackTime };
  }

  seek(roomId: string, playbackTime: number): { playbackTime: number } {
    const room = this.rooms.get(roomId);
    if (!room) {
      throw new ServiceError(SERVICE_ERROR.ROOM_NOT_FOUND, "room not found");
    }

    room.setPlaybackCurrentTime(playbackTime).setPlaybackLastSynced(new Date().toUTCString());

    return { playbackTime };
  }
}

export const playbackService = new PlaybackService(roomRepository);
export default PlaybackService;
