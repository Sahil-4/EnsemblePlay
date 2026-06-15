import { randomUUID } from "crypto";

class Message {
  id: string;
  timestamp: number;
  viewerSocketId: string;
  viewerDisplayName: string;
  content: string;

  constructor(
    timestamp: number,
    viewerSocketId: string,
    viewerDisplayName: string,
    content: string,
  ) {
    this.id = randomUUID();
    this.timestamp = timestamp;
    this.viewerSocketId = viewerSocketId;
    this.viewerDisplayName = viewerDisplayName;
    this.content = content;
  }

  getId() {
    return this.id;
  }

  getContent() {
    return this.content;
  }

  getTimestamp() {
    return this.timestamp;
  }

  getViewerSocketId() {
    return this.viewerSocketId;
  }

  getViewerDisplayName() {
    return this.viewerDisplayName;
  }
}

export default Message;
