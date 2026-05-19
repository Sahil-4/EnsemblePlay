export interface SessionRepository {
  map(socketId: string, roomId: string): void;
  getRoomId(socketId: string): string | undefined;
  delete(socketId: string): boolean;
}

class InMemorySessionRepository implements SessionRepository {
  private readonly socketIdToRoomId = new Map<string, string>();

  map(socketId: string, roomId: string): void {
    this.socketIdToRoomId.set(socketId, roomId);
  }

  getRoomId(socketId: string): string | undefined {
    return this.socketIdToRoomId.get(socketId);
  }

  delete(socketId: string): boolean {
    return this.socketIdToRoomId.delete(socketId);
  }
}

export const sessionRepository = new InMemorySessionRepository();
