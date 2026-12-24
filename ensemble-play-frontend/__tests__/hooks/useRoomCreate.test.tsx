import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useRoomCreate } from "../../src/hooks/useRoomCreate.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";

type Listener = (payload: unknown) => void;
const mockListeners = new Map<string, Set<Listener>>();
const mockSocket = {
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

const onCreated = jest.fn();
const onFailed = jest.fn();
const render = () => renderHook(() => useRoomCreate({ onCreated, onFailed }));

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  mockSocket.connected = true;
  useRoomStore.getState().clearRoom();
});

afterEach(async () => {
  await cleanup();
});

describe("useRoomCreate", () => {
  it.each([
    [undefined, { displayName: "Alex" }],
    ["", { displayName: "Alex" }],
    ["secret", { displayName: "Alex", password: "secret" }],
  ])("creates once with password %j and reports the new room", async (password, payload) => {
    const { result } = await render();
    await act(async () => {
      result.current.create("Alex", password);
      result.current.create("Alex", password);
    });

    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
    expect(mockSocket.emit).toHaveBeenCalledWith("create-room", payload);
    expect(useRoomStore.getState().displayName).toBe("Alex");
    expect(result.current.creating).toBe(true);

    await reply("room-created", { data: { room: { _id: "ABCD1234" } } });
    expect(onCreated).toHaveBeenCalledWith("ABCD1234");
    expect(result.current.creating).toBe(false);
    expect(listenerCount()).toBe(0);
  });

  it.each([
    ["error", { error: "Nope" }, "Nope"],
    ["error", {}, "Couldn't create the room"],
    ["disconnect", {}, "Connection lost. Try again."],
  ])("on %s %j it frees the button and says why, once", async (event, payload, message) => {
    const { result } = await render();
    await act(async () => result.current.create("Alex"));
    useRoomStore.getState().setError("Nope");
    await reply(event, payload);

    expect(onFailed).toHaveBeenCalledTimes(1);
    expect(onFailed).toHaveBeenCalledWith(message);
    expect(result.current.creating).toBe(false);
    expect(useRoomStore.getState().error).toBeNull();
    expect(listenerCount()).toBe(0);
  });

  it("sends nothing while offline, where the emit would be buffered", async () => {
    mockSocket.connected = false;
    const { result } = await render();
    await act(async () => result.current.create("Alex"));

    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(result.current.creating).toBe(false);
  });

  it("stops listening on unmount", async () => {
    const { result, unmount } = await render();
    await act(async () => result.current.create("Alex"));
    await unmount();
    expect(listenerCount()).toBe(0);
  });
});
