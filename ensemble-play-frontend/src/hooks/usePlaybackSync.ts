import { useEffect, useRef, useState } from "react";
import type { OnLoadData, OnProgressData, VideoRef } from "react-native-video";
import { useShallow } from "zustand/react/shallow";

import { usePlayerControl } from "./usePlayerControl.ts";
import { useSocket } from "./useSocket.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import type { VideoBlockState } from "@components/VideoBlock/VideoBlock.tsx";
import { roomTime } from "../lib/roomTime.ts";

/**
 * Drives this device's player from the room's synced playback state, and sends
 * local play, pause and seek actions to the room.
 */
export function usePlaybackSync(roomId: string) {
  const socket = useSocket();
  const videoRef = useRef<VideoRef>(null);
  const { playerEvents, isRunning, followRoom, seekTo } = usePlayerControl(roomId, videoRef);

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
    seekTo(syncedTime);
    setLiveTime(syncedTime);
  }, [lastSynced, syncedTime, seekTo]);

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
    const time = roomTime(usePlaybackStore.getState(), data.duration);
    if (time > 0) {
      seekTo(time);
      setLiveTime(time);
    }
    followRoom(data.duration);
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
    seekTo(targetTime);
    setLiveTime(targetTime);
    socket?.emit("seek", { roomId, playbackTime: targetTime });
  };

  return {
    videoRef,
    playerEvents,
    /** Whether leaving the app now may shrink the video into a small window. */
    canPopUp: videoBlockState === "playing" && isRunning,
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
