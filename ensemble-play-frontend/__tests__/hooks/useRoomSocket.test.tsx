import { act, cleanup, renderHook } from "@testing-library/react-native";

import { useRoomSocket } from "../../src/hooks/useRoomSocket.ts";
import { useSocket } from "../../src/hooks/useSocket.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";
import { usePlaybackStore } from "../../src/store/playbackStore.ts";
import type {
  MessageData,
  PlaybackData,
  RoomData,
  ViewerData,
} from "../../src/types/socket.types.ts";

jest.mock("../../src/hooks/useSocket.ts", () => ({
  useSocket: jest.fn(),
}));

const mockUseSocket = useSocket as jest.Mock;

// ─── helpers ─────────────────────────────────────────────────────────────────

type MockSocket = {
  id: string;
  on: jest.Mock;
  off: jest.Mock;
  emit: jest.Mock;
};

const makeMockSocket = (
  id = "test-socket-id",
): { socket: MockSocket; handlers: Record<string, (payload: unknown) => void> } => {
  const handlers: Record<string, (payload: unknown) => void> = {};
  const socket: MockSocket = {
    id,
    on: jest.fn((event: string, handler: (payload: unknown) => void) => {
      handlers[event] = handler;
    }),
    off: jest.fn(),
    emit: jest.fn(),
  };
  return { socket, handlers };
};

const makeRoom = (): RoomData => ({
  _id: "room-abc",
  host: { socketId: "host-sock", joinedAt: 1000, isReady: false, displayName: "Host" },
  expiresAt: Date.now() + 3_600_000,
  hasPassword: false,
  playbackInfo: {
    remoteURL: "http://example.com/video.mp4",
    isPlaying: false,
    currentTime: 0,
    lastSynced: null,
  },
  viewers: [],
  messages: [],
});

const makeViewer = (overrides?: Partial<ViewerData>): ViewerData => ({
  socketId: "viewer-sock",
  joinedAt: 2000,
  isReady: false,
  displayName: "Viewer",
  ...overrides,
});

const makeMessage = (): MessageData => ({
  id: "msg-1",
  timestamp: 3000,
  viewerSocketId: "viewer-sock",
  viewerDisplayName: "Viewer",
  content: "Hello!",
});

const makePlayback = (): PlaybackData => ({
  remoteURL: "http://example.com/stream.m3u8",
  isPlaying: true,
  currentTime: 42,
  lastSynced: 9999,
});

const ALL_EVENTS = [
  "connect",
  "room-created",
  "room-join-success",
  "room-join-failed",
  "room-destroyed",
  "viewer-joined",
  "viewer-left",
  "viewer-ready",
  "viewer-unready",
  "viewer-kicked",
  "host-changed",
  "receive-message",
  "set-video-source",
  "get-playback-info",
  "play",
  "pause",
  "seek",
  "error",
] as const;

// ─── lifecycle ───────────────────────────────────────────────────────────────

beforeEach(() => {
  useRoomStore.getState().clearRoom();
  usePlaybackStore.getState().clearPlayback();
  jest.clearAllMocks();
});

afterEach(async () => {
  await cleanup();
  jest.restoreAllMocks();
});

// ─── socket is null ──────────────────────────────────────────────────────────

describe("useRoomSocket — socket is null", () => {
  it("does not throw and does not attempt to register handlers", async () => {
    mockUseSocket.mockReturnValue(null);
    // If the hook forgot to guard against null it would crash on null.on(...)
    await expect(renderHook(() => useRoomSocket("room-abc"))).resolves.toBeDefined();
  });
});

// ─── event handler registration ──────────────────────────────────────────────

