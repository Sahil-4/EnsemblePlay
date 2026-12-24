import { usePlaybackStore } from "../../src/store/playbackStore.ts";
import type { PlaybackData } from "../../src/types/socket.types.ts";

const mockPlaybackData = (overrides: Partial<PlaybackData> = {}): PlaybackData => ({
  remoteURL: "http://example.com/video.mp4",
  isPlaying: true,
  currentTime: 42,
  lastSynced: 1000,
  ...overrides,
});

beforeEach(() => {
  usePlaybackStore.getState().clearPlayback();
});

describe("playbackStore — initial state", () => {
  it("starts with all fields at their defaults", () => {
    const state = usePlaybackStore.getState();
    expect(state.remoteURL).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.currentTime).toBe(0);
    expect(state.lastSynced).toBeNull();
  });
});

describe("playbackStore — setPlayback", () => {
  it("sets all fields from a PlaybackData object", () => {
    const data = mockPlaybackData();
    usePlaybackStore.getState().setPlayback(data);
    const state = usePlaybackStore.getState();

    expect(state.remoteURL).toBe("http://example.com/video.mp4");
    expect(state.isPlaying).toBe(true);
    expect(state.currentTime).toBe(42);
    expect(state.lastSynced).toBe(1000);
  });

  it("sets remoteURL to null when PlaybackData has no source yet", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData({ remoteURL: null }));
    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });

  it("sets isPlaying to false when paused", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData({ isPlaying: false }));
    expect(usePlaybackStore.getState().isPlaying).toBe(false);
  });

  it("sets currentTime to zero", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData({ currentTime: 0 }));
    expect(usePlaybackStore.getState().currentTime).toBe(0);
  });

  it("sets lastSynced to null when server has not synced yet", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData({ lastSynced: null }));
    expect(usePlaybackStore.getState().lastSynced).toBeNull();
  });

  it("fully replaces previous playback state when called a second time", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().setPlayback(
      mockPlaybackData({ remoteURL: null, isPlaying: false, currentTime: 0, lastSynced: null }),
    );

    const state = usePlaybackStore.getState();
    expect(state.remoteURL).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.currentTime).toBe(0);
    expect(state.lastSynced).toBeNull();
  });

  it("overwrites fields previously set by individual setters", () => {
    // simulate client-side state built up via individual setters
    usePlaybackStore.getState().setRemoteURL("http://old.com/video.mp4");
    usePlaybackStore.getState().setPlaying(true);
    usePlaybackStore.getState().setCurrentTime(99);
    usePlaybackStore.getState().setLastSynced(500);

    // server sends authoritative playback state — must fully replace client state
    const serverState = mockPlaybackData({
      remoteURL: "http://new.com/video.mp4",
      isPlaying: false,
      currentTime: 10,
      lastSynced: 1234,
    });
    usePlaybackStore.getState().setPlayback(serverState);

    const state = usePlaybackStore.getState();
    expect(state.remoteURL).toBe("http://new.com/video.mp4");
    expect(state.isPlaying).toBe(false);
    expect(state.currentTime).toBe(10);
    expect(state.lastSynced).toBe(1234);
  });
});

describe("playbackStore — setRemoteURL", () => {
  it("sets the remoteURL field", () => {
    usePlaybackStore.getState().setRemoteURL("http://example.com/video.mp4");
    expect(usePlaybackStore.getState().remoteURL).toBe("http://example.com/video.mp4");
  });

  it("overwrites a previous remoteURL", () => {
    usePlaybackStore.getState().setRemoteURL("http://old.com/video.mp4");
    usePlaybackStore.getState().setRemoteURL("http://new.com/video.mp4");
    expect(usePlaybackStore.getState().remoteURL).toBe("http://new.com/video.mp4");
  });

  it("accepts an empty string without validation", () => {
    // store does not validate URLs — caller is responsible for passing a valid URL
    usePlaybackStore.getState().setRemoteURL("");
    expect(usePlaybackStore.getState().remoteURL).toBe("");
  });

  it("does not affect other fields", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().setRemoteURL("http://other.com/clip.mp4");

    expect(usePlaybackStore.getState().isPlaying).toBe(true);
    expect(usePlaybackStore.getState().currentTime).toBe(42);
    expect(usePlaybackStore.getState().lastSynced).toBe(1000);
  });
});

