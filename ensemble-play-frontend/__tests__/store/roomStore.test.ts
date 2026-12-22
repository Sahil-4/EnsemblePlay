import { useRoomStore } from "../../src/store/roomStore.ts";
import type { MessageData, RoomData, ViewerData } from "../../src/types/socket.types.ts";

const mockViewer = (socketId: string, displayName: string, isReady = false): ViewerData => ({
  socketId,
  displayName,
  joinedAt: 1000,
  isReady,
});

const mockMessage = (id: string, content: string): MessageData => ({
  id,
  timestamp: 2000,
  viewerSocketId: "socket-1",
  viewerDisplayName: "Alice",
  content,
});

const mockRoom = (): RoomData => ({
  _id: "room-abc",
  host: mockViewer("host-socket", "Alice"),
  expiresAt: 9999999,
  hasPassword: false,
  playbackInfo: { remoteURL: null, isPlaying: false, currentTime: 0, lastSynced: null },
  viewers: [mockViewer("socket-2", "Bob")],
  messages: [mockMessage("msg-1", "hello")],
});

beforeEach(() => {
  useRoomStore.getState().clearRoom();
});

describe("roomStore — initial state", () => {
  it("starts with all fields at their defaults", () => {
    const state = useRoomStore.getState();
    expect(state.roomId).toBeNull();
    expect(state.displayName).toBeNull();
    expect(state.isHost).toBe(false);
    expect(state.host).toBeNull();
    expect(state.viewers).toEqual([]);
    expect(state.messages).toEqual([]);
    expect(state.error).toBeNull();
    expect(state.expiresAt).toBeNull();
    expect(state.hasPassword).toBe(false);
  });
});

describe("roomStore — setRoom", () => {
  it("clears why an earlier room ended", () => {
    useRoomStore.getState().setEndedReason("connection-lost");
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    expect(useRoomStore.getState().endedReason).toBeNull();
  });

  it("populates all fields from RoomData", () => {
    const room = mockRoom();
    useRoomStore.getState().setRoom(room, "Alice", true);
    const state = useRoomStore.getState();

    expect(state.roomId).toBe("room-abc");
    expect(state.displayName).toBe("Alice");
    expect(state.isHost).toBe(true);
    expect(state.host).toEqual(room.host);
    expect(state.viewers).toEqual(room.viewers);
    expect(state.messages).toEqual(room.messages);
    expect(state.expiresAt).toBe(9999999);
    expect(state.hasPassword).toBe(false);
    expect(state.error).toBeNull();
  });

  it("sets isHost to false for a joining viewer", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Bob", false);
    expect(useRoomStore.getState().isHost).toBe(false);
  });

  it("sets hasPassword to true when room has a password", () => {
    const room = mockRoom();
    room.hasPassword = true;
    useRoomStore.getState().setRoom(room, "Alice", true);
    expect(useRoomStore.getState().hasPassword).toBe(true);
  });

  it("handles a room with empty viewers and messages arrays", () => {
    const room = mockRoom();
    room.viewers = [];
    room.messages = [];
    useRoomStore.getState().setRoom(room, "Alice", true);
    expect(useRoomStore.getState().viewers).toEqual([]);
    expect(useRoomStore.getState().messages).toEqual([]);
  });

  it("fully replaces previous room state when called a second time", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);

    const newRoom: RoomData = {
      _id: "room-xyz",
      host: mockViewer("new-host", "Dave"),
      expiresAt: 1111111,
      hasPassword: true,
      playbackInfo: {
        remoteURL: "http://video.url",
        isPlaying: true,
        currentTime: 42,
        lastSynced: 100,
      },
      viewers: [],
      messages: [],
    };
    useRoomStore.getState().setRoom(newRoom, "Dave", true);

    const state = useRoomStore.getState();
    expect(state.roomId).toBe("room-xyz");
    expect(state.host?.socketId).toBe("new-host");
    expect(state.expiresAt).toBe(1111111);
    expect(state.hasPassword).toBe(true);
    expect(state.viewers).toEqual([]);
    expect(state.messages).toEqual([]);
  });

  it("clears any previous error when room is set", () => {
    useRoomStore.getState().setError("previous error");
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    expect(useRoomStore.getState().error).toBeNull();
  });
});

describe("roomStore — setLocalDisplayName", () => {
  it("sets displayName directly, independent of setRoom", () => {
    useRoomStore.getState().setLocalDisplayName("Jordan");
    expect(useRoomStore.getState().displayName).toBe("Jordan");
  });

  it("overwrites a previously set displayName", () => {
    useRoomStore.getState().setLocalDisplayName("Jordan");
    useRoomStore.getState().setLocalDisplayName("Alex");
    expect(useRoomStore.getState().displayName).toBe("Alex");
  });

  it("does not affect any other field", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    useRoomStore.getState().setLocalDisplayName("Bob");

    const state = useRoomStore.getState();
    expect(state.displayName).toBe("Bob");
    expect(state.roomId).toBe("room-abc");
    expect(state.isHost).toBe(true);
  });
});