describe("useRoomSocket — event handler registration", () => {
  it("registers all 18 event handlers on mount", async () => {
    const { socket } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);

    await renderHook(() => useRoomSocket("room-abc"));

    expect(socket.on).toHaveBeenCalledTimes(18);
    for (const event of ALL_EVENTS) {
      expect(socket.on).toHaveBeenCalledWith(event, expect.any(Function));
    }
  });

  it("deregisters all 18 event handlers on unmount", async () => {
    const { socket } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);

    const { unmount } = await renderHook(() => useRoomSocket("room-abc"));
    await unmount();

    expect(socket.off).toHaveBeenCalledTimes(18);
    for (const event of ALL_EVENTS) {
      expect(socket.off).toHaveBeenCalledWith(event, expect.any(Function));
    }
  });

  it("passes the same handler references to off as were passed to on", async () => {
    const { socket } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);

    const { unmount } = await renderHook(() => useRoomSocket("room-abc"));

    type Handler = (...args: unknown[]) => void;
    const onHandlers = new Map<string, Handler>(
      socket.on.mock.calls.map(([event, handler]: [string, Handler]) => [event, handler]),
    );

    await unmount();

    for (const [event, handler] of socket.off.mock.calls as [string, Handler][]) {
      expect(onHandlers.get(event)).toBe(handler);
    }
  });

  it("registers handlers when socket becomes available after initially being null", async () => {
    mockUseSocket.mockReturnValue(null);
    const { socket } = makeMockSocket();

    const { rerender } = await renderHook(() => useRoomSocket("room-abc"));
    expect(socket.on).not.toHaveBeenCalled();

    mockUseSocket.mockReturnValue(socket);
    await rerender({});

    expect(socket.on).toHaveBeenCalledTimes(18);
  });
});

// ─── room-created ────────────────────────────────────────────────────────────

describe("useRoomSocket — room-created", () => {
  it("sets room as host and sets playback when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    const room = makeRoom();
    await act(async () => {
      handlers["room-created"]({ data: { room, host: room.host } });
    });

    expect(useRoomStore.getState().roomId).toBe(room._id);
    expect(useRoomStore.getState().isHost).toBe(true);
    expect(usePlaybackStore.getState().remoteURL).toBe(room.playbackInfo.remoteURL);
    expect(usePlaybackStore.getState().isPlaying).toBe(room.playbackInfo.isPlaying);
  });

  it("does not update stores when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["room-created"]({ data: undefined });
    });

    expect(useRoomStore.getState().roomId).toBeNull();
    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });
});

// ─── room-join-success ───────────────────────────────────────────────────────

describe("useRoomSocket — room-join-success", () => {
  it("sets room as non-host and sets playback when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    const room = makeRoom();
    await act(async () => {
      handlers["room-join-success"]({ data: { room } });
    });

    expect(useRoomStore.getState().roomId).toBe(room._id);
    expect(useRoomStore.getState().isHost).toBe(false);
    expect(usePlaybackStore.getState().remoteURL).toBe(room.playbackInfo.remoteURL);
  });

  it("keeps the host role when the host joins their own room again", async () => {
    const { socket, handlers } = makeMockSocket("host-sock");
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket(null));

    await act(async () => {
      handlers["room-join-success"]({ data: { room: makeRoom() } });
    });

    expect(useRoomStore.getState().isHost).toBe(true);
  });

  it("does not update stores when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["room-join-success"]({ data: undefined });
    });

    expect(useRoomStore.getState().roomId).toBeNull();
  });
});

// ─── room-join-failed ────────────────────────────────────────────────────────

describe("useRoomSocket — room-join-failed", () => {
  it("sets error from response.error when present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["room-join-failed"]({ error: "Room is full", data: undefined });
    });

    expect(useRoomStore.getState().error).toBe("Room is full");
  });

  it("falls back to data.message when response.error is absent", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["room-join-failed"]({ data: { message: "Wrong password" } });
    });

    expect(useRoomStore.getState().error).toBe("Wrong password");
  });

  it("uses the default message when both response.error and data.message are absent", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["room-join-failed"]({ data: undefined });
    });

    expect(useRoomStore.getState().error).toBe("Failed to join room");
  });
});

// ─── room-destroyed ──────────────────────────────────────────────────────────

