import { useEffect, useRef, useState } from "react";
import type { OnLoadData, OnProgressData, VideoRef } from "react-native-video";
import { useShallow } from "zustand/react/shallow";

import { useSocket } from "./useSocket.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import type { VideoBlockState } from "@components/VideoBlock/VideoBlock.tsx";

/**
 * Drives this device's player from the room's synced playback state, and sends
 * local play, pause and seek actions to the room.
 */
export function usePlaybackSync(roomId: string) {
  const socket = useSocket();
  const videoRef = useRef<VideoRef>(null);

  const {
    sourceType,
    remoteURL,
    localUri,
    isPlaying,
    lastSynced,
    currentTime: syncedTime,
  } = usePlaybackStore(
    useShallow((state) => ({
      sourceType: state.sourceType,
      remoteURL: state.remoteURL,
      localUri: state.localUri,
      isPlaying: state.isPlaying,
      lastSynced: state.lastSynced,
      currentTime: state.currentTime,
    }))
  );

  const [playerStatus, setPlayerStatus] = useState<"idle" | "ready" | "error">("idle");
  const [liveTime, setLiveTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // A local source plays this device's own pick, not a synced URL.
  const effectiveUri = sourceType === "local" ? localUri : remoteURL;
  const needsLocalPick = sourceType === "local" && !localUri;

  useEffect(() => {
    setPlayerStatus("idle");
    setLiveTime(0);
    setDuration(0);
  }, [effectiveUri]);

  // Follows the room's play/pause/seek events only. Never seek from `onProgress`:
  // the player would fight its own ticks.
  useEffect(() => {
    if (lastSynced === null) return;
    videoRef.current?.seek(syncedTime);
    setLiveTime(syncedTime);
  }, [lastSynced, syncedTime]);

  const videoBlockState: VideoBlockState = needsLocalPick
    ? "pick"
    : !effectiveUri
      ? "empty"
      : playerStatus === "error"
        ? "error"
        : playerStatus !== "ready"
          ? "loading"
          : isPlaying
            ? "playing"
            : "paused";

  const handleLoad = (data: OnLoadData) => {
    setDuration(data.duration);
    setPlayerStatus("ready");
    // A late pick or join missed the last sync event, so catch up once to where the
    // room is now instead of starting at 0:00.
    const elapsed = isPlaying && lastSynced !== null ? (Date.now() - lastSynced) / 1000 : 0;
    const roomTime = Math.min(syncedTime + Math.max(0, elapsed), data.duration);
    if (roomTime > 0) {
      videoRef.current?.seek(roomTime);
      setLiveTime(roomTime);
    }
  };

  const handleProgress = (data: OnProgressData) => {
    setLiveTime(data.currentTime);
  };

  const handleVideoError = () => {
    setPlayerStatus("error");
  };

  const handleTogglePlay = () => {
    socket?.emit(isPlaying ? "pause" : "play", { roomId, playbackTime: liveTime });
  };

  const handleSeek = (targetTime: number) => {
    videoRef.current?.seek(targetTime);
    setLiveTime(targetTime);
    socket?.emit("seek", { roomId, playbackTime: targetTime });
  };

  return {
    videoRef,
    videoBlockState,
    effectiveUri,
    isPlaying,
    liveTime,
    duration,
    handleLoad,
    handleProgress,
    handleVideoError,
    handleTogglePlay,
    handleSeek,
  };
}
