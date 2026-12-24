/** Seconds. Differences below this are left alone: no one notices, and measuring has noise. */
const START_ABOVE = 0.025;
/** Seconds. A running correction goes on until here, so it does not switch on and off. */
const STOP_BELOW = 0.01;
/**
 * Seconds. Below this a seek is not worth it: it stops the video, and misses by up to 0.4 s
 * itself because its cost depends on the place. Speed alone wins this back in a few seconds.
 */
export const SEEK_ABOVE = 0.35;
/**
 * Seconds. Soon after a seek the cost at this place is known, so another one lands better.
 * Up to here speed is as good: it gets the player within 0.15 s in two seconds.
 */
export const SEEK_AGAIN_ABOVE = 0.25;

const MAX_SPEED_PERCENT = 5;
/** The share of the difference to win back per second. More would overshoot, as a new speed is
 * heard only after the sound already waiting in the phone. */
const CATCH_UP_PER_SECOND = 0.5;

/**
 * What to do about `drift`, the seconds the player is behind the room (negative: ahead).
 * Answers "seek", only for more than `seekAbove`, or the speed to play at, 1 for no
 * correction.
 */
export function correctDrift(drift: number, speed: number, seekAbove: number): "seek" | number {
  const size = Math.abs(drift);
  if (size > seekAbove) return "seek";
  if (size < (speed === 1 ? START_ABOVE : STOP_BELOW)) return 1;
  const wanted = Math.round(size * CATCH_UP_PER_SECOND * 100);
  const percent = Math.sign(drift) * Math.min(MAX_SPEED_PERCENT, Math.max(1, wanted));
  // Each new speed makes the player rebuild its sound, so one percent is not worth a change.
  const current = Math.round((speed - 1) * 100);
  const keep = current * percent > 0 && Math.abs(percent - current) <= 1;
  return keep ? speed : 1 + percent / 100;
}

export const FIRST_SEEK_GAP_MS = 3_000;
const LONGEST_SEEK_GAP_MS = 60_000;

/**
 * How long to wait after a correcting seek before the next one. Doubles while seeks keep
 * being needed: on a slow connection each one empties the buffer and makes it worse.
 */
export function nextSeekGap(gap: number, sinceLastSeek: number): number {
  if (sinceLastSeek > gap + LONGEST_SEEK_GAP_MS) return FIRST_SEEK_GAP_MS;
  return Math.min(Math.max(gap * 2, FIRST_SEEK_GAP_MS), LONGEST_SEEK_GAP_MS);
}

/** Seconds a seek takes on this device before it has been measured. */
export const FIRST_SEEK_COST = 0.4;
export const MAX_SEEK_COST = 1.5;

/**
 * What a seek really cost, the time until the video played again: it aimed `ahead` of the
 * room and ended up `behind` it (negative: still ahead). `MAX_SEEK_COST` means that the
 * connection stalled, which says nothing about other seeks.
 */
export function seekCostSeen(ahead: number, behind: number): number {
  return Math.min(MAX_SEEK_COST, Math.max(0, ahead + behind));
}