describe("roomStore — viewer actions", () => {
  it("addViewer appends to the viewers list", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    const newViewer = mockViewer("socket-3", "Carol");
    useRoomStore.getState().addViewer(newViewer);

    const { viewers } = useRoomStore.getState();
    expect(viewers).toHaveLength(2);
    expect(viewers[1]).toEqual(newViewer);
  });

  it("addViewer works on an empty viewers list", () => {
    const viewer = mockViewer("socket-1", "Alice");
    useRoomStore.getState().addViewer(viewer);

    expect(useRoomStore.getState().viewers).toHaveLength(1);
    expect(useRoomStore.getState().viewers[0]).toEqual(viewer);
  });

  it("addViewer adds a duplicate socketId without deduplication", () => {
    const viewer = mockViewer("socket-1", "Alice");
    useRoomStore.getState().addViewer(viewer);
    useRoomStore.getState().addViewer(viewer);

    // store does not deduplicate — server is responsible for not sending duplicates
    expect(useRoomStore.getState().viewers).toHaveLength(2);
  });

  it("removeViewer removes only the viewer with the matching socketId", () => {
    const room = mockRoom();
    room.viewers = [mockViewer("socket-2", "Bob"), mockViewer("socket-3", "Carol")];
    useRoomStore.getState().setRoom(room, "Alice", true);
    useRoomStore.getState().removeViewer("socket-2");

    const { viewers } = useRoomStore.getState();
    expect(viewers).toHaveLength(1);
    expect(viewers[0].socketId).toBe("socket-3");
  });

  it("removeViewer leaves an empty array when the last viewer is removed", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    useRoomStore.getState().removeViewer("socket-2");

    expect(useRoomStore.getState().viewers).toEqual([]);
  });

  it("removeViewer is a no-op if socketId does not exist", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    useRoomStore.getState().removeViewer("nonexistent");

    expect(useRoomStore.getState().viewers).toHaveLength(1);
  });

  it("removeViewer removes all entries when duplicates share the same socketId", () => {
    // addViewer does not deduplicate, so duplicates are possible;
    // removeViewer uses filter which removes every matching entry
    const viewer = mockViewer("socket-dup", "Eve");
    useRoomStore.getState().addViewer(viewer);
    useRoomStore.getState().addViewer(viewer);
    expect(useRoomStore.getState().viewers).toHaveLength(2);

    useRoomStore.getState().removeViewer("socket-dup");

    expect(useRoomStore.getState().viewers).toEqual([]);
  });

  it("setViewerReady sets isReady true for the matching viewer only", () => {
    const room = mockRoom();
    room.viewers = [mockViewer("socket-2", "Bob", false), mockViewer("socket-3", "Carol", false)];
    useRoomStore.getState().setRoom(room, "Alice", true);

    useRoomStore.getState().setViewerReady("socket-2", true);

    const { viewers } = useRoomStore.getState();
    expect(viewers.find((v) => v.socketId === "socket-2")?.isReady).toBe(true);
    expect(viewers.find((v) => v.socketId === "socket-3")?.isReady).toBe(false);
  });

  it("setViewerReady sets isReady false", () => {
    const room = mockRoom();
    room.viewers = [mockViewer("socket-2", "Bob", true)];
    useRoomStore.getState().setRoom(room, "Alice", true);

    useRoomStore.getState().setViewerReady("socket-2", false);

    expect(useRoomStore.getState().viewers[0].isReady).toBe(false);
  });

  it("setViewerReady is idempotent when setting true on an already-ready viewer", () => {
    const room = mockRoom();
    room.viewers = [mockViewer("socket-2", "Bob", true)];
    useRoomStore.getState().setRoom(room, "Alice", true);

    useRoomStore.getState().setViewerReady("socket-2", true);

    expect(useRoomStore.getState().viewers[0].isReady).toBe(true);
  });

  it("setViewerReady is idempotent when setting false on an already-unready viewer", () => {
    const room = mockRoom();
    room.viewers = [mockViewer("socket-2", "Bob", false)];
    useRoomStore.getState().setRoom(room, "Alice", true);

    useRoomStore.getState().setViewerReady("socket-2", false);

    expect(useRoomStore.getState().viewers[0].isReady).toBe(false);
  });

  it("setViewerReady preserves all other viewer fields after the spread", () => {
    const original = { socketId: "socket-2", displayName: "Bob", joinedAt: 9876, isReady: false };
    const room = mockRoom();
    room.viewers = [original];
    useRoomStore.getState().setRoom(room, "Alice", true);

    useRoomStore.getState().setViewerReady("socket-2", true);

    const updated = useRoomStore.getState().viewers[0];
    expect(updated.socketId).toBe("socket-2");
    expect(updated.displayName).toBe("Bob");
    expect(updated.joinedAt).toBe(9876);
    expect(updated.isReady).toBe(true);
  });

  it("setViewerReady is a no-op if socketId is not in the viewers list", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    const before = useRoomStore.getState().viewers;
    useRoomStore.getState().setViewerReady("nonexistent", true);

    expect(useRoomStore.getState().viewers).toEqual(before);
  });
});