describe("useRoomSocket — room-destroyed", () => {
  it("clears room and playback stores", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    const room = makeRoom();
    await act(async () => {
      handlers["room-created"]({ data: { room, host: room.host } });
    });
    expect(useRoomStore.getState().roomId).toBe(room._id);

    await act(async () => {
      handlers["room-destroyed"]({ data: { roomId: room._id } });
    });

    expect(useRoomStore.getState().roomId).toBeNull();
    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });
});

// ─── viewer-joined ───────────────────────────────────────────────────────────

describe("useRoomSocket — viewer-joined", () => {
  it("adds the viewer to the store with isReady: false when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-joined"]({
        data: { viewerSocketId: "v-sock", joinedAt: 4000, displayName: "Alice" },
      });
    });

    const viewers = useRoomStore.getState().viewers;
    expect(viewers).toHaveLength(1);
    expect(viewers[0]).toEqual({
      socketId: "v-sock",
      joinedAt: 4000,
      isReady: false,
      displayName: "Alice",
    });
  });

  it("does not modify viewers when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-joined"]({ data: undefined });
    });

    expect(useRoomStore.getState().viewers).toHaveLength(0);
  });
});

// ─── viewer-left ─────────────────────────────────────────────────────────────

describe("useRoomSocket — viewer-left", () => {
  it("removes the viewer from the store when data is present", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock" }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-left"]({ data: { viewerSocketId: "v-sock" } });
    });

    expect(useRoomStore.getState().viewers).toHaveLength(0);
  });

  it("does not modify viewers when data is missing", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock" }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-left"]({ data: undefined });
    });

    expect(useRoomStore.getState().viewers).toHaveLength(1);
  });
});

// ─── viewer-ready ────────────────────────────────────────────────────────────

describe("useRoomSocket — viewer-ready", () => {
  it("marks the viewer as ready when data is present", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock", isReady: false }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-ready"]({ data: { viewerSocketId: "v-sock" } });
    });

    expect(useRoomStore.getState().viewers[0].isReady).toBe(true);
  });

  it("does not modify viewers when data is missing", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock", isReady: false }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-ready"]({ data: undefined });
    });

    expect(useRoomStore.getState().viewers[0].isReady).toBe(false);
  });
});

// ─── viewer-unready ──────────────────────────────────────────────────────────

describe("useRoomSocket — viewer-unready", () => {
  it("marks the viewer as not ready when data is present", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock", isReady: true }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-unready"]({ data: { viewerSocketId: "v-sock" } });
    });

    expect(useRoomStore.getState().viewers[0].isReady).toBe(false);
  });

  it("does not modify viewers when data is missing", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock", isReady: true }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-unready"]({ data: undefined });
    });

    expect(useRoomStore.getState().viewers[0].isReady).toBe(true);
  });
});

// ─── viewer-kicked ───────────────────────────────────────────────────────────

describe("useRoomSocket — viewer-kicked", () => {
  it("clears room and playback when the kicked viewer is the current socket", async () => {
    const { socket, handlers } = makeMockSocket("self-sock");
    mockUseSocket.mockReturnValue(socket);

    const room = makeRoom();
    useRoomStore.getState().setRoom(room, "", false);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-kicked"]({ data: { roomId: room._id, viewerSocketId: "self-sock" } });
    });

    expect(useRoomStore.getState().roomId).toBeNull();
    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });

  it("removes the viewer when the kicked viewer is another socket", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "other-sock" }));

    const { socket, handlers } = makeMockSocket("self-sock");
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-kicked"]({ data: { roomId: "room-abc", viewerSocketId: "other-sock" } });
    });

    expect(useRoomStore.getState().viewers).toHaveLength(0);
  });

  it("does not modify stores when data is missing", async () => {
    useRoomStore.getState().addViewer(makeViewer({ socketId: "v-sock" }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["viewer-kicked"]({ data: undefined });
    });

    expect(useRoomStore.getState().viewers).toHaveLength(1);
  });
});

// ─── host-changed ────────────────────────────────────────────────────────────