describe("playbackStore — setPlaying", () => {
  it("sets isPlaying to true", () => {
    usePlaybackStore.getState().setPlaying(true);
    expect(usePlaybackStore.getState().isPlaying).toBe(true);
  });

  it("sets isPlaying to false", () => {
    usePlaybackStore.getState().setPlaying(true);
    usePlaybackStore.getState().setPlaying(false);
    expect(usePlaybackStore.getState().isPlaying).toBe(false);
  });

  it("is idempotent when called with true while already true", () => {
    usePlaybackStore.getState().setPlaying(true);
    usePlaybackStore.getState().setPlaying(true);
    expect(usePlaybackStore.getState().isPlaying).toBe(true);
  });

  it("is idempotent when called with false while already false", () => {
    usePlaybackStore.getState().setPlaying(false);
    expect(usePlaybackStore.getState().isPlaying).toBe(false);
  });

  it("does not affect other fields", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().setPlaying(false);

    expect(usePlaybackStore.getState().remoteURL).toBe("http://example.com/video.mp4");
    expect(usePlaybackStore.getState().currentTime).toBe(42);
    expect(usePlaybackStore.getState().lastSynced).toBe(1000);
  });
});

describe("playbackStore — setCurrentTime", () => {
  it("sets currentTime to a positive value", () => {
    usePlaybackStore.getState().setCurrentTime(120);
    expect(usePlaybackStore.getState().currentTime).toBe(120);
  });

  it("sets currentTime to zero", () => {
    usePlaybackStore.getState().setCurrentTime(120);
    usePlaybackStore.getState().setCurrentTime(0);
    expect(usePlaybackStore.getState().currentTime).toBe(0);
  });

  it("sets currentTime to a fractional second (real playback position)", () => {
    usePlaybackStore.getState().setCurrentTime(42.567);
    expect(usePlaybackStore.getState().currentTime).toBe(42.567);
  });

  it("sets currentTime to a large value (long video)", () => {
    usePlaybackStore.getState().setCurrentTime(7200);
    expect(usePlaybackStore.getState().currentTime).toBe(7200);
  });

  it("accepts a negative value without validation", () => {
    // store does not clamp values — caller is responsible for valid seek positions
    usePlaybackStore.getState().setCurrentTime(-1);
    expect(usePlaybackStore.getState().currentTime).toBe(-1);
  });

  it("overwrites a previous currentTime", () => {
    usePlaybackStore.getState().setCurrentTime(10);
    usePlaybackStore.getState().setCurrentTime(99);
    expect(usePlaybackStore.getState().currentTime).toBe(99);
  });

  it("does not affect other fields", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().setCurrentTime(999);

    expect(usePlaybackStore.getState().remoteURL).toBe("http://example.com/video.mp4");
    expect(usePlaybackStore.getState().isPlaying).toBe(true);
    expect(usePlaybackStore.getState().lastSynced).toBe(1000);
  });
});

describe("playbackStore — setLastSynced", () => {
  it("sets lastSynced to a timestamp", () => {
    usePlaybackStore.getState().setLastSynced(5000);
    expect(usePlaybackStore.getState().lastSynced).toBe(5000);
  });

  it("overwrites a previous lastSynced value", () => {
    usePlaybackStore.getState().setLastSynced(1000);
    usePlaybackStore.getState().setLastSynced(2000);
    expect(usePlaybackStore.getState().lastSynced).toBe(2000);
  });

  it("sets lastSynced to zero (epoch boundary)", () => {
    usePlaybackStore.getState().setLastSynced(0);
    expect(usePlaybackStore.getState().lastSynced).toBe(0);
  });

  it("does not affect other fields", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().setLastSynced(9999);

    expect(usePlaybackStore.getState().remoteURL).toBe("http://example.com/video.mp4");
    expect(usePlaybackStore.getState().isPlaying).toBe(true);
    expect(usePlaybackStore.getState().currentTime).toBe(42);
  });
});

