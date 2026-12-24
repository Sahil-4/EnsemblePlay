import {
  decidePlayerChange,
  type PlayerChange,
  type PlayerChangeAnswer,
} from "../../src/lib/playerChange.ts";

const paused = (more: Partial<PlayerChange> = {}): PlayerChange => ({
  playing: false,
  roomPlaying: true,
  loaded: true,
  canSend: true,
  commandPending: false,
  audioLost: false,
  stoppedHere: false,
  ended: false,
  alreadySent: false,
  ...more,
});
const started = (more: Partial<PlayerChange> = {}) =>
  paused({ playing: true, roomPlaying: false, ...more });

describe("decidePlayerChange", () => {
  it.each<[string, PlayerChange, PlayerChangeAnswer]>([
    ["pause pressed", paused(), "send"],
    ["play pressed", started(), "send"],
    ["play pressed at the end of a paused room", started({ ended: true }), "send"],
    ["the same press seen again", paused({ alreadySent: true }), "ignore"],
    ["already as the room is, paused", paused({ roomPlaying: false }), "ignore"],
    ["already as the room is, playing", started({ roomPlaying: true }), "ignore"],
    ["a video still loading", paused({ loaded: false }), "ignore"],
    ["a video still loading, playing", started({ loaded: false }), "ignore"],
    ["an own command on its way, paused", paused({ commandPending: true }), "follow"],
    ["an own command on its way, playing", started({ commandPending: true }), "follow"],
    ["another app took the sound", paused({ audioLost: true }), "stopHere"],
    ["paused without a connection", paused({ canSend: false }), "stopHere"],
    ["play pressed without a connection", started({ canSend: false }), "follow"],
    ["stopped here, as intended", paused({ stoppedHere: true }), "ignore"],
    ["play pressed after a stop here", started({ roomPlaying: true, stoppedHere: true }), "catchUp"],
    [
      "play pressed after a stop here, no connection",
      started({ roomPlaying: true, stoppedHere: true, canSend: false }),
      "follow",
    ],
    [
      "a late report while stopping here",
      started({ roomPlaying: true, stoppedHere: true, commandPending: true }),
      "follow",
    ],
    ["play pressed at the end, room still playing", started({ roomPlaying: true, ended: true }), "catchUp"],
  ])("%s", (_name, change, answer) => {
    expect(decidePlayerChange(change)).toBe(answer);
  });

  it("sends only a change that disagrees with the room and has no other explanation", () => {
    const bools = [true, false];
    for (const playing of bools)
      for (const roomPlaying of bools)
        for (const loaded of bools)
          for (const canSend of bools)
            for (const commandPending of bools)
              for (const audioLost of bools)
                for (const alreadySent of bools) {
                  const answer = decidePlayerChange(
                    paused({
                      playing,
                      roomPlaying,
                      loaded,
                      canSend,
                      commandPending,
                      audioLost,
                      alreadySent,
                    })
                  );
                  const explained =
                    !loaded || !canSend || commandPending || alreadySent || (audioLost && !playing);
                  expect(answer === "send").toBe(playing !== roomPlaying && !explained);
                }
  });
});