describe("useRoomSocket — host-changed", () => {
  it("uses joinedAt and isReady from the viewers store when the new host is an existing viewer", async () => {
    useRoomStore
      .getState()
      .addViewer(makeViewer({ socketId: "new-host-sock", joinedAt: 5000, isReady: true }));

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["host-changed"]({
        data: { newHost: { socketId: "new-host-sock", displayName: "New Host" } },
      });
    });

    expect(useRoomStore.getState().host).toEqual({
      socketId: "new-host-sock",
      displayName: "New Host",
      joinedAt: 5000,
      isReady: true,
    });
  });

  it("falls back to Date.now() and isReady: false when the new host is not in the viewers store", async () => {
    jest.spyOn(Date, "now").mockReturnValue(99_999);

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["host-changed"]({
        data: { newHost: { socketId: "unknown-sock", displayName: "Someone" } },
      });
    });

    expect(useRoomStore.getState().host).toEqual({
      socketId: "unknown-sock",
      displayName: "Someone",
      joinedAt: 99_999,
      isReady: false,
    });
  });

  it("does not modify host when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["host-changed"]({ data: undefined });
    });

    expect(useRoomStore.getState().host).toBeNull();
  });
});

// ─── receive-message ─────────────────────────────────────────────────────────

describe("useRoomSocket — receive-message", () => {
  it("adds the message to the store when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    const message = makeMessage();
    await act(async () => {
      handlers["receive-message"]({ data: { message } });
    });

    expect(useRoomStore.getState().messages).toEqual([message]);
  });

  it("does not modify messages when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["receive-message"]({ data: undefined });
    });

    expect(useRoomStore.getState().messages).toHaveLength(0);
  });
});

// ─── set-video-source ────────────────────────────────────────────────────────

describe("useRoomSocket — set-video-source", () => {
  it("sets the remote URL when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["set-video-source"]({
        data: { remoteURL: "http://new-url.com/video.mp4", serverTime: 1234 },
      });
    });

    expect(usePlaybackStore.getState().remoteURL).toBe("http://new-url.com/video.mp4");
  });

  it("does not modify remoteURL when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["set-video-source"]({ data: undefined });
    });

    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });
});

// ─── get-playback-info ───────────────────────────────────────────────────────

describe("useRoomSocket — get-playback-info", () => {
  it("sets full playback state when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    const playback = makePlayback();
    await act(async () => {
      handlers["get-playback-info"]({ data: { playback } });
    });

    expect(usePlaybackStore.getState()).toMatchObject(playback);
  });

  it("does not modify playback when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers["get-playback-info"]({ data: undefined });
    });

    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });
});

// ─── play ────────────────────────────────────────────────────────────────────

describe("useRoomSocket — play", () => {
  it("sets isPlaying to true and updates currentTime when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.play({ data: { playbackTime: 30, serverTime: 1000 } });
    });

    expect(usePlaybackStore.getState().isPlaying).toBe(true);
    expect(usePlaybackStore.getState().currentTime).toBe(30);
    expect(usePlaybackStore.getState().lastSynced).toBe(1000);
  });

  it("does not modify playback when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.play({ data: undefined });
    });

    expect(usePlaybackStore.getState().isPlaying).toBe(false);
    expect(usePlaybackStore.getState().currentTime).toBe(0);
  });
});

// ─── pause ───────────────────────────────────────────────────────────────────

describe("useRoomSocket — pause", () => {
  it("sets isPlaying to false and updates currentTime when data is present", async () => {
    usePlaybackStore.getState().setPlaying(true);
    usePlaybackStore.getState().setCurrentTime(0);

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.pause({ data: { playbackTime: 15, serverTime: 2000 } });
    });

    expect(usePlaybackStore.getState().isPlaying).toBe(false);
    expect(usePlaybackStore.getState().currentTime).toBe(15);
    expect(usePlaybackStore.getState().lastSynced).toBe(2000);
  });

  it("does not modify playback when data is missing", async () => {
    usePlaybackStore.getState().setPlaying(true);
    usePlaybackStore.getState().setCurrentTime(10);

    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.pause({ data: undefined });
    });

    expect(usePlaybackStore.getState().isPlaying).toBe(true);
    expect(usePlaybackStore.getState().currentTime).toBe(10);
  });
});