describe("playbackStore — clearPlayback", () => {
  it("resets all fields to initial state", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().clearPlayback();

    const state = usePlaybackStore.getState();
    expect(state.remoteURL).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.currentTime).toBe(0);
    expect(state.lastSynced).toBeNull();
  });

  it("is safe to call when already at initial state", () => {
    expect(() => usePlaybackStore.getState().clearPlayback()).not.toThrow();

    const state = usePlaybackStore.getState();
    expect(state.remoteURL).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.currentTime).toBe(0);
    expect(state.lastSynced).toBeNull();
  });

  it("is idempotent — calling twice leaves state at initial", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().clearPlayback();
    usePlaybackStore.getState().clearPlayback();

    expect(usePlaybackStore.getState().remoteURL).toBeNull();
    expect(usePlaybackStore.getState().currentTime).toBe(0);
  });

  it("also resets fields changed via individual setters after setPlayback", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    usePlaybackStore.getState().setCurrentTime(999);
    usePlaybackStore.getState().setPlaying(false);
    usePlaybackStore.getState().clearPlayback();

    expect(usePlaybackStore.getState().currentTime).toBe(0);
    expect(usePlaybackStore.getState().isPlaying).toBe(false);
    expect(usePlaybackStore.getState().remoteURL).toBeNull();
  });
});

describe("playbackStore — local sources", () => {
  const localSource = { sourceType: "local", label: "movie.mp4", sizeBytes: 4096 } as const;

  it("defaults to a remote source with no local state", () => {
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("remote");
    expect(state.label).toBeNull();
    expect(state.sizeBytes).toBeNull();
    expect(state.localUri).toBeNull();
    expect(state.pendingLocal).toBeNull();
  });

  it("setPlayback treats a missing sourceType (older server) as remote", () => {
    usePlaybackStore.getState().setPlayback(mockPlaybackData());
    expect(usePlaybackStore.getState().sourceType).toBe("remote");
  });

  it("setPlayback carries sourceType, label and sizeBytes for late joiners", () => {
    usePlaybackStore
      .getState()
      .setPlayback(
        mockPlaybackData({ ...localSource, remoteURL: null, currentTime: 200, isPlaying: true })
      );
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("local");
    expect(state.remoteURL).toBeNull();
    expect(state.label).toBe("movie.mp4");
    expect(state.sizeBytes).toBe(4096);
    expect(state.localUri).toBeNull();
  });

  it("setSource(local) never sets localUri", () => {
    usePlaybackStore.getState().setSource(localSource);
    expect(usePlaybackStore.getState().localUri).toBeNull();
  });

  it("a remote source clears a previous local source and this device's pick", () => {
    const store = usePlaybackStore.getState();
    store.setSource(localSource);
    store.setLocalUri("content://picked/1");
    store.setSource({ sourceType: "remote", remoteURL: "http://x.com/v.mp4" });
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("remote");
    expect(state.remoteURL).toBe("http://x.com/v.mp4");
    expect(state.label).toBeNull();
    expect(state.sizeBytes).toBeNull();
    expect(state.localUri).toBeNull();
  });

  it("setRemoteURL also clears local source state", () => {
    const store = usePlaybackStore.getState();
    store.setSource(localSource);
    store.setLocalUri("content://picked/1");
    store.setRemoteURL("http://x.com/v.mp4");
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("remote");
    expect(state.localUri).toBeNull();
    expect(state.label).toBeNull();
  });

  it("a different local file from the host clears this device's pick", () => {
    const store = usePlaybackStore.getState();
    store.setSource(localSource);
    store.setLocalUri("content://picked/1");
    store.setSource({ sourceType: "local", label: "other.mp4", sizeBytes: 99 });
    expect(usePlaybackStore.getState().localUri).toBeNull();
  });

  it("the same local file announced again keeps this device's pick", () => {
    const store = usePlaybackStore.getState();
    store.setSource(localSource);
    store.setLocalUri("content://picked/1");
    store.setSource(localSource);
    expect(usePlaybackStore.getState().localUri).toBe("content://picked/1");
  });

  it("promotes a matching pending host pick to localUri on the server echo", () => {
    const store = usePlaybackStore.getState();
    store.setPendingLocal({ uri: "content://host/1", label: "movie.mp4", sizeBytes: 4096 });
    expect(usePlaybackStore.getState().localUri).toBeNull();
    store.setSource(localSource);
    const state = usePlaybackStore.getState();
    expect(state.localUri).toBe("content://host/1");
    expect(state.pendingLocal).toBeNull();
  });

  it("does not promote a pending pick when the echo is for a different file", () => {
    const store = usePlaybackStore.getState();
    store.setPendingLocal({ uri: "content://host/1", label: "movie.mp4", sizeBytes: 4096 });
    store.setSource({ sourceType: "local", label: "someone-else.mp4", sizeBytes: 1 });
    const state = usePlaybackStore.getState();
    expect(state.localUri).toBeNull();
    expect(state.pendingLocal).toBeNull();
  });

  it("clearPlayback resets local state", () => {
    const store = usePlaybackStore.getState();
    store.setSource(localSource);
    store.setLocalUri("content://picked/1");
    store.setPendingLocal({ uri: "x", label: "a", sizeBytes: 1 });
    store.clearPlayback();
    const state = usePlaybackStore.getState();
    expect(state.sourceType).toBe("remote");
    expect(state.localUri).toBeNull();
    expect(state.pendingLocal).toBeNull();
  });
});

