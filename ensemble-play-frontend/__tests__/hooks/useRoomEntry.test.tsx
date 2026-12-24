import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useRoomEntry } from "../../src/hooks/useRoomEntry.ts";
import { useRoomSocket } from "../../src/hooks/useRoomSocket.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";
import type { RoomData } from "../../src/types/socket.types.ts";

type Listener = (payload: unknown) => void;
const mockListeners = new Map<string, Set<Listener>>();
const mockSocket = {
  id: "me",
  connected: true,
  on: jest.fn((event: string, listener: Listener) => {
    mockListeners.set(event, (mockListeners.get(event) ?? new Set()).add(listener));
  }),
  off: jest.fn((event: string, listener: Listener) => mockListeners.get(event)?.delete(listener)),
  emit: jest.fn(),
};
jest.mock("../../src/hooks/useSocket.ts", () => ({ useSocket: () => mockSocket }));

let mockSavedName: string | null = "Alex";
jest.mock("../../src/lib/profileStorage.ts", () => ({
  getPersistedDisplayName: async () => mockSavedName,
}));

const mockAddRecentRoom = jest.fn();
jest.mock("../../src/lib/recentRoomsStorage.ts", () => ({
  addRecentRoom: (roomId: string) => mockAddRecentRoom(roomId),
}));

const reply = (event: string, payload: unknown = {}) =>
  act(async () => [...(mockListeners.get(event) ?? [])].forEach((listener) => listener(payload)));

const makeRoom = (id: string): RoomData => {
  const me = { socketId: "me", joinedAt: 1, isReady: false, displayName: "Alex" };
  return {
    _id: id,
    host: { ...me, socketId: "host" },
    expiresAt: 0,
    hasPassword: false,
    playbackInfo: { remoteURL: null, currentTime: 0, isPlaying: false, lastUpdated: 0 },
    viewers: [me],
    messages: [],
  } as unknown as RoomData;
};
const holdRoom = (id: string) => useRoomStore.getState().setRoom(makeRoom(id), "Alex", false);

const onBlocked = jest.fn();
const render = (entered?: boolean) =>
  renderHook(() => {
    useRoomSocket("NEWROOM1");
    useRoomEntry({ roomId: "NEWROOM1", entered }, onBlocked);
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  mockSocket.connected = true;
  mockSavedName = "Alex";
  useRoomStore.getState().clearRoom();
  useRoomStore.getState().clearEndedReason();
});

afterEach(async () => {
  await cleanup();
});

describe("useRoomEntry", () => {
  it("joins with the saved name when a link opened the room", async () => {
    await render();
    expect(mockSocket.emit.mock.calls).toEqual([
      ["join-room", { roomId: "NEWROOM1", displayName: "Alex" }],
    ]);

    await reply("room-join-success", { data: { room: makeRoom("NEWROOM1") } });
    expect(useRoomStore.getState().roomId).toBe("NEWROOM1");
    expect(onBlocked).not.toHaveBeenCalled();
  });

  it("adds the room to recent rooms only once the join succeeded", async () => {
    await render();
    expect(mockAddRecentRoom).not.toHaveBeenCalled();

    await reply("room-join-success", { data: { room: makeRoom("NEWROOM1") } });
    expect(mockAddRecentRoom.mock.calls).toEqual([["NEWROOM1"]]);
  });

  it("waits for the connection on a cold start", async () => {
    mockSocket.connected = false;
    await render();
    expect(mockSocket.emit).not.toHaveBeenCalled();

    mockSocket.connected = true;
    await reply("connect");
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
  });

  it("hands over to Join without a saved name", async () => {
    mockSavedName = null;
    await render();
    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(onBlocked).toHaveBeenCalledWith();
    expect(mockAddRecentRoom).not.toHaveBeenCalled();
  });

  it.each([
    ["WRONG_PASSWORD", true],
    ["ROOM_NOT_FOUND", false],
  ])("hands over to Join on %s and leaves no error to toast", async (code, needsPassword) => {
    await render();
    await reply("room-join-failed", { code, error: "Nope" });

    expect(onBlocked).toHaveBeenCalledTimes(1);
    expect(onBlocked).toHaveBeenCalledWith(expect.objectContaining({ needsPassword }));
    expect(useRoomStore.getState().error).toBeNull();
    expect(mockAddRecentRoom).not.toHaveBeenCalled();
  });

  it("does not join again when Join or Pick a video already did", async () => {
    holdRoom("NEWROOM1");
    await render(true);
    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(mockAddRecentRoom).not.toHaveBeenCalled();
    expect(useRoomStore.getState().roomId).toBe("NEWROOM1");
  });

  it("leaves the room it was in before it joins the one from the link", async () => {
    holdRoom("OLDROOM1");
    await render();
    expect(mockSocket.emit.mock.calls).toEqual([
      ["leave-room", { roomId: "OLDROOM1" }],
      ["join-room", { roomId: "NEWROOM1", displayName: "Alex" }],
    ]);
  });

  it("does not join again after a lost connection: the ended card explains it", async () => {
    await render();
    await reply("room-join-success", { data: { room: makeRoom("NEWROOM1") } });
    mockSocket.emit.mockClear();

    mockSocket.connected = false;
    await reply("disconnect");
    mockSocket.connected = true;
    mockSocket.id = "me-again";
    await reply("connect");
    mockSocket.id = "me";

    expect(useRoomStore.getState().endedReason).toBe("connection-lost");
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("ignores how an earlier room ended", async () => {
    useRoomStore.getState().setEndedReason("kicked");
    await render();
    expect(useRoomStore.getState().endedReason).toBeNull();
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
  });

  it("clears the room on the way out", async () => {
    holdRoom("NEWROOM1");
    const { unmount } = await render(true);
    await unmount();
    expect(useRoomStore.getState().roomId).toBeNull();
  });
});
