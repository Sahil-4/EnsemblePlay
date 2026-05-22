import MessageService from "../../src/services/message.service.js";
import type { RoomRepository } from "../../src/repositories/room.repository.js";
import { ServiceError } from "../../src/services/errors.js";
import Message from "../../src/models/Message.js";
import Room from "../../src/models/Room.js";
import Viewer from "../../src/models/Viewer.js";

describe("MessageService", () => {
  const HOST_SOCKET = "host-socket";

  let roomRepo: RoomRepository;
  let service: MessageService;
  let room: Room;

  beforeEach(() => {
    const store = new Map<string, Room>();
    roomRepo = {
      save: (r) => {
        store.set(r.getRoomId(), r);
        return r;
      },
      get: (id) => store.get(id),
      delete: (id) => store.delete(id),
      getAll: () => [...store.values()],
    };
    service = new MessageService(roomRepo);

    const host = new Viewer(HOST_SOCKET, new Date().toUTCString(), "Alice");
    room = new Room(host);
    room.addViewer(host);
    roomRepo.save(room);
  });

  it("creates a Message instance and saves it to the room", () => {
    const result = service.sendMessage(room.getRoomId(), HOST_SOCKET, "hello");
    expect(result.message).toBeInstanceOf(Message);
    expect(room.getMessagesList()).toContain(result.message);
  });

  it("message carries the correct content and sender info", () => {
    const { message } = service.sendMessage(room.getRoomId(), HOST_SOCKET, "world");
    expect(message.getContent()).toBe("world");
    expect(message.getViewerSocketId()).toBe(HOST_SOCKET);
    expect(message.getViewerDisplayName()).toBe("Alice");
  });

  it("throws ROOM_NOT_FOUND for an unknown roomId", () => {
    expect(() => service.sendMessage("bad-room", HOST_SOCKET, "hi")).toThrow(ServiceError);
  });

  it("throws VIEWER_NOT_FOUND for a socket not in the room", () => {
    expect(() => service.sendMessage(room.getRoomId(), "stranger-socket", "hi")).toThrow(
      ServiceError,
    );
  });

  it("accumulates multiple messages in the room", () => {
    service.sendMessage(room.getRoomId(), HOST_SOCKET, "first");
    service.sendMessage(room.getRoomId(), HOST_SOCKET, "second");
    expect(room.getMessagesList()).toHaveLength(2);
  });
});