// ─── seek ────────────────────────────────────────────────────────────────────

describe("useRoomSocket — seek", () => {
  it("updates currentTime when data is present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.seek({ data: { playbackTime: 75, serverTime: 3000 } });
    });

    expect(usePlaybackStore.getState().currentTime).toBe(75);
    expect(usePlaybackStore.getState().lastSynced).toBe(3000);
  });

  it("does not modify currentTime when data is missing", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.seek({ data: undefined });
    });

    expect(usePlaybackStore.getState().currentTime).toBe(0);
  });
});

// ─── error ───────────────────────────────────────────────────────────────────

describe("useRoomSocket — error", () => {
  it("sets error from response.error when present", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.error({ error: "Socket error occurred", data: undefined });
    });

    expect(useRoomStore.getState().error).toBe("Socket error occurred");
  });

  it("falls back to data.message when response.error is absent", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.error({ data: { message: "Something failed" } });
    });

    expect(useRoomStore.getState().error).toBe("Something failed");
  });

  it("uses the default message when both response.error and data.message are absent", async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));

    await act(async () => {
      handlers.error({ data: undefined });
    });

    expect(useRoomStore.getState().error).toBe("Something went wrong");
  });
});

// ─── local sources ───────────────────────────────────────────────────────────

describe("useRoomSocket — local sources", () => {
  const setup = async () => {
    const { socket, handlers } = makeMockSocket();
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));
    return handlers;
  };

  it("stores sourceType, label and sizeBytes from a local set-video-source and never a localUri", async () => {
    const handlers = await setup();
    await act(async () => {
      handlers["set-video-source"]({
        data: { sourceType: "local", label: "movie.mp4", sizeBytes: 4096, serverTime: 1 },
      });
    });
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("local");
    expect(state.label).toBe("movie.mp4");
    expect(state.sizeBytes).toBe(4096);
    expect(state.remoteURL).toBeNull();
    expect(state.localUri).toBeNull();
  });

  it("ignores any uri-like field the server might send", async () => {
    const handlers = await setup();
    await act(async () => {
      handlers["set-video-source"]({
        data: {
          sourceType: "local",
          label: "a.mp4",
          sizeBytes: 1,
          localUri: "content://evil",
          remoteURL: "content://evil",
          serverTime: 1,
        },
      });
    });
    expect(usePlaybackStore.getState().localUri).toBeNull();
  });

  it("a remote set-video-source replaces a previous local one and clears this device's pick", async () => {
    const handlers = await setup();
    await act(async () => {
      handlers["set-video-source"]({
        data: { sourceType: "local", label: "movie.mp4", sizeBytes: 4096, serverTime: 1 },
      });
    });
    usePlaybackStore.getState().setLocalUri("content://picked/1");
    await act(async () => {
      handlers["set-video-source"]({
        data: { remoteURL: "http://new-url.com/video.mp4", serverTime: 2 },
      });
    });
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("remote");
    expect(state.remoteURL).toBe("http://new-url.com/video.mp4");
    expect(state.label).toBeNull();
    expect(state.sizeBytes).toBeNull();
    expect(state.localUri).toBeNull();
  });

  it("the host's own echo keeps the pick it made", async () => {
    const handlers = await setup();
    usePlaybackStore
      .getState()
      .setPendingLocal({ uri: "content://host/1", label: "movie.mp4", sizeBytes: 4096 });
    await act(async () => {
      handlers["set-video-source"]({
        data: { sourceType: "local", label: "movie.mp4", sizeBytes: 4096, serverTime: 1 },
      });
    });
    expect(usePlaybackStore.getState().localUri).toBe("content://host/1");
  });

  it("an error event drops a pending host pick so it is never played", async () => {
    const handlers = await setup();
    usePlaybackStore
      .getState()
      .setPendingLocal({ uri: "content://host/1", label: "movie.mp4", sizeBytes: 4096 });
    await act(async () => {
      handlers.error({ error: "rejected", data: undefined });
    });
    expect(usePlaybackStore.getState().pendingLocal).toBeNull();
    expect(usePlaybackStore.getState().localUri).toBeNull();
  });

  it("a late joiner gets sourceType, label and sizeBytes from room-join-success", async () => {
    const handlers = await setup();
    const room = makeRoom();
    room.playbackInfo = {
      sourceType: "local",
      remoteURL: null,
      label: "movie.mp4",
      sizeBytes: 4096,
      isPlaying: true,
      currentTime: 200,
      lastSynced: 5000,
    };
    await act(async () => {
      handlers["room-join-success"]({ data: { room } });
    });
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("local");
    expect(state.label).toBe("movie.mp4");
    expect(state.sizeBytes).toBe(4096);
    expect(state.localUri).toBeNull();
  });
});

