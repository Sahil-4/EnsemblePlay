import RoomService from "../../src/services/room.service.js";
import type { RoomRepository } from "../../src/repositories/room.repository.js";
import type { SessionRepository } from "../../src/repositories/session.repository.js";
import { ServiceError } from "../../src/services/errors.js";
import Room from "../../src/models/Room.js";
import Viewer from "../../src/models/Viewer.js";

const makeRoomRepo = (): RoomRepository => {
  const store = new Map<string, Room>();
  return {
    save: (room) => {
      store.set(room.getRoomId(), room);
      return room;
    },
    get: (id) => store.get(id),
    delete: (id) => store.delete(id),
    getAll: () => [...store.values()],
  };
};

const makeSessionRepo = (): SessionRepository => {
  const store = new Map<string, string>();
  return {
    map: (socketId, roomId) => {
      store.set(socketId, roomId);
    },
    getRoomId: (socketId) => store.get(socketId),
    delete: (socketId) => store.delete(socketId),
  };
};

describe("RoomService", () => {
  let rooms: RoomRepository;
  let sessions: SessionRepository;
  let service: RoomService;

  beforeEach(() => {
    rooms = makeRoomRepo();
    sessions = makeSessionRepo();
    service = new RoomService(rooms, sessions);
  });

  describe("createRoom", () => {
    it("returns a host Viewer and a Room", () => {
      const result = service.createRoom("socket-1", "Alice");
      expect(result.host).toBeInstanceOf(Viewer);
      expect(result.room).toBeInstanceOf(Room);
    });

    it("host has the correct socketId and displayName", () => {
      const { host } = service.createRoom("socket-1", "Alice");
      expect(host.getSocketId()).toBe("socket-1");
      expect(host.getDisplayName()).toBe("Alice");
    });

    it("persists the room in the repository", () => {
      const { room } = service.createRoom("socket-1", "Alice");
      expect(rooms.get(room.getRoomId())).toBe(room);
    });

    it("maps the socket to the room in the session store", () => {
      const { room } = service.createRoom("socket-1", "Alice");
      expect(sessions.getRoomId("socket-1")).toBe(room.getRoomId());
    });

    it("adds the host as the first viewer in the room", () => {
      const { host, room } = service.createRoom("socket-1", "Alice");
      expect(room.getViewersList()).toContain(host);
    });
  });

  describe("destroyRoom", () => {
    it("removes the room from the repository", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const roomId = room.getRoomId();
      service.destroyRoom("host-socket", roomId);
      expect(rooms.get(roomId)).toBeUndefined();
    });

    it("returns the roomId", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const result = service.destroyRoom("host-socket", room.getRoomId());
      expect(result.roomId).toBe(room.getRoomId());
    });

    it("throws FORBIDDEN when a non-host tries to destroy the room", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      expect(() => service.destroyRoom("other-socket", room.getRoomId())).toThrow(ServiceError);
    });

    it("throws ROOM_NOT_FOUND for an unknown roomId", () => {
      expect(() => service.destroyRoom("host-socket", "bad-id")).toThrow(ServiceError);
    });

    it("clears sessions for all viewers when room is destroyed", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.destroyRoom("host-socket", room.getRoomId());
      expect(sessions.getRoomId("host-socket")).toBeUndefined();
      expect(sessions.getRoomId("viewer-socket")).toBeUndefined();
    });
  });

  describe("joinRoom", () => {
    it("adds the new viewer to the room", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(room.getViewersList()).toHaveLength(2);
    });

    it("returns alreadyJoined false for a new viewer", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const result = service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(result.alreadyJoined).toBe(false);
    });

    it("includes a viewer summary for a new viewer", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const result = service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(result.viewer?.viewerSocketId).toBe("viewer-socket");
      expect(result.viewer?.displayName).toBe("Bob");
    });

    it("returns alreadyJoined true when the socket is already in the room", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      const result = service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(result.alreadyJoined).toBe(true);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.joinRoom("viewer-socket", "Bob", "bad-id")).toThrow(ServiceError);
    });

    it("maps the new viewer's session", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(sessions.getRoomId("viewer-socket")).toBe(room.getRoomId());
    });
  });

  describe("leaveRoom", () => {
    it("removes the viewer from the room", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.leaveRoom("viewer-socket", room.getRoomId());
      const socketIds = room.getViewersList().map((v) => v.getSocketId());
      expect(socketIds).not.toContain("viewer-socket");
    });

    it("deletes the viewer's session", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.leaveRoom("viewer-socket", room.getRoomId());
      expect(sessions.getRoomId("viewer-socket")).toBeUndefined();
    });

    it("returns viewerLeft with roomId and viewerSocketId for a non-host", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      const result = service.leaveRoom("viewer-socket", room.getRoomId());
      expect(result.type).toBe("viewerLeft");
      if (result.type === "viewerLeft") {
        expect(result.roomId).toBe(room.getRoomId());
        expect(result.viewerSocketId).toBe("viewer-socket");
      }
    });

    it("returns roomDestroyed when the host leaves and was the only member", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const result = service.leaveRoom("host-socket", room.getRoomId());
      expect(result.type).toBe("roomDestroyed");
      expect(rooms.get(room.getRoomId())).toBeUndefined();
    });

    it("returns hostTransferred and promotes next viewer when host leaves with others present", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      const result = service.leaveRoom("host-socket", room.getRoomId());
      expect(result.type).toBe("hostTransferred");
      expect(room.getHost().getSocketId()).toBe("viewer-socket");
      expect(rooms.get(room.getRoomId())).toBeDefined();
      expect(sessions.getRoomId("host-socket")).toBeUndefined();
    });
  });

  describe("setViewerReady", () => {
    it("updates the viewer's ready state", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.setViewerReady("viewer-socket", room.getRoomId(), true);
      const viewer = room.getViewersList().find((v) => v.getSocketId() === "viewer-socket");
      expect(viewer?.getIsReady()).toBe(true);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.setViewerReady("viewer-socket", "bad-id", true)).toThrow(ServiceError);
    });
  });

  describe("handleDisconnect", () => {
    it("returns type none for an unknown socket", () => {
      const result = service.handleDisconnect("unknown-socket");
      expect(result.type).toBe("none");
    });

    it("returns type roomDestroyed when the host disconnects", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const result = service.handleDisconnect("host-socket");
      expect(result.type).toBe("roomDestroyed");
      if (result.type === "roomDestroyed") {
        expect(result.roomId).toBe(room.getRoomId());
      }
    });

    it("destroys the room and clears all sessions when the host is the only member", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.handleDisconnect("host-socket");
      expect(rooms.get(room.getRoomId())).toBeUndefined();
      expect(sessions.getRoomId("host-socket")).toBeUndefined();
    });

    it("transfers host to first remaining viewer instead of destroying when others are present", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      const result = service.handleDisconnect("host-socket");
      expect(result.type).toBe("hostTransferred");
      expect(rooms.get(room.getRoomId())).toBeDefined();
      expect(sessions.getRoomId("viewer-socket")).toBeDefined();
      expect(sessions.getRoomId("host-socket")).toBeUndefined();
      expect(room.getHost().getSocketId()).toBe("viewer-socket");
    });

    it("returns type viewerLeft when a non-host viewer disconnects", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      const result = service.handleDisconnect("viewer-socket");
      expect(result.type).toBe("viewerLeft");
      if (result.type === "viewerLeft") {
        expect(result.viewerSocketId).toBe("viewer-socket");
        expect(result.roomId).toBe(room.getRoomId());
      }
    });

    it("removes the viewer from the room when a non-host disconnects", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.handleDisconnect("viewer-socket");
      const socketIds = room.getViewersList().map((v) => v.getSocketId());
      expect(socketIds).not.toContain("viewer-socket");
    });

    it("returns type none when the session points to a non-existent room", () => {
      sessions.map("orphan-socket", "non-existent-room");
      const result = service.handleDisconnect("orphan-socket");
      expect(result.type).toBe("none");
    });
  });

  describe("kickViewer", () => {
    it("removes the target viewer from the room", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.kickViewer("host-socket", "viewer-socket", room.getRoomId());
      const ids = room.getViewersList().map((v) => v.getSocketId());
      expect(ids).not.toContain("viewer-socket");
    });

    it("deletes the kicked viewer's session", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      service.kickViewer("host-socket", "viewer-socket", room.getRoomId());
      expect(sessions.getRoomId("viewer-socket")).toBeUndefined();
    });

    it("returns roomId and viewerSocketId", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      const result = service.kickViewer("host-socket", "viewer-socket", room.getRoomId());
      expect(result.roomId).toBe(room.getRoomId());
      expect(result.viewerSocketId).toBe("viewer-socket");
    });

    it("throws FORBIDDEN when a non-host tries to kick", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(() => service.kickViewer("viewer-socket", "host-socket", room.getRoomId())).toThrow(
        ServiceError,
      );
    });

    it("throws FORBIDDEN when host tries to kick themselves", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      expect(() => service.kickViewer("host-socket", "host-socket", room.getRoomId())).toThrow(
        ServiceError,
      );
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.kickViewer("host-socket", "viewer-socket", "bad-id")).toThrow(
        ServiceError,
      );
    });
  });

  describe("password protected rooms", () => {
    it("allows joining a room with no password without providing one", () => {
      const { room } = service.createRoom("host-socket", "Alice");
      const result = service.joinRoom("viewer-socket", "Bob", room.getRoomId());
      expect(result.alreadyJoined).toBe(false);
    });

    it("allows joining a password-protected room with the correct password", () => {
      const { room } = service.createRoom("host-socket", "Alice", "secret");
      const result = service.joinRoom("viewer-socket", "Bob", room.getRoomId(), "secret");
      expect(result.alreadyJoined).toBe(false);
    });

    it("throws WRONG_PASSWORD when joining with a wrong password", () => {
      const { room } = service.createRoom("host-socket", "Alice", "secret");
      expect(() => service.joinRoom("viewer-socket", "Bob", room.getRoomId(), "wrong")).toThrow(
        ServiceError,
      );
    });

    it("throws WRONG_PASSWORD when joining with no password on a protected room", () => {
      const { room } = service.createRoom("host-socket", "Alice", "secret");
      expect(() => service.joinRoom("viewer-socket", "Bob", room.getRoomId())).toThrow(
        ServiceError,
      );
    });
  });
});
