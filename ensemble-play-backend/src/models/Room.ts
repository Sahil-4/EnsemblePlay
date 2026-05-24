import Playback from "./Playback.js";
import type Message from "./Message.js";
import type Viewer from "./Viewer.js";
import { getRoomCode } from "../utils/index.js";

class Room {
  _id: string;
  host: Viewer;
  expiresAt: string;
  playbackInfo: Playback;
  viewers: Array<Viewer>;
  messages: Array<Message>;
  private password?: string;

  constructor(host: Viewer, expiryMs: number = 3 * 60 * 60 * 1000) {
    this._id = getRoomCode();
    this.host = host;
    this.expiresAt = new Date(Date.now() + expiryMs).toUTCString();
    this.playbackInfo = new Playback();
    this.viewers = new Array<Viewer>();
    this.messages = new Array<Message>();
  }

  getRoomId() {
    return this._id;
  }

  getHost() {
    return this.host;
  }

  setHost(viewer: Viewer) {
    this.host = viewer;
    return this;
  }

  getExpiresAt() {
    return this.expiresAt;
  }

  setPassword(password: string) {
    this.password = password;
    return this;
  }

  hasPassword(): boolean {
    return this.password !== undefined && this.password.length > 0;
  }

  checkPassword(pwd: string): boolean {
    return this.password === pwd;
  }

  getPlaybackInfo() {
    return this.playbackInfo;
  }

  setPlaybackRemoteURL(remoteURL: string) {
    this.playbackInfo.setRemoteURL(remoteURL);
    return this;
  }

  setPlaybackIsPlaying(isPlaying: boolean) {
    this.playbackInfo.setIsPlaying(isPlaying);
    return this;
  }

  setPlaybackCurrentTime(currentTime: number) {
    this.playbackInfo.setCurrentTime(currentTime);
    return this;
  }

  setPlaybackLastSynced(lastSynced: string) {
    this.playbackInfo.setLastSynced(lastSynced);
    return this;
  }

  getViewersList() {
    return this.viewers;
  }

  addViewer(viewer: Viewer) {
    this.viewers.push(viewer);
    return this;
  }

  removeViewer(viewerSocketId: string) {
    this.viewers = this.viewers.filter((viewer) => viewer.socketId !== viewerSocketId);
    return this;
  }

  setViewerIsReady(SocketId: string, state: boolean) {
    const viewer = this.viewers.find((viewer) => viewer.getSocketId() === SocketId);
    if (viewer) {
      viewer.setIsReady(state);
    }
    return this;
  }

  getMessagesList() {
    return this.messages;
  }

  addMessage(message: Message) {
    this.messages.push(message);
    return this;
  }

  toJSON() {
    return {
      _id: this._id,
      host: this.host,
      expiresAt: this.expiresAt,
      playbackInfo: this.playbackInfo,
      viewers: this.viewers,
      messages: this.messages,
    };
  }
}

export default Room;
