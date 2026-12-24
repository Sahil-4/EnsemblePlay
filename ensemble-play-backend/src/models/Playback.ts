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

  /**
   * Replaces the whole source so no field from the previous source type lingers.
   * A different source restarts at 0; re-setting the same one keeps the position.
   * `isPlaying` is never touched here: a playing room plays the new source from
   * `serverTime` on.
   */
  setSource(source: VideoSource, serverTime: number = Date.now()) {
    const next =
      source.sourceType === "local"
        ? { remoteURL: null, label: source.label, sizeBytes: source.sizeBytes }
        : { remoteURL: source.remoteURL, label: null, sizeBytes: null };
    const changed =
      source.sourceType !== this.sourceType ||
      next.remoteURL !== this.remoteURL ||
      next.label !== this.label ||
      next.sizeBytes !== this.sizeBytes;

    this.sourceType = source.sourceType;
    this.remoteURL = next.remoteURL;
    this.label = next.label;
    this.sizeBytes = next.sizeBytes;

    if (changed) {
      this.currentTime = 0;
      this.lastSynced = this.isPlaying ? serverTime : null;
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
