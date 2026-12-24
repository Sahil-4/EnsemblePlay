import Playback from "../../src/models/Playback.js";

describe("Playback", () => {
  let playback: Playback;

  beforeEach(() => {
    playback = new Playback();
  });

  it("initializes with default values", () => {
    expect(playback.sourceType).toBe("remote");
    expect(playback.remoteURL).toBeNull();
    expect(playback.label).toBeNull();
    expect(playback.sizeBytes).toBeNull();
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

  describe("setSource", () => {
    it("stores a local source with no remoteURL", () => {
      playback.setSource({ sourceType: "local", label: "movie.mp4", sizeBytes: 1234 });
      expect(playback.sourceType).toBe("local");
      expect(playback.remoteURL).toBeNull();
      expect(playback.label).toBe("movie.mp4");
      expect(playback.sizeBytes).toBe(1234);
    });

    it("a remote source replaces a previous local one", () => {
      playback.setSource({ sourceType: "local", label: "movie.mp4", sizeBytes: 1234 });
      playback.setSource({ sourceType: "remote", remoteURL: "https://example.com/v.mp4" });
      expect(playback.sourceType).toBe("remote");
      expect(playback.remoteURL).toBe("https://example.com/v.mp4");
      expect(playback.label).toBeNull();
      expect(playback.sizeBytes).toBeNull();
    });

    it("a local source replaces a previous remote one", () => {
      playback.setSource({ sourceType: "remote", remoteURL: "https://example.com/v.mp4" });
      playback.setSource({ sourceType: "local", label: "a.mp4", sizeBytes: 5 });
      expect(playback.remoteURL).toBeNull();
    });

    it("returns this for chaining", () => {
      expect(playback.setSource({ sourceType: "local", label: "a", sizeBytes: 1 })).toBe(playback);
    });

    const local = { sourceType: "local", label: "a.mp4", sizeBytes: 5 } as const;
    const remote = { sourceType: "remote", remoteURL: "https://example.com/v.mp4" } as const;

    it.each([
      ["sourceType", local, remote],
      ["remoteURL", remote, { ...remote, remoteURL: "https://example.com/w.mp4" }],
      ["label", local, { ...local, label: "b.mp4" }],
      ["sizeBytes", local, { ...local, sizeBytes: 6 }],
    ])("resets the position when %s changes, keeping isPlaying", (_field, first, next) => {
      playback.setSource(first).setIsPlaying(true).setCurrentTime(42).setLastSynced(1000);

      playback.setSource(next, 5000);

      expect(playback.currentTime).toBe(0);
      expect(playback.lastSynced).toBe(5000);
      expect(playback.isPlaying).toBe(true);
    });

    it("has no sync time for a new source while paused", () => {
      playback.setSource(local).setCurrentTime(42).setLastSynced(1000);

      playback.setSource(remote, 5000);

      expect(playback.currentTime).toBe(0);
      expect(playback.lastSynced).toBeNull();
      expect(playback.isPlaying).toBe(false);
    });

    it.each([
      ["local", local],
      ["remote", remote],
    ])("keeps the position when the identical %s source is set again", (_type, source) => {
      playback.setSource(source).setCurrentTime(42).setLastSynced(1000);

      playback.setSource({ ...source });

      expect(playback.currentTime).toBe(42);
      expect(playback.lastSynced).toBe(1000);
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
      const ts = 1704067200000;
      playback.setLastSynced(ts);
      expect(playback.getLastSynced()).toBe(ts);
    });

    it("returns this for chaining", () => {
      expect(playback.setLastSynced(1704067200000)).toBe(playback);
    });
  });

  it("supports full chained setter call", () => {
    const ts = 1704067200000;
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
