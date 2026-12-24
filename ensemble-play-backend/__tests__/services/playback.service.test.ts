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

    const host = new Viewer("host-socket", Date.now(), "Alice");
    room = new Room(host);
    roomRepo.save(room);
  });

  describe("setVideoSource", () => {
    const remote = { sourceType: "remote", remoteURL: "https://example.com/video.mp4" } as const;
    const local = { sourceType: "local", label: "movie.mp4", sizeBytes: 4096 } as const;

    it("sets the remote source on the room's playback", () => {
      service.setVideoSource(room.getRoomId(), remote);
      expect(room.getPlaybackInfo().getRemoteURL()).toBe(remote.remoteURL);
      expect(room.getPlaybackInfo().sourceType).toBe("remote");
    });

    it("sets a local source without a remoteURL", () => {
      service.setVideoSource(room.getRoomId(), local);
      const pb = room.getPlaybackInfo();
      expect(pb.sourceType).toBe("local");
      expect(pb.remoteURL).toBeNull();
      expect(pb.label).toBe("movie.mp4");
      expect(pb.sizeBytes).toBe(4096);
    });

    it("returns the source and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.setVideoSource(room.getRoomId(), local);
      expect(result).toMatchObject(local);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("switching local -> remote clears the local fields", () => {
      service.setVideoSource(room.getRoomId(), local);
      service.setVideoSource(room.getRoomId(), remote);
      const pb = room.getPlaybackInfo();
      expect(pb.label).toBeNull();
      expect(pb.sizeBytes).toBeNull();
      expect(pb.remoteURL).toBe(remote.remoteURL);
    });

    it("restarts at 0 on a new source but not when the same one is set again", () => {
      service.setVideoSource(room.getRoomId(), remote);
      service.seek(room.getRoomId(), 30);
      service.setVideoSource(room.getRoomId(), remote);
      expect(room.getPlaybackInfo().currentTime).toBe(30);

      service.setVideoSource(room.getRoomId(), local);
      expect(room.getPlaybackInfo().currentTime).toBe(0);
      expect(room.getPlaybackInfo().lastSynced).toBeNull();
    });

    it("a new source while playing starts from the announced serverTime", () => {
      service.play(room.getRoomId(), 30);
      const { serverTime } = service.setVideoSource(room.getRoomId(), remote);
      expect(room.getPlaybackInfo()).toMatchObject({
        isPlaying: true,
        currentTime: 0,
        lastSynced: serverTime,
      });
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.setVideoSource("bad-room", remote)).toThrow(ServiceError);
    });
  });

  describe("getServerTime", () => {
    it("returns the current time without a room", () => {
      const before = Date.now();
      const { serverTime } = service.getServerTime();
      expect(serverTime).toBeGreaterThanOrEqual(before);
      expect(serverTime).toBeLessThanOrEqual(Date.now());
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
      service.play(room.getRoomId(), 15.5);
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(true);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(15.5);
    });

    it("updates lastSynced to a non-null value", () => {
      service.play(room.getRoomId(), 0);
      expect(room.getPlaybackInfo().getLastSynced()).not.toBeNull();
    });

    it("returns the playbackTime and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.play(room.getRoomId(), 10);
      expect(result.playbackTime).toBe(10);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.play("bad-room", 0)).toThrow(ServiceError);
    });
  });

  describe("pause", () => {
    it("sets isPlaying to false and updates currentTime", () => {
      service.play(room.getRoomId(), 10);
      service.pause(room.getRoomId(), 10);
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(false);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(10);
    });

    it("returns the playbackTime and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.pause(room.getRoomId(), 20);
      expect(result.playbackTime).toBe(20);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.pause("bad-room", 0)).toThrow(ServiceError);
    });
  });

  describe("seek", () => {
    it("updates currentTime without changing isPlaying", () => {
      service.play(room.getRoomId(), 0);
      service.seek(room.getRoomId(), 45);
      expect(room.getPlaybackInfo().getIsPlaying()).toBe(true);
      expect(room.getPlaybackInfo().getCurrentTime()).toBe(45);
    });

    it("updates lastSynced", () => {
      service.seek(room.getRoomId(), 5);
      expect(room.getPlaybackInfo().getLastSynced()).not.toBeNull();
    });

    it("returns the playbackTime and a serverTime timestamp", () => {
      const before = Date.now();
      const result = service.seek(room.getRoomId(), 30);
      expect(result.playbackTime).toBe(30);
      expect(result.serverTime).toBeGreaterThanOrEqual(before);
    });

    it("throws ROOM_NOT_FOUND for an unknown room", () => {
      expect(() => service.seek("bad-room", 0)).toThrow(ServiceError);
    });
  });
});
