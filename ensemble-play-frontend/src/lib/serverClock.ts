import type { SocketClientT } from "../types/socket.types.ts";

/** One `time-sync` answer, in ms. */
export type ClockSample = {
  /** Server time minus this device's clock. */
  offset: number;
  roundTrip: number;
  /** When the answer came, on this device's clock. */
  at: number;
};

const SAMPLES_PER_ROUND = 8;
// Two quartz clocks drift apart by up to about 0.1 ms per second.
const DRIFT_PER_MS = 1e-4;

// Not `Date.now()`: that one jumps when the phone's time is changed.
const localNow = () => performance.now();

/**
 * The better of two samples. The answer can have been stamped anywhere within the round
 * trip, so half of it is the largest possible error, and an old sample loses accuracy.
 * Two samples that contradict each other mean a clock changed, and then the new one is right.
 */
export function betterSample(current: ClockSample | null, next: ClockSample): ClockSample {
  if (!current) return next;
  const currentError = current.roundTrip / 2 + (next.at - current.at) * DRIFT_PER_MS;
  const nextError = next.roundTrip / 2;
  const contradict = Math.abs(next.offset - current.offset) > currentError + nextError;
  return contradict || nextError <= currentError ? next : current;
}

let sample: ClockSample | null = null;
let guess: number | null = null;
let round = 0;

/**
 * The server's time in ms, at `at` on `performance.now()`'s clock. Until the server has
 * answered this is a guess: see `noteServerTime`, or else the phone's own time.
 */
export function serverNow(at: number = localNow()): number {
  const offset = sample?.offset ?? guess;
  return offset === null ? Date.now() - (localNow() - at) : at + offset;
}

/**
 * Takes a server event that just arrived as a hint of the server's time. Only used while
 * there is no `time-sync` answer (older servers): the least delayed event is the closest.
 */
export function noteServerTime(serverTime: number): void {
  guess = Math.max(guess ?? -Infinity, serverTime - localNow());
}

/**
 * Asks the server for its time, a few times in a row. Each answer triggers the next
 * question, without timers, so it also works while the app is not open. A server that
 * does not know the event never answers, which changes nothing.
 */
export function measureServerClock(socket: SocketClientT): void {
  const thisRound = ++round;
  let left = SAMPLES_PER_ROUND;
  const ask = () => {
    if (left-- <= 0 || !socket.connected) return;
    const askedAt = localNow();
    socket.emit("time-sync", {}, (response) => {
      const serverTime = response?.data?.serverTime;
      if (thisRound !== round || typeof serverTime !== "number") return;
      const at = localNow();
      const roundTrip = at - askedAt;
      sample = betterSample(sample, { offset: serverTime + roundTrip / 2 - at, roundTrip, at });
      ask();
    });
  };
  ask();
}

/** Whether the server has answered a `time-sync` before. */
export const isServerClockKnown = () => sample !== null;

export function resetServerClock(): void {
  sample = null;
  guess = null;
  round++;
}