describe("roomStore — setHost", () => {
  it("replaces the host field", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", false);
    const newHost = mockViewer("new-host-socket", "Dave");
    useRoomStore.getState().setHost(newHost);

    expect(useRoomStore.getState().host).toEqual(newHost);
  });

  it("sets host from null (initial state, no setRoom called)", () => {
    const host = mockViewer("host-socket", "Alice");
    useRoomStore.getState().setHost(host);

    expect(useRoomStore.getState().host).toEqual(host);
  });
});

describe("roomStore — message actions", () => {
  it("addMessage appends to the messages list", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    const newMessage = mockMessage("msg-2", "world");
    useRoomStore.getState().addMessage(newMessage);

    const { messages } = useRoomStore.getState();
    expect(messages).toHaveLength(2);
    expect(messages[1]).toEqual(newMessage);
  });

  it("addMessage works on an empty messages list", () => {
    const msg = mockMessage("msg-1", "first");
    useRoomStore.getState().addMessage(msg);

    expect(useRoomStore.getState().messages).toHaveLength(1);
    expect(useRoomStore.getState().messages[0]).toEqual(msg);
  });

  it("addMessage appends a duplicate message id without deduplication", () => {
    const msg = mockMessage("msg-1", "hello");
    useRoomStore.getState().addMessage(msg);
    useRoomStore.getState().addMessage(msg);

    // store does not deduplicate — server is responsible for not sending duplicates
    expect(useRoomStore.getState().messages).toHaveLength(2);
  });

  it("addMessage preserves insertion order across multiple calls", () => {
    const first = mockMessage("msg-1", "first");
    const second = mockMessage("msg-2", "second");
    const third = mockMessage("msg-3", "third");
    useRoomStore.getState().addMessage(first);
    useRoomStore.getState().addMessage(second);
    useRoomStore.getState().addMessage(third);

    const { messages } = useRoomStore.getState();
    expect(messages[0].id).toBe("msg-1");
    expect(messages[1].id).toBe("msg-2");
    expect(messages[2].id).toBe("msg-3");
  });
});

describe("roomStore — error actions", () => {
  it("setError sets the error field", () => {
    useRoomStore.getState().setError("something went wrong");
    expect(useRoomStore.getState().error).toBe("something went wrong");
  });

  it("setError overwrites a previous error", () => {
    useRoomStore.getState().setError("first error");
    useRoomStore.getState().setError("second error");
    expect(useRoomStore.getState().error).toBe("second error");
  });

  it("clearError resets error to null", () => {
    useRoomStore.getState().setError("oops");
    useRoomStore.getState().clearError();
    expect(useRoomStore.getState().error).toBeNull();
  });

  it("clearError is safe to call when error is already null", () => {
    expect(() => useRoomStore.getState().clearError()).not.toThrow();
    expect(useRoomStore.getState().error).toBeNull();
  });
});

describe("roomStore — clearRoom", () => {
  it("resets all fields to initial state", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    useRoomStore.getState().setError("some error");
    useRoomStore.getState().clearRoom();

    const state = useRoomStore.getState();
    expect(state.roomId).toBeNull();
    expect(state.displayName).toBeNull();
    expect(state.isHost).toBe(false);
    expect(state.host).toBeNull();
    expect(state.viewers).toEqual([]);
    expect(state.messages).toEqual([]);
    expect(state.error).toBeNull();
    expect(state.expiresAt).toBeNull();
    expect(state.hasPassword).toBe(false);
  });

  it("also resets viewers and messages added after setRoom", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    useRoomStore.getState().addViewer(mockViewer("socket-3", "Carol"));
    useRoomStore.getState().addMessage(mockMessage("msg-2", "hi"));
    useRoomStore.getState().clearRoom();

    expect(useRoomStore.getState().viewers).toEqual([]);
    expect(useRoomStore.getState().messages).toEqual([]);
  });

  it("is idempotent — calling twice leaves state at initial", () => {
    useRoomStore.getState().setRoom(mockRoom(), "Alice", true);
    useRoomStore.getState().clearRoom();
    useRoomStore.getState().clearRoom();

    expect(useRoomStore.getState().roomId).toBeNull();
    expect(useRoomStore.getState().viewers).toEqual([]);
  });
});
