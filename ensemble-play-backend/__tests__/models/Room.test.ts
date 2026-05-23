import Room from "../../src/models/Room.js";
import Viewer from "../../src/models/Viewer.js";
import Message from "../../src/models/Message.js";

describe("Room", () => {
  let host: Viewer;
  let room: Room;

  beforeEach(() => {
    host = new Viewer("host-socket", "Mon, 01 Jan 2024 00:00:00 GMT", "Alice");
    room = new Room(host);
  });

  it("generates a non-empty string room id", () => {
    expect(typeof room.getRoomId()).toBe("string");
    expect(room.getRoomId().length).toBeGreaterThan(0);
  });

  it("sets the host", () => {
    expect(room.getHost()).toBe(host);
  });

  it("setHost updates the host", () => {
    const newHost = new Viewer("new-socket", "ts", "Bob");
    room.setHost(newHost);
    expect(room.getHost()).toBe(newHost);
  });

  describe("password", () => {
    it("hasPassword returns false when no password is set", () => {
      expect(room.hasPassword()).toBe(false);
    });

    it("hasPassword returns true after setPassword", () => {
      room.setPassword("secret");
      expect(room.hasPassword()).toBe(true);
    });

    it("checkPassword returns true for the correct password", () => {
      room.setPassword("secret");
      expect(room.checkPassword("secret")).toBe(true);
    });

    it("checkPassword returns false for the wrong password", () => {
      room.setPassword("secret");
      expect(room.checkPassword("wrong")).toBe(false);
    });
  });

  it("sets expiresAt approximately 3 hours from now", () => {
    const expiresAt = new Date(room.getExpiresAt());
    const diffHours = (expiresAt.getTime() - Date.now()) / (1000 * 60 * 60);
    expect(diffHours).toBeGreaterThan(2.9);
    expect(diffHours).toBeLessThan(3.1);
  });

  it("initializes with empty viewers and messages lists", () => {
    expect(room.getViewersList()).toEqual([]);
    expect(room.getMessagesList()).toEqual([]);
  });

  it("initializes playback with default values", () => {
    const pb = room.getPlaybackInfo();
    expect(pb.remoteURL).toBeNull();
    expect(pb.isPlaying).toBe(false);
    expect(pb.currentTime).toBe(0);
    expect(pb.lastSynced).toBeNull();
  });

  describe("viewer management", () => {
    it("addViewer appends viewer to the list", () => {
      const viewer = new Viewer("v1", "ts", "Bob");
      room.addViewer(viewer);
      expect(room.getViewersList()).toContain(viewer);
    });

    it("addViewer returns this for chaining", () => {
      expect(room.addViewer(new Viewer("v1", "ts", "Bob"))).toBe(room);
    });

    it("removeViewer removes the viewer by socketId", () => {
      const viewer = new Viewer("v1", "ts", "Bob");
      room.addViewer(viewer);
      room.removeViewer("v1");
      expect(room.getViewersList()).not.toContain(viewer);
    });

    it("removeViewer does not affect other viewers", () => {
      const v1 = new Viewer("v1", "ts", "Bob");
      const v2 = new Viewer("v2", "ts", "Carol");
      room.addViewer(v1).addViewer(v2);
      room.removeViewer("v1");
      expect(room.getViewersList()).toContain(v2);
      expect(room.getViewersList()).toHaveLength(1);
    });

    it("setViewerIsReady sets ready state for the matching viewer", () => {
      const viewer = new Viewer("v1", "ts", "Bob");
      room.addViewer(viewer);
      room.setViewerIsReady("v1", true);
      expect(viewer.getIsReady()).toBe(true);
      room.setViewerIsReady("v1", false);
      expect(viewer.getIsReady()).toBe(false);
    });

    it("setViewerIsReady does nothing for an unknown socketId", () => {
      expect(() => room.setViewerIsReady("unknown", true)).not.toThrow();
    });
  });

  describe("message management", () => {
    it("addMessage appends message to list", () => {
      const msg = new Message("ts", "v1", "Bob", "hi");
      room.addMessage(msg);
      expect(room.getMessagesList()).toContain(msg);
    });

    it("accumulates multiple messages in order", () => {
      const m1 = new Message("ts1", "v1", "Bob", "first");
      const m2 = new Message("ts2", "v1", "Bob", "second");
      room.addMessage(m1).addMessage(m2);
      expect(room.getMessagesList()).toEqual([m1, m2]);
    });
  });

  describe("playback delegation", () => {
    it("setPlaybackRemoteURL updates the playback remoteURL", () => {
      room.setPlaybackRemoteURL("https://example.com/video.mp4");
      expect(room.getPlaybackInfo().getRemoteURL()).toBe("https://example.com/video.mp4");
    });

    it("setPlaybackIsPlaying updates isPlaying", () => {
      room.setPlaybackIsPlaying(true);
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(true);
    });

    it("setPlaybackCurrentTime updates currentTime", () => {
      room.setPlaybackCurrentTime(30);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(30);
    });

    it("setPlaybackLastSynced updates lastSynced", () => {
      const ts = "Mon, 01 Jan 2024 00:00:00 GMT";
      room.setPlaybackLastSynced(ts);
      expect(room.getPlaybackInfo().getLastSynced()).toBe(ts);
    });

    it("all playback setters return this for chaining", () => {
      expect(room.setPlaybackRemoteURL("url")).toBe(room);
      expect(room.setPlaybackIsPlaying(true)).toBe(room);
      expect(room.setPlaybackCurrentTime(5)).toBe(room);
      expect(room.setPlaybackLastSynced("ts")).toBe(room);
    });
  });
});
