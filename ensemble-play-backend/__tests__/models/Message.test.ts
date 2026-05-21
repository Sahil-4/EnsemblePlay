import Message from "../../src/models/Message.js";

describe("Message", () => {
  const TIMESTAMP = "Mon, 01 Jan 2024 00:00:00 GMT";
  const SOCKET_ID = "socket-abc";
  const DISPLAY_NAME = "Alice";
  const CONTENT = "hello world";

  let message: Message;

  beforeEach(() => {
    message = new Message(TIMESTAMP, SOCKET_ID, DISPLAY_NAME, CONTENT);
  });

  it("initialises all fields from constructor arguments", () => {
    expect(message.timestamp).toBe(TIMESTAMP);
    expect(message.viewerSocketId).toBe(SOCKET_ID);
    expect(message.viewerDisplayName).toBe(DISPLAY_NAME);
    expect(message.content).toBe(CONTENT);
  });

  it("getContent returns content", () => {
    expect(message.getContent()).toBe(CONTENT);
  });

  it("getTimestamp returns timestamp", () => {
    expect(message.getTimestamp()).toBe(TIMESTAMP);
  });

  it("getViewerSocketId returns viewerSocketId", () => {
    expect(message.getViewerSocketId()).toBe(SOCKET_ID);
  });

  it("getViewerDisplayName returns viewerDisplayName", () => {
    expect(message.getViewerDisplayName()).toBe(DISPLAY_NAME);
  });
});
