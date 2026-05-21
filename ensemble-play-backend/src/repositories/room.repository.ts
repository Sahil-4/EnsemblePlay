import type Room from "../models/Room.js";

export interface RoomRepository {
  save(room: Room): Room;
  get(roomId: string): Room | undefined;
  delete(roomId: string): boolean;
  getAll(): Room[];
}

class InMemoryRoomRepository implements RoomRepository {
  private readonly rooms = new Map<string, Room>();

  save(room: Room): Room {
    this.rooms.set(room.getRoomId(), room);
    return room;
  }

  get(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  delete(roomId: string): boolean {
    return this.rooms.delete(roomId);
  }

  getAll(): Room[] {
    return Array.from(this.rooms.values());
  }
}

export const roomRepository = new InMemoryRoomRepository();
