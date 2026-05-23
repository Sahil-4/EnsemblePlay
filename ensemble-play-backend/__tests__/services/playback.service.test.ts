import PlaybackService from "../../src/services/playback.service.js";
import type { RoomRepository } from "../../src/repositories/room.repository.js";
import { ServiceError } from "../../src/services/errors.js";
import Room from "../../src/models/Room.js";
import Viewer from "../../src/models/Viewer.js";

describe("PlaybackService", () => {
  let roomRepo: RoomRepository;
  let service: PlaybackService;
  let room: Room;

  beforeEach(() => {
    const store = new Map<string, Room>();
    roomRepo = {
      save: (r) => {
        store.set(r.getRoomId(), r);
        return r;
      },
      get: (id) => store.get(id),
      delete: (id) => store.delete(id),
      getAll: () => [...store.values()],
    };
    service = new PlaybackService(roomRepo);

    const host = new Viewer("host-socket", new Date().toUTCString(), "Alice");
    room = new Room(host);
    roomRepo.save(room);
  });

  describe("setVideoSource", () => {
    it("sets the remoteURL on the room's playback", () => {
      const url = "https://example.com/video.mp4";
      service.setVideoSource(room.getRoomId(), url);
      expect(room.getPlaybackInfo().getRemoteURL()).toBe(url);
    });

    it("returns the remoteURL and a serverTime timestamp", () => {
      const url = "https://example.com/video.mp4";
      const before = Date.now();
      const result = service.setVideoSource(room.getRoomId(), url);
      expect(result.remoteURL).toBe(url);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.setVideoSource("bad-room", "url")).toThrow(ServiceError);
    });
  });

  describe("getPlaybackInfo", () => {
    it("returns the room's playback object", () => {
      const result = service.getPlaybackInfo(room.getRoomId());
      expect(result.playback).toBe(room.getPlaybackInfo());
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.getPlaybackInfo("bad-room")).toThrow(ServiceError);
    });
  });

  describe("play", () => {
    it("sets isPlaying to true and updates currentTime", () => {
      service.play(room.getRoomId(), 15.5, "host-socket");
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(true);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(15.5);
    });

    it("updates lastSynced to a non-null value", () => {
      service.play(room.getRoomId(), 0, "host-socket");
      expect(room.getPlaybackInfo().getLastSynced()).not.toBeNull();
    });

    it("returns the playbackTime and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.play(room.getRoomId(), 10, "host-socket");
      expect(result.playbackTime).toBe(10);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.play("bad-room", 0, "host-socket")).toThrow(ServiceError);
    });

    it("throws FORBIDDEN when a non-host calls play", () => {
      expect(() => service.play(room.getRoomId(), 0, "viewer-socket")).toThrow(ServiceError);
    });
  });

  describe("pause", () => {
    it("sets isPlaying to false and updates currentTime", () => {
      service.play(room.getRoomId(), 10, "host-socket");
      service.pause(room.getRoomId(), 10, "host-socket");
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(false);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(10);
    });

    it("returns the playbackTime and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.pause(room.getRoomId(), 20, "host-socket");
      expect(result.playbackTime).toBe(20);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.pause("bad-room", 0, "host-socket")).toThrow(ServiceError);
    });

    it("throws FORBIDDEN when a non-host calls pause", () => {
      expect(() => service.pause(room.getRoomId(), 0, "viewer-socket")).toThrow(ServiceError);
    });
  });

  describe("seek", () => {
    it("updates currentTime without changing isPlaying", () => {
      service.play(room.getRoomId(), 0, "host-socket");
      service.seek(room.getRoomId(), 45, "host-socket");
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(true);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(45);
    });

    it("updates lastSynced", () => {
      service.seek(room.getRoomId(), 5, "host-socket");
      expect(room.getPlaybackInfo().getLastSynced()).not.toBeNull();
    });

    it("returns the playbackTime and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.seek(room.getRoomId(), 30, "host-socket");
      expect(result.playbackTime).toBe(30);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.seek("bad-room", 0, "host-socket")).toThrow(ServiceError);
    });

    it("throws FORBIDDEN when a non-host calls seek", () => {
      expect(() => service.seek(room.getRoomId(), 0, "viewer-socket")).toThrow(ServiceError);
    });
  });
});
