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
  const { playerEvents, isRunning, followRoom, seekRoom, reportPosition, setDragging } =
    usePlayerControl(roomId, videoRef);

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

  // Shows a jump at once: the player reports its position only when it has got there.
  useEffect(() => {
    if (lastSynced !== null) setLiveTime(syncedTime);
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
    setLiveTime(roomTime(usePlaybackStore.getState(), data.duration));
    followRoom(data.duration);
  };

  const handleProgress = (data: OnProgressData) => {
    setLiveTime(data.currentTime);
    reportPosition(data.currentTime, data.playableDuration);
  };

  const handleVideoError = () => {
    setPlayerStatus("error");
  };

  const handleTogglePlay = () => {
    socket?.emit(isPlaying ? "pause" : "play", { roomId, playbackTime: liveTime });
  };

  const handleSeek = (targetTime: number) => {
    seekRoom(targetTime);
    setLiveTime(targetTime);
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
    handleDragChange: setDragging,
  };
}