// ─── connection lost ─────────────────────────────────────────────────────────

describe("useRoomSocket — reconnect", () => {
  const enterRoom = () =>
    act(async () => {
      const room = { ...makeRoom(), viewers: [makeViewer({ socketId: "old-id" })] };
      useRoomStore.getState().setRoom(room, "Me", false);
    });

  beforeEach(() => {
    useRoomStore.getState().clearEndedReason();
    useRoomStore.getState().clearError();
  });

  const mount = async (socketId: string) => {
    const { socket, handlers } = makeMockSocket(socketId);
    mockUseSocket.mockReturnValue(socket);
    await renderHook(() => useRoomSocket("room-abc"));
    return handlers;
  };

  it("ends the room when the socket comes back with a new id", async () => {
    const handlers = await mount("new-id");
    await enterRoom();
    await act(async () => usePlaybackStore.getState().setPlayback(makePlayback()));

    await act(async () => handlers.connect(undefined));

    expect(useRoomStore.getState().endedReason).toBe("connection-lost");
    expect(useRoomStore.getState().roomId).toBeNull();
    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });

  it("keeps the room when the socket is still a member of it", async () => {
    const handlers = await mount("old-id");
    await enterRoom();

    await act(async () => handlers.connect(undefined));

    expect(useRoomStore.getState().roomId).toBe("room-abc");
    expect(useRoomStore.getState().endedReason).toBeNull();
  });

  it("does nothing on connect when there is no room", async () => {
    const handlers = await mount("new-id");

    await act(async () => handlers.connect(undefined));

    expect(useRoomStore.getState().endedReason).toBeNull();
  });

  it("ends the room only once with two mounted instances", async () => {
    const original = useRoomStore.getState().setEndedReason;
    const setEndedReason = jest.fn(original);
    useRoomStore.setState({ setEndedReason });
    const home = await mount("new-id");
    const room = await mount("new-id");
    await enterRoom();

    await act(async () => {
      home.connect(undefined);
      room.connect(undefined);
    });

    expect(setEndedReason).toHaveBeenCalledTimes(1);
    await act(async () => useRoomStore.setState({ setEndedReason: original }));
  });

  const notFound = { success: false, error: "room not found", code: "ROOM_NOT_FOUND" };

  it("ends the room instead of reporting ROOM_NOT_FOUND", async () => {
    const handlers = await mount("old-id");
    await enterRoom();

    await act(async () => handlers.error(notFound));

    expect(useRoomStore.getState().endedReason).toBe("connection-lost");
    expect(useRoomStore.getState().error).toBeNull();
  });

  it("ignores ROOM_NOT_FOUND once the room has been left", async () => {
    const handlers = await mount("old-id");

    await act(async () => handlers.error(notFound));

    expect(useRoomStore.getState().endedReason).toBeNull();
    expect(useRoomStore.getState().error).toBeNull();
  });
});
