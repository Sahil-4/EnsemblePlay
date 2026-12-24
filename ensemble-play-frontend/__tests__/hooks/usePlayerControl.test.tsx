import { AppState, DeviceEventEmitter } from "react-native";
import { act, cleanup, renderHook } from "@testing-library/react-native";
import type { VideoRef } from "react-native-video";

import { usePlayerControl } from "../../src/hooks/usePlayerControl.ts";
import { usePlaybackStore } from "../../src/store/playbackStore.ts";
import { useRoomStore } from "../../src/store/roomStore.ts";
import { setPlayerSpeed } from "../../src/lib/playerSpeed.ts";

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
jest.mock("../../src/lib/playerSpeed.ts", () => ({ setPlayerSpeed: jest.fn() }));

const setSpeed = setPlayerSpeed as jest.Mock;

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
  setSpeed.mockClear();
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
    // Ahead of the room's 1:45 by what the seek itself takes.
    const target = player.seek.mock.lastCall?.[0] ?? 0;
    expect(target).toBeGreaterThanOrEqual(105);
    expect(target).toBeLessThan(106);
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

describe("usePlayerControl drift correction", () => {
  type Control = Awaited<ReturnType<typeof setup>>;

  /** One progress report, `behind` seconds away from where the room is. */
  const progress = async (result: Control, behind: number, after = 1000) => {
    jest.advanceTimersByTime(after);
    const { currentTime, lastSynced } = usePlaybackStore.getState();
    player.position = currentTime + (Date.now() - (lastSynced ?? 0)) / 1000 - behind;
    await act(async () => result.current.reportPosition(player.position, 0));
  };
  const lastSpeed = () => setSpeed.mock.lastCall?.[0] ?? 1;

  const playing = async () => {
    const result = await setup();
    await progress(result, 0);
    player.seek.mockClear();
    setSpeed.mockClear();
    return result;
  };

  // First, because the cost of a seek is remembered from one test to the next.
  it("aims further seeks by what the ones before cost there", async () => {
    const result = await playing();
    // Long enough after the seek at the start for that one not to count here.
    await progress(result, 8, 11_000);
    const first = player.seek.mock.lastCall?.[0] as number;
    const roomAt = () => {
      const { currentTime, lastSynced } = usePlaybackStore.getState();
      return currentTime + (Date.now() - (lastSynced ?? 0)) / 1000;
    };
    const aimed = first - roomAt();
    await progress(result, 0.7, 6000);
    const second = player.seek.mock.lastCall?.[0] as number;
    expect(second - roomAt()).toBeCloseTo(aimed + 0.7, 2);

    // That one was cheaper: from now on the average of both.
    await progress(result, -0.5, 4000);
    const third = player.seek.mock.lastCall?.[0] as number;
    expect(third - roomAt()).toBeCloseTo(aimed + 0.7 - 0.25, 2);
  });

  it("leaves a player alone that is where the room is", async () => {
    const result = await playing();
    for (const behind of [0, 0.02, -0.02, 0.01]) await progress(result, behind);
    expect(player.seek).not.toHaveBeenCalled();
    expect(setSpeed).not.toHaveBeenCalled();
  });

  it("wins back a small difference by speed and then plays normally, unseen by the room", async () => {
    const result = await playing();
    await progress(result, 0.2);
    expect(lastSpeed()).toBeCloseTo(1.05);
    await progress(result, 0.05);
    expect(lastSpeed()).toBeCloseTo(1.03);
    await progress(result, 0.005);
    expect(lastSpeed()).toBe(1);
    await progress(result, -0.1);
    expect(lastSpeed()).toBeCloseTo(0.95);
    expect(player.seek).not.toHaveBeenCalled();
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("seeks for a large difference, but not again and again", async () => {
    const result = await playing();
    await progress(result, 8);
    expect(player.seek).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 2; i++) await progress(result, 8);
    expect(player.seek).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 58; i++) await progress(result, 8);
    expect(player.seek.mock.calls.length).toBeLessThanOrEqual(5);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it("waits long only for seeks that a slow connection could need", async () => {
    const result = await playing();
    // As on a bad connection: seeks are needed again and again, so the waiting grows.
    for (let i = 0; i < 40; i++) await progress(result, 8);
    player.seek.mockClear();
    for (let i = 0; i < 4; i++) await progress(result, 8);
    expect(player.seek).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1000);
    await act(async () => result.current.reportPosition(player.position, 600));
    expect(player.seek).toHaveBeenCalledTimes(1);

    for (let i = 0; i < 4; i++) await progress(result, 8);
    expect(player.seek).toHaveBeenCalledTimes(1);
    await progress(result, -1);
    expect(player.seek).toHaveBeenCalledTimes(2);

    // Someone's seek is a new situation: the first correction after it does not wait.
    await room(true, 300);
    player.seek.mockClear();
    await progress(result, 8);
    expect(player.seek).toHaveBeenCalledTimes(1);
  });

  it("also works in the background", async () => {
    const result = await playing();
    changeAppState("background");
    await progress(result, 0.2);
    expect(lastSpeed()).toBeCloseTo(1.05);
  });

  it.each<[string, (result: Control) => void]>([
    ["buffering", () => player.buffer()],
    ["dragging the seek bar", (result) => result.current.setDragging(true)],
    ["a new video", () => player.events.onLoadStart?.({} as never)],
    ["closing the window", () => DeviceEventEmitter.emit("popUpPlayerClosed")],
    ["a pause of the room", () => usePlaybackStore.setState({ isPlaying: false })],
    ["leaving the app", () => changeAppState("background")],
  ])("%s puts the speed back to normal", async (_name, interrupt) => {
    const result = await playing();
    await progress(result, 0.2);
    expect(lastSpeed()).toBeCloseTo(1.05);
    await act(async () => interrupt(result));
    expect(lastSpeed()).toBe(1);
  });

  it("corrects nothing while paused, buffering, dragging, at the end or unsure since when", async () => {
    const result = await playing();
    const interruptions: [() => void, () => void][] = [
      [
        () => player.buffer(),
        () => player.events.onPlaybackStateChanged?.({ isPlaying: true, isSeeking: false }),
      ],
      [() => result.current.setDragging(true), () => result.current.setDragging(false)],
      [
        () => usePlaybackStore.setState({ lastSynced: null }),
        () => usePlaybackStore.setState({ currentTime: 10, lastSynced: Date.now() }),
      ],
      [() => player.events.onEnd?.(), () => {}],
    ];
    for (const [start, stop] of interruptions) {
      await act(async () => start());
      setSpeed.mockClear();
      player.seek.mockClear();
      await progress(result, 5);
      expect(player.seek).not.toHaveBeenCalled();
      expect(setSpeed).not.toHaveBeenCalled();
      await act(async () => stop());
      await progress(result, 0);
    }
  });

  it("does not act on an answer that a seek has overtaken", async () => {
    const result = await playing();
    let answer: (time: number) => void = () => {};
    player.getCurrentPosition.mockImplementationOnce(
      () => new Promise((resolve) => (answer = resolve))
    );
    await progress(result, 5);
    await room(true, 300);
    player.seek.mockClear();
    await act(async () => answer(15));
    expect(player.seek).not.toHaveBeenCalled();
    expect(setSpeed).not.toHaveBeenCalled();
  });

  it("starts playing without a seek when it is close already", async () => {
    usePlaybackStore.setState({ isPlaying: false, currentTime: 10 });
    const result = await setup();
    await act(async () => result.current.reportPosition(10, 0));
    player.seek.mockClear();
    await room(true, 10);
    expect(player.playing).toBe(true);
    expect(player.seek).not.toHaveBeenCalled();

    await room(true, 50);
    expect(player.seek).toHaveBeenCalledTimes(1);
  });
});

describe("usePlayerControl seeks", () => {
  /** The player's report that a seek has finished. */
  const seeked = (time: number) =>
    act(async () => player.events.onSeek?.({ currentTime: time + 0.05, seekTime: time }));

  it("sends a seek made here and does not repeat it when the room answers", async () => {
    const result = await setup();
    player.seek.mockClear();
    await act(async () => result.current.seekRoom(200));
    expect(player.seek).toHaveBeenCalledTimes(1);
    await seeked(player.position);
    expect(mockSocket.emit.mock.calls).toEqual([["seek", { roomId: ROOM, playbackTime: 200 }]]);
    await room(true, 200);
    expect(player.seek).toHaveBeenCalledTimes(1);
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
  });

  it("waits for the room's answer before correcting its own seek away", async () => {
    const result = await setup();
    player.seek.mockClear();
    await act(async () => result.current.seekRoom(200));
    jest.advanceTimersByTime(1000);
    await act(async () => result.current.reportPosition(player.position, 0));
    expect(player.seek).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(3000);
    await act(async () => result.current.reportPosition(player.position, 0));
    expect(player.seek).toHaveBeenCalledTimes(2);
    expect(player.position).toBeLessThan(20);
  });

  it("sends a seek from the notification once, and never its own", async () => {
    await setup();
    await room(true, 100);
    await seeked(player.position);
    expect(mockSocket.emit).not.toHaveBeenCalled();

    player.position = 60.05;
    player.seek.mockClear();
    await seeked(60);
    expect(mockSocket.emit.mock.calls).toEqual([["seek", { roomId: ROOM, playbackTime: 60.05 }]]);
    await room(true, 60.05);
    expect(player.seek).not.toHaveBeenCalled();
    expect(mockSocket.emit).toHaveBeenCalledTimes(1);
  });

  it("keeps a seek to itself without a connection, when stopped here, at the end or loading", async () => {
    await setup();
    mockSocket.connected = false;
    await seeked(60);
    mockSocket.connected = true;
    await act(async () => player.events.onEnd?.());
    await seeked(0);
    await room(true, 100);
    await act(async () => DeviceEventEmitter.emit("popUpPlayerClosed"));
    await seeked(61);
    await act(async () => player.events.onLoadStart?.({} as never));
    await seeked(62);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });
});
