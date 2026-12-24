import {
  betterSample,
  isServerClockKnown,
  measureServerClock,
  noteServerTime,
  resetServerClock,
  serverNow,
} from "../../src/lib/serverClock.ts";
import type { SocketClientT } from "../../src/types/socket.types.ts";

const sample = (offset: number, roundTrip: number, at = 0) => ({ offset, roundTrip, at });

describe("betterSample", () => {
  it("keeps the one with the shorter round trip", () => {
    expect(betterSample(null, sample(5, 900)).offset).toBe(5);
    expect(betterSample(sample(5, 40), sample(9, 80)).offset).toBe(5);
    expect(betterSample(sample(5, 80), sample(9, 40)).offset).toBe(9);
  });

  it("prefers a slightly slower new one once the old one has aged", () => {
    expect(betterSample(sample(5, 40), sample(9, 50, 1000)).offset).toBe(5);
    expect(betterSample(sample(5, 40), sample(9, 50, 60_000)).offset).toBe(9);
  });

  it("believes the new one when both can't be true, because a clock has changed", () => {
    expect(betterSample(sample(5, 40), sample(5000, 300, 1000)).offset).toBe(5000);
  });
});

describe("server time", () => {
  /** Answers after each of `trips` in turn, `share` of the trip being the way there. */
  const connect = (serverAhead: number, trips: number[], share = 0.5) => {
    let left = [...trips];
    const emit = jest.fn((_event: string, _payload: object, ack: (res: unknown) => void) => {
      const trip = left.shift();
      if (trip === undefined) return;
      jest.advanceTimersByTime(trip * share);
      const serverTime = performance.now() + serverAhead;
      jest.advanceTimersByTime(trip * (1 - share));
      ack({ success: true, data: { serverTime } });
    });
    const again = (next: number[]) => (left = [...next]);
    return { socket: { connected: true, emit } as unknown as SocketClientT, emit, again };
  };

  beforeEach(() => {
    jest.useFakeTimers({ now: 1_000_000 });
    resetServerClock();
  });
  afterEach(() => jest.useRealTimers());

  it("is the phone's own time until something is known", () => {
    expect(serverNow()).toBe(1_000_000);
    expect(isServerClockKnown()).toBe(false);
  });

  it("follows the fastest of several answers, however wrong the phone's clock is", () => {
    // All the delay is on one side, the worst case: the error is half the round trip.
    const { socket, emit } = connect(5_000_000, [300, 20, 180, 400, 90, 250, 310, 200], 1);
    measureServerClock(socket);
    expect(emit).toHaveBeenCalledTimes(8);
    expect(serverNow() - performance.now()).toBe(5_000_010);
    jest.setSystemTime(42);
    expect(serverNow() - performance.now()).toBe(5_000_010);
  });

  it("stays usable when the server never answers", () => {
    const { socket, emit } = connect(0, []);
    measureServerClock(socket);
    jest.advanceTimersByTime(60_000);
    expect(emit).toHaveBeenCalledTimes(1);
    expect(isServerClockKnown()).toBe(false);
    expect(serverNow()).toBe(Date.now());
  });

  it("without answers takes the least delayed event as a hint", () => {
    const start = performance.now();
    jest.advanceTimersByTime(300);
    noteServerTime(start + 7000);
    expect(serverNow()).toBe(start + 7000);
    const second = performance.now();
    jest.advanceTimersByTime(50);
    noteServerTime(second + 7000);
    expect(serverNow() - performance.now()).toBe(6950);
    jest.advanceTimersByTime(900);
    noteServerTime(second + 7000);
    expect(serverNow() - performance.now()).toBe(6950);
  });

  it("does not let an event override an answer", () => {
    measureServerClock(connect(100, [10]).socket);
    const known = serverNow();
    noteServerTime(9_999_999);
    expect(serverNow()).toBe(known);
  });

  it("asks nothing without a connection", () => {
    const { socket, emit } = connect(0, [10]);
    socket.connected = false;
    measureServerClock(socket);
    expect(emit).not.toHaveBeenCalled();
  });
});
