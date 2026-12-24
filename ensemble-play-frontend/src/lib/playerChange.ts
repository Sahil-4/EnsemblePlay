/** What the player was seen doing, and what this device knows about the reason. */
export type PlayerChange = {
  /** The player is told to play. False only for a real pause, never for buffering or the end. */
  playing: boolean;
  roomPlaying: boolean;
  /** False until the current video has loaded. */
  loaded: boolean;
  /** Connected and still in the room. */
  canSend: boolean;
  /** One of this device's own commands may still be on its way to the player. */
  commandPending: boolean;
  /** Another app took the sound, which pauses the player. */
  audioLost: boolean;
  /** The player was stopped on this device only: window closed, audio lost, no connection. */
  stoppedHere: boolean;
  /** The video had reached its end, so playing means it started over. */
  ended: boolean;
  /** This press was sent already and the room has not answered yet. */
  alreadySent: boolean;
};

/**
 * - `ignore`: nothing to do
 * - `send`: someone pressed play or pause, tell the room
 * - `follow`: put the player back to what this device should be doing
 * - `catchUp`: go to the room's time and play on
 * - `stopHere`: accept that only this device is paused
 */
export type PlayerChangeAnswer = "ignore" | "send" | "follow" | "catchUp" | "stopHere";

/**
 * Decides what a change in the player means for the room. Only a press of play or pause
 * in the small window, the notification or on a headset may be sent. Anything in doubt
 * is not: phones that report their own changes would keep pausing each other.
 */
export function decidePlayerChange(change: PlayerChange): PlayerChangeAnswer {
  const { playing, roomPlaying } = change;
  // Loading ends with the room's state being applied, whatever was pressed before.
  if (!change.loaded) return "ignore";

  const restarted = playing && change.ended;
  if (playing === (roomPlaying && !change.stoppedHere) && !restarted) return "ignore";
  if (change.commandPending) return "follow";

  if (playing) {
    if (!change.canSend) return "follow";
    if (roomPlaying) return "catchUp";
  } else if (change.audioLost || !change.canSend) {
    return "stopHere";
  }
  return change.alreadySent ? "ignore" : "send";
}
