import Playback from "../../src/models/Playback.js";

describe("Playback", () => {
  let playback: Playback;

  beforeEach(() => {
    playback = new Playback();
  });

  it("initialises with default values", () => {
    expect(playback.remoteURL).toBeNull();
    expect(playback.isPlaying).toBe(false);
    expect(playback.currentTime).toBe(0);
    expect(playback.lastSynced).toBeNull();
  });

  describe("setRemoteURL", () => {
    it("updates remoteURL", () => {
      playback.setRemoteURL("https://example.com/video.mp4");
      expect(playback.getRemoteURL()).toBe("https://example.com/video.mp4");
    });

    it("returns this for chaining", () => {
      expect(playback.setRemoteURL("url")).toBe(playback);
    });
  });

  describe("setIsPlaying", () => {
    it("sets isPlaying to true", () => {
      playback.setIsPlaying(true);
      expect(playback.getIsPlaying()).toBe(true);
    });

    it("sets isPlaying back to false", () => {
      playback.setIsPlaying(true);
      playback.setIsPlaying(false);
      expect(playback.getIsPlaying()).toBe(false);
    });

    it("returns this for chaining", () => {
      expect(playback.setIsPlaying(true)).toBe(playback);
    });
  });

  describe("setCurrentTime", () => {
    it("updates currentTime", () => {
      playback.setCurrentTime(42.5);
      expect(playback.getCurrentTime()).toBe(42.5);
    });

    it("returns this for chaining", () => {
      expect(playback.setCurrentTime(10)).toBe(playback);
    });
  });

  describe("setLastSynced", () => {
    it("updates lastSynced", () => {
      const ts = "Mon, 01 Jan 2024 00:00:00 GMT";
      playback.setLastSynced(ts);
      expect(playback.getLastSynced()).toBe(ts);
    });

    it("returns this for chaining", () => {
      expect(playback.setLastSynced("ts")).toBe(playback);
    });
  });

  it("supports full chained setter call", () => {
    const ts = "Mon, 01 Jan 2024 00:00:00 GMT";
    playback
      .setRemoteURL("https://example.com/video.mp4")
      .setIsPlaying(true)
      .setCurrentTime(30)
      .setLastSynced(ts);

    expect(playback.getRemoteURL()).toBe("https://example.com/video.mp4");
    expect(playback.getIsPlaying()).toBe(true);
    expect(playback.getCurrentTime()).toBe(30);
    expect(playback.getLastSynced()).toBe(ts);
  });
});
