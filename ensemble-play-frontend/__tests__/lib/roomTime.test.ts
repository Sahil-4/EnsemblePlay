import { roomTime } from "../../src/lib/roomTime.ts";

describe("roomTime", () => {
  it("moves on while the room plays", () => {
    expect(roomTime({ isPlaying: true, currentTime: 10, lastSynced: 1000 }, 60, 6000)).toBe(15);
  });

  it("stands still while the room is paused or was never synced", () => {
    expect(roomTime({ isPlaying: false, currentTime: 10, lastSynced: 1000 }, 60, 6000)).toBe(10);
    expect(roomTime({ isPlaying: true, currentTime: 10, lastSynced: null }, 60, 6000)).toBe(10);
  });

  it("stays inside the video", () => {
    expect(roomTime({ isPlaying: true, currentTime: 50, lastSynced: 0 }, 60, 90_000)).toBe(60);
  });

  it("does not go back when the server's clock is ahead", () => {
    expect(roomTime({ isPlaying: true, currentTime: 10, lastSynced: 9000 }, 60, 6000)).toBe(10);
  });
});
