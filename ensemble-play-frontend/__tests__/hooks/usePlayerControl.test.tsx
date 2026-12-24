import { AppState, DeviceEventEmitter } from "react-native";
import { act, cleanup, renderHook } from "@testing-library/react-native";
import type { VideoRef } from "react-native-video";

import { usePlayerControl } from "../../src/hooks/usePlayerControl.ts";
import { usePlaybackStore } from "../../src/store/playbackStore.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";

const ROOM = "ABCD1234";
const mockHandlers: Record<string, () => void> = {};
const mockSocket = {
  connected: true,
  emit: jest.fn(),
  on: jest.fn((event: string, handler: () => void) => {
    mockHandlers[event] = handler;
  }),
  off: jest.fn(),
};
jest.mock("../../src/hooks/useSocket.ts", () => ({ useSocket: () => mockSocket }));

type Events = ReturnType<typeof usePlayerControl>["playerEvents"];

/** Reports like the real player: only real changes, and "ready" right after each. */
class FakePlayer {
  playing = false;
  position = 0;
  events: Events = {};

  set(playing: boolean) {
    if (this.playing === playing) return;
    this.playing = playing;
    this.report();
  }
  report() {
    this.events.onPlaybackStateChanged?.({ isPlaying: this.playing, isSeeking: false });
    this.events.onReadyForDisplay?.();
  }
  buffer() {
    this.events.onPlaybackStateChanged?.({ isPlaying: false, isSeeking: false });
    this.events.onBuffer?.({ isBuffering: true });
  }

  pause = jest.fn(() => this.set(false));
  resume = jest.fn(() => this.set(true));
  seek = jest.fn((time: number) => {
    this.position = time;
  });
  setSource = jest.fn();
  getCurrentPosition = jest.fn(async () => this.position);
}

let player: FakePlayer;
let changeAppState: (state: "active" | "background") => void;

const setup = async () => {
  player = new FakePlayer();
  const ref = { current: player as unknown as VideoRef };
  const { result } = await renderHook(() => usePlayerControl(ROOM, ref));
  player.events = result.current.playerEvents;
  await act(async () => {
    player.events.onLoadStart?.({} as never);
    result.current.followRoom(600);
  });
  return result;
};
/** Lets a command's echo time pass, so a new change can only be a press. */
const settle = () => jest.setSystemTime(Date.now() + 5000);
const room = (isPlaying: boolean, currentTime: number) =>
  act(async () =>
    usePlaybackStore.setState({ isPlaying, currentTime, lastSynced: Date.now() })
  );

beforeEach(() => {
  jest.useFakeTimers({ now: 1_000_000, doNotFake: ["queueMicrotask", "nextTick"] });
  mockSocket.connected = true;
  useRoomStore.setState({ roomId: ROOM });
  usePlaybackStore.setState({
    sourceType: "remote",
    remoteURL: "https://x.test/a.mp4",
    isPlaying: true,
    currentTime: 10,
    lastSynced: 1_000_000,
  });
  jest.spyOn(AppState, "addEventListener").mockImplementation((_type, handler) => {
    changeAppState = (state) => {
      AppState.currentState = state;
      handler(state);
    };
    return { remove: jest.fn() } as never;
  });
  AppState.currentState = "active";
});

afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
  mockSocket.emit.mockClear();
});

describe("usePlayerControl", () => {
  it("starts the player once the video has loaded, only if the room plays", async () => {
    await setup();
    expect(player.playing).toBe(true);
    await cleanup();

    usePlaybackStore.setState({ isPlaying: false });
    await setup();
    expect(player.playing).toBe(false);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("follows the room in the background without sending anything", async () => {
    const result = await setup();
    changeAppState("background");
    await room(false, 20);
    expect(player.playing).toBe(false);
    expect(result.current.isRunning).toBe(false);
    await room(true, 20);
    expect(player.playing).toBe(true);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("sends a press once, with the player's time", async () => {
    await setup();
    settle();
    player.position = 42.5;
    await act(async () => {
      player.set(false);
      player.report();
    });
    expect(mockSocket.emit.mock.calls).toEqual([["pause", { roomId: ROOM, playbackTime: 42.5 }]]);

    await room(false, 42.5);
    settle();
    await act(async () => player.set(true));
    expect(mockSocket.emit).toHaveBeenCalledTimes(2);
    expect(mockSocket.emit).toHaveBeenLastCalledWith("play", { roomId: ROOM, playbackTime: 42.5 });
  });

  it("does not send late reports of the room's own quick pause and play", async () => {
    await setup();
    settle();
    // The player answers after both commands were given.
    player.pause.mockImplementation(() => {});
    player.resume.mockImplementation(() => {});
    await room(false, 20);
    await room(true, 20);
    await act(async () => player.set(false));
    expect(mockSocket.emit).not.toHaveBeenCalled();
    await act(async () => player.set(true));
    expect(mockSocket.emit).not.toHaveBeenCalled();
    expect(player.playing).toBe(true);
  });

  it("sends nothing for buffering, the end or lost sound", async () => {
    const result = await setup();
    settle();
    await act(async () => player.buffer());
    await act(async () => player.report());
    await act(async () => {
      player.events.onPlaybackStateChanged?.({ isPlaying: false, isSeeking: false });
      player.events.onEnd?.();
    });
    expect(result.current.isRunning).toBe(false);

    await act(async () => {
      player.events.onAudioFocusChanged?.({ hasAudioFocus: false });
      player.set(false);
    });
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("closing the window stops this device until the app is opened again", async () => {
    await setup();
    changeAppState("background");
    settle();
    await act(async () => DeviceEventEmitter.emit("popUpPlayerClosed"));
    expect(player.playing).toBe(false);

    await room(false, 100);
    await room(true, 100);
    expect(player.playing).toBe(false);

    settle();
    await act(async () => changeAppState("active"));
    expect(player.seek).toHaveBeenLastCalledWith(105);
    expect(player.playing).toBe(true);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("stops when the connection is lost in the background, and play does not restart it", async () => {
    await setup();
    changeAppState("background");
    settle();
    mockSocket.connected = false;
    await act(async () => mockHandlers.disconnect());
    expect(player.playing).toBe(false);
    settle();
    await act(async () => player.set(true));
    expect(player.playing).toBe(false);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("hands over a changed or removed video itself while the app is not open", async () => {
    await setup();
    await act(async () => usePlaybackStore.setState({ remoteURL: "https://x.test/b.mp4" }));
    expect(player.setSource).not.toHaveBeenCalled();

    changeAppState("background");
    await act(async () => usePlaybackStore.setState({ remoteURL: "https://x.test/c.mp4" }));
    expect(player.setSource).toHaveBeenLastCalledWith(
      expect.objectContaining({ uri: "https://x.test/c.mp4" })
    );
    await act(async () => usePlaybackStore.getState().clearPlayback());
    expect(player.setSource).toHaveBeenLastCalledWith(undefined);
    expect(player.playing).toBe(false);
  });
});
