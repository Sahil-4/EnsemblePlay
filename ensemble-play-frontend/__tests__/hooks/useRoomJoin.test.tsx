import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useRoomJoin, type JoinFailure } from "../../src/hooks/useRoomJoin.ts";
import { useRoomSocket } from "../../src/hooks/useRoomSocket.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";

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

const reply = (event: string, payload: unknown = {}) =>
  act(async () => [...(mockListeners.get(event) ?? [])].forEach((listener) => listener(payload)));
const listenerCount = () =>
  [...mockListeners.values()].reduce((total, listeners) => total + listeners.size, 0);

const REQUEST = { roomId: "ABCD1234", displayName: "Alex" };
const NEEDS_PASSWORD = { message: "This room needs a password", needsPassword: true };

const onJoined = jest.fn();
const render = (failure?: JoinFailure) => renderHook(() => useRoomJoin(onJoined, failure));

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  mockSocket.connected = true;
  useRoomStore.getState().clearRoom();
});

afterEach(async () => {
  await cleanup();
});

describe("useRoomJoin", () => {
  it("asks once, waits, and reports the room when the server lets us in", async () => {
    const { result } = await render();
    await act(async () => {
      result.current.join(REQUEST);
      result.current.join(REQUEST);
    });

    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
    expect(mockSocket.emit).toHaveBeenCalledWith("join-room", REQUEST);
    expect(useRoomStore.getState().displayName).toBe("Alex");
    expect(result.current.joining).toBe(true);
    expect(onJoined).not.toHaveBeenCalled();

    await reply("room-join-success");
    expect(onJoined).toHaveBeenCalledWith("ABCD1234");
    expect(result.current.joining).toBe(false);
    expect(listenerCount()).toBe(0);
  });

  it("asks for a password by the server's code, then says when it is wrong", async () => {
    const { result } = await render();
    await act(async () => result.current.join(REQUEST));
    await reply("room-join-failed", { code: "WRONG_PASSWORD", error: "some other text" });

    expect(result.current.failure).toEqual(NEEDS_PASSWORD);
    expect(result.current.needsPassword).toBe(true);

    await act(async () => result.current.join({ ...REQUEST, password: "nope" }));
    expect(mockSocket.emit).toHaveBeenLastCalledWith("join-room", { ...REQUEST, password: "nope" });
    // The field must not vanish while the new try is on its way.
    expect(result.current.needsPassword).toBe(true);
    expect(result.current.failure).toBeNull();

    await reply("room-join-failed", { code: "WRONG_PASSWORD" });
    expect(result.current.failure?.message).toBe("Wrong password. Try again.");
    expect(result.current.joining).toBe(false);
    expect(listenerCount()).toBe(0);
  });

  it("forgets the password question when the code changes", async () => {
    const { result } = await render(NEEDS_PASSWORD);
    expect(result.current.needsPassword).toBe(true);
    expect(result.current.failure).toEqual(NEEDS_PASSWORD);

    await act(async () => result.current.reset());
    expect(result.current.needsPassword).toBe(false);
    expect(result.current.failure).toBeNull();
  });

  it.each([
    ["room-join-failed", { code: "ROOM_NOT_FOUND" }, "No room with this code. It may have ended."],
    ["room-join-failed", {}, "Couldn't join the room"],
    ["error", { error: "Too many requests" }, "Too many requests"],
    ["disconnect", {}, "Connection lost. Try again."],
  ])("on %s %j it frees the button and says why", async (event, payload, message) => {
    const { result } = await render();
    await act(async () => result.current.join(REQUEST));
    await reply(event, payload);

    expect(result.current.failure).toEqual({ message, needsPassword: false });
    expect(result.current.joining).toBe(false);
    expect(onJoined).not.toHaveBeenCalled();
    expect(listenerCount()).toBe(0);
  });

  it("keeps the password field when the connection drops during a password try", async () => {
    const { result } = await render(NEEDS_PASSWORD);
    await act(async () => result.current.join({ ...REQUEST, password: "secret" }));
    await reply("disconnect");
    expect(result.current.needsPassword).toBe(true);
  });

  it("sends nothing while offline, where the emit would be buffered", async () => {
    mockSocket.connected = false;
    const { result } = await render();
    await act(async () => result.current.join(REQUEST));

    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(result.current.joining).toBe(false);
    expect(listenerCount()).toBe(0);
  });

  it("stops listening on unmount", async () => {
    const { result, unmount } = await render();
    await act(async () => result.current.join(REQUEST));
    expect(listenerCount()).toBeGreaterThan(0);

    await unmount();
    expect(listenerCount()).toBe(0);
  });

  it.each(["room-join-failed", "error"])(
    "leaves no %s behind in the store, where Room would toast it later",
    async (event) => {
      // The real order: Home's `useRoomSocket` listens first and stores the error.
      const { result } = await renderHook(() => {
        useRoomSocket(null);
        return useRoomJoin(onJoined);
      });
      await act(async () => result.current.join(REQUEST));
      await reply(event, { error: "Nope", code: "WRONG_PASSWORD" });

      expect(result.current.failure).not.toBeNull();
      expect(useRoomStore.getState().error).toBeNull();
    }
  );
});