describe("playbackStore — position on source change", () => {
  it("resets the synced position when the source changes", () => {
    const store = usePlaybackStore.getState();
    store.setSource({ sourceType: "remote", remoteURL: "http://a.com/a.mp4" });
    store.setCurrentTime(25);
    store.setLastSynced(1);
    store.setSource({ sourceType: "remote", remoteURL: "http://b.com/b.mp4" });
    const state = usePlaybackStore.getState();
    expect(state.currentTime).toBe(0);
    expect(state.lastSynced).toBeGreaterThan(1);
  });

  it("times a changed source from the server's stamp", () => {
    const store = usePlaybackStore.getState();
    store.setSource({ sourceType: "remote", remoteURL: "http://a.com/a.mp4", serverTime: 4000 });
    expect(usePlaybackStore.getState().lastSynced).toBe(4000);
    store.setSource({ sourceType: "remote", remoteURL: "http://a.com/a.mp4", serverTime: 9000 });
    expect(usePlaybackStore.getState().lastSynced).toBe(4000);
  });

  it("resets the position when switching between local and remote", () => {
    const store = usePlaybackStore.getState();
    store.setSource({ sourceType: "local", label: "a.mp4", sizeBytes: 5 });
    store.setCurrentTime(45);
    store.setSource({ sourceType: "remote", remoteURL: "http://b.com/b.mp4" });
    expect(usePlaybackStore.getState().currentTime).toBe(0);
  });

  it("keeps the position when the same source is announced again", () => {
    const store = usePlaybackStore.getState();
    store.setSource({ sourceType: "local", label: "a.mp4", sizeBytes: 5 });
    store.setCurrentTime(45);
    store.setLastSynced(7);
    store.setSource({ sourceType: "local", label: "a.mp4", sizeBytes: 5 });
    const state = usePlaybackStore.getState();
    expect(state.currentTime).toBe(45);
    expect(state.lastSynced).toBe(7);
  });
});

describe("playbackStore — syncTo", () => {
  it("changes everything at once and keeps the play state when a seek does not name it", () => {
    usePlaybackStore.getState().clearPlayback();
    const seen: unknown[] = [];
    const stop = usePlaybackStore.subscribe(({ isPlaying, currentTime, lastSynced }) =>
      seen.push([isPlaying, currentTime, lastSynced])
    );
    usePlaybackStore.getState().syncTo({ isPlaying: true, currentTime: 12, lastSynced: 1000 });
    usePlaybackStore.getState().syncTo({ currentTime: 40, lastSynced: 2000 });
    stop();
    expect(seen).toEqual([
      [true, 12, 1000],
      [true, 40, 2000],
    ]);
  });
});
