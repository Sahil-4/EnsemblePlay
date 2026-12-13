import type Room from "../models/Room.js";
import type { RoomRepository } from "../repositories/room.repository.js";
import { roomRepository } from "../repositories/room.repository.js";

export type AdminRoomSummary = {
  roomId: string;
  expiresAt: number;
  hasPassword: boolean;
  host: { socketId: string; displayName: string; joinedAt: number };
  viewers: Array<{ socketId: string; displayName: string; joinedAt: number; isReady: boolean }>;
  playback: {
    sourceType: "remote" | "local";
    remoteURL: string | null;
    label: string | null;
    isPlaying: boolean;
    currentTime: number;
    lastSynced: number | null;
  };
};

class AdminService {
  constructor(private readonly rooms: RoomRepository) {}

  getRoomsSummary(): { totalRooms: number; totalViewers: number; rooms: AdminRoomSummary[] } {
    const rooms = this.rooms.getAll().map((r) => this.toRoomSummary(r));
    const totalViewers = rooms.reduce((sum, r) => sum + r.viewers.length, 0);
    return { totalRooms: rooms.length, totalViewers, rooms };
  }

  private toRoomSummary(room: Room): AdminRoomSummary {
    return {
      roomId: room.getRoomId(),
      expiresAt: room.getExpiresAt(),
      hasPassword: room.hasPassword(),
      host: {
        socketId: room.getHost().getSocketId(),
        displayName: room.getHost().getDisplayName(),
        joinedAt: room.getHost().getJoinedAt(),
      },
      viewers: room.getViewersList().map((v) => ({
        socketId: v.getSocketId(),
        displayName: v.getDisplayName(),
        joinedAt: v.getJoinedAt(),
        isReady: v.getIsReady(),
      })),
      playback: {
        sourceType: room.getPlaybackInfo().sourceType,
        remoteURL: room.getPlaybackInfo().getRemoteURL(),
        label: room.getPlaybackInfo().label,
        isPlaying: room.getPlaybackInfo().getIsPlaying(),
        currentTime: room.getPlaybackInfo().getCurrentTime(),
        lastSynced: room.getPlaybackInfo().getLastSynced(),
      },
    };
  }
}

export const adminService = new AdminService(roomRepository);
export default AdminService;
