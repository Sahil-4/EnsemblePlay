export type VideoSource =
  | { sourceType: "remote"; remoteURL: string }
  | { sourceType: "local"; label: string; sizeBytes: number };

class Playback {
  sourceType: "remote" | "local";
  remoteURL: string | null;
  label: string | null;
  sizeBytes: number | null;
  isPlaying: boolean;
  currentTime: number;
  lastSynced: number | null;

  constructor() {
    this.sourceType = "remote";
    this.remoteURL = null;
    this.label = null;
    this.sizeBytes = null;
    this.isPlaying = false;
    this.currentTime = 0;
    this.lastSynced = null;
  }

  setRemoteURL(remoteURL: string) {
    this.remoteURL = remoteURL;
    return this;
  }

  /** Replaces the whole source so no field from the previous source type lingers. */
  setSource(source: VideoSource) {
    if (source.sourceType === "local") {
      this.sourceType = "local";
      this.remoteURL = null;
      this.label = source.label;
      this.sizeBytes = source.sizeBytes;
    } else {
      this.sourceType = "remote";
      this.remoteURL = source.remoteURL;
      this.label = null;
      this.sizeBytes = null;
    }
    return this;
  }

  getRemoteURL() {
    return this.remoteURL;
  }

  setIsPlaying(isPlaying: boolean) {
    this.isPlaying = isPlaying;
    return this;
  }

  getIsPlaying() {
    return this.isPlaying;
  }

  setCurrentTime(currentTime: number) {
    this.currentTime = currentTime;
    return this;
  }

  getCurrentTime() {
    return this.currentTime;
  }

  setLastSynced(lastSynced: number) {
    this.lastSynced = lastSynced;
    return this;
  }

  getLastSynced() {
    return this.lastSynced;
  }
}

export default Playback;
