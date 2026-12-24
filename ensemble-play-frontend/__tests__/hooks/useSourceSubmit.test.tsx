import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useSourceSubmit } from "../../src/hooks/useSourceSubmit.ts";
import { usePlaybackStore } from "../../src/store/playbackStore.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";

type Listener = (payload: unknown) => void;
const mockListeners = new Map<string, Set<Listener>>();
const mockSocket = {
  on: jest.fn((event: string, listener: Listener) => {
    mockListeners.set(event, (mockListeners.get(event) ?? new Set()).add(listener));
  }),
  off: jest.fn((event: string, listener: Listener) => mockListeners.get(event)?.delete(listener)),
  emit: jest.fn(),
};
jest.mock("../../src/hooks/useSocket.ts", () => ({ useSocket: () => mockSocket }));

const URL = "https://example.com/film.mp4";
const FILE = { uri: "content://film", label: "film.mp4", sizeBytes: 42 };

const reply = (event: string, payload: unknown = {}) =>
  act(async () => [...(mockListeners.get(event) ?? [])].forEach((listener) => listener(payload)));
const listenerCount = () =>
  [...mockListeners.values()].reduce((total, listeners) => total + listeners.size, 0);

const onDone = jest.fn();
const render = () => renderHook(() => useSourceSubmit("ABC123", onDone));

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  usePlaybackStore.getState().setPendingLocal(null);
  useRoomStore.getState().clearError();
});

afterEach(async () => {
  await cleanup();
});

describe("useSourceSubmit", () => {
  it("sends a link, waits, and is done only when the server accepts", async () => {
    const { result } = await render();
    await act(async () => result.current.submit(URL));

    expect(mockSocket.emit).toHaveBeenCalledWith("set-video-source", {
      roomId: "ABC123",
      remoteURL: URL,
    });
    expect(result.current.submitting).toBe(true);
    expect(onDone).not.toHaveBeenCalled();

    await reply("set-video-source");
    expect(result.current.submitting).toBe(false);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(listenerCount()).toBe(0);
  });

  it("sends only name and size of a phone file and keeps it pending", async () => {
    const { result } = await render();
    await act(async () => result.current.submit(FILE));

    expect(mockSocket.emit).toHaveBeenCalledWith("set-video-source", {
      roomId: "ABC123",
      sourceType: "local",
      label: "film.mp4",
      sizeBytes: 42,
    });
    expect(usePlaybackStore.getState().pendingLocal).toEqual(FILE);
  });

  it("shows a server error once: here, not in the store that feeds the toast", async () => {
    const { result } = await render();
    await act(async () => result.current.submit(FILE));
    useRoomStore.getState().setError("Not allowed");
    await reply("error", { error: "Not allowed" });

    expect(result.current.error).toBe("Not allowed");
    expect(result.current.submitting).toBe(false);
    expect(useRoomStore.getState().error).toBeNull();
    expect(usePlaybackStore.getState().pendingLocal).toBeNull();
    expect(onDone).not.toHaveBeenCalled();
    expect(listenerCount()).toBe(0);
  });

  it("falls back to its own text, and a new try clears the error", async () => {
    const { result } = await render();
    await act(async () => result.current.submit(URL));
    await reply("error");
    expect(result.current.error).toBe("Couldn't set the video");

    await act(async () => result.current.submit(URL));
    expect(result.current.error).toBeNull();
    expect(result.current.submitting).toBe(true);
  });

  it("ignores a second submit while one is waiting", async () => {
    const { result } = await render();
    await act(async () => {
      result.current.submit(URL);
      result.current.submit(URL);
    });
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
  });

  it("leaves no listener behind when closed without an answer", async () => {
    const { result, unmount } = await render();
    await act(async () => result.current.submit(URL));
    expect(listenerCount()).toBe(2);
    await unmount();
    expect(listenerCount()).toBe(0);
  });

  it("sends nothing when the file picker returns after the form closed", async () => {
    const { result, unmount } = await render();
    const { submit } = result.current;
    await unmount();
    submit(FILE);
    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(usePlaybackStore.getState().pendingLocal).toBeNull();
  });
});
