import Viewer from "../../src/models/Viewer.js";

describe("Viewer", () => {
  const SOCKET_ID = "socket-abc";
  const JOINED_AT = "Mon, 01 Jan 2024 00:00:00 GMT";
  const DISPLAY_NAME = "Alice";

  let viewer: Viewer;

  beforeEach(() => {
    viewer = new Viewer(SOCKET_ID, JOINED_AT, DISPLAY_NAME);
  });

  it("initialises all fields from constructor arguments", () => {
    expect(viewer.socketId).toBe(SOCKET_ID);
    expect(viewer.joinedAt).toBe(JOINED_AT);
    expect(viewer.displayName).toBe(DISPLAY_NAME);
    expect(viewer.isReady).toBe(false);
  });

  it("getSocketId returns socketId", () => {
    expect(viewer.getSocketId()).toBe(SOCKET_ID);
  });

  it("getJoinedAt returns joinedAt", () => {
    expect(viewer.getJoinedAt()).toBe(JOINED_AT);
  });

  it("getDisplayName returns displayName", () => {
    expect(viewer.getDisplayName()).toBe(DISPLAY_NAME);
  });

  it("getIsReady returns false by default", () => {
    expect(viewer.getIsReady()).toBe(false);
  });

  it("setIsReady updates isReady to true", () => {
    viewer.setIsReady(true);
    expect(viewer.getIsReady()).toBe(true);
  });

  it("setIsReady can toggle back to false", () => {
    viewer.setIsReady(true);
    viewer.setIsReady(false);
    expect(viewer.getIsReady()).toBe(false);
  });

  it("setIsReady returns this for chaining", () => {
    expect(viewer.setIsReady(true)).toBe(viewer);
  });
});
