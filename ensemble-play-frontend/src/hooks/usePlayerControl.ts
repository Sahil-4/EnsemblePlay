import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, DeviceEventEmitter } from "react-native";
import type { ReactVideoEvents, VideoRef } from "react-native-video";

import { useSocket } from "./useSocket.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { decidePlayerChange } from "../lib/playerChange.ts";
import { roomTime } from "../lib/roomTime.ts";
import { buildVideoSource } from "../lib/videoSource.ts";

// How long after a command a different report from the player still counts as its echo.
const COMMAND_ECHO_MS = 1000;

type PlaybackState = ReturnType<typeof usePlaybackStore.getState>;

const uriOf = ({ sourceType, localUri, remoteURL }: PlaybackState) =>
  sourceType === "local" ? localUri : remoteURL;

const isAppOpen = () => AppState.currentState === "active";

/**
 * Keeps the player playing or paused as the room is, also in the small window and in the
 * background, and tells the room when someone presses play or pause outside the app's own
 * controls. Everything goes through `videoRef`: React Native applies no prop changes and
 * runs no timers while the app is not open.
 */
export function usePlayerControl(roomId: string, videoRef: RefObject<VideoRef | null>) {
  const socket = useSocket();
  /** The player is really playing: not stopped on this device only, and not at the end. */
  const [isRunning, setIsRunning] = useState(false);

  const player = useRef({
    loaded: false,
    duration: 0,
    /** Last report of any kind; also false while buffering. */
    reportedPlaying: false,
    /** Whether the player is told to play, as last seen. */
    playing: false,
    ended: false,
    audioLost: false,
    stoppedHere: false,
    awaitingEcho: false,
    commandAt: 0,
    /** A press on its way to the room, until the room's state agrees. */
    sent: null as boolean | null,
  }).current;

  const canSend = useCallback(
    () => !!socket?.connected && useRoomStore.getState().roomId === roomId,
    [socket, roomId]
  );

  /** Tells the player to do what this device should be doing now. */
  const applyRoom = useCallback(() => {
    const play = usePlaybackStore.getState().isPlaying && !player.stoppedHere;
    if (player.playing !== play || player.awaitingEcho) {
      player.awaitingEcho = true;
      player.commandAt = Date.now();
    }
    if (play) videoRef.current?.resume();
    else videoRef.current?.pause();
  }, [player, videoRef]);

  const stopHere = useCallback(() => {
    player.stoppedHere = true;
    setIsRunning(false);
    applyRoom();
  }, [player, applyRoom]);

  const seekTo = useCallback(
    (time: number) => {
      player.ended = false;
      videoRef.current?.seek(time);
    },
    [player, videoRef]
  );

  const catchUp = useCallback(() => {
    player.stoppedHere = false;
    seekTo(roomTime(usePlaybackStore.getState(), player.duration));
    applyRoom();
  }, [player, seekTo, applyRoom]);

  /** Call when a video has loaded, after seeking to the room's time. */
  const followRoom = useCallback(
    (duration: number) => {
      player.loaded = true;
      player.duration = duration;
      applyRoom();
    },
    [player, applyRoom]
  );

  const sendPress = useCallback(
    async (playing: boolean) => {
      player.sent = playing;
      player.stoppedHere = false;
      const playbackTime = await videoRef.current?.getCurrentPosition().catch(() => null);
      // The room may have changed, or gone, during the lookup.
      if (player.sent !== playing) return;
      if (typeof playbackTime !== "number" || !canSend()) {
        player.sent = null;
        applyRoom();
        return;
      }
      socket?.emit(playing ? "play" : "pause", { roomId, playbackTime });
    },
    [player, videoRef, canSend, applyRoom, socket, roomId]
  );

  const handlePlayerReady = useCallback(() => {
    const playing = player.reportedPlaying;
    const roomPlaying = usePlaybackStore.getState().isPlaying;
    if (playing === roomPlaying) player.sent = null;
    const answer = decidePlayerChange({
      playing,
      roomPlaying,
      loaded: player.loaded,
      canSend: canSend(),
      commandPending: player.awaitingEcho || Date.now() - player.commandAt < COMMAND_ECHO_MS,
      audioLost: player.audioLost,
      stoppedHere: player.stoppedHere,
      ended: player.ended,
      alreadySent: player.sent === playing,
    });
    player.playing = playing;
    setIsRunning(playing);
    if (playing) {
      player.audioLost = false;
      player.ended = false;
    }
    if (answer === "ignore") player.awaitingEcho = false;
    else if (answer === "send") sendPress(playing);
    else if (answer === "follow") applyRoom();
    else if (answer === "catchUp") catchUp();
    else stopHere();
  }, [player, canSend, sendPress, applyRoom, catchUp, stopHere]);

  // The library reports in a fixed order: the new state, then why. "Ready for display"
  // follows only if the player could play, so not playing then means it was paused.
  const playerEvents = useMemo<ReactVideoEvents>(
    () => ({
      onLoadStart: () => {
        player.loaded = false;
        player.ended = false;
      },
      onPlaybackStateChanged: ({ isPlaying }) => {
        player.reportedPlaying = isPlaying;
      },
      onReadyForDisplay: handlePlayerReady,
      onEnd: () => {
        player.ended = true;
        setIsRunning(false);
      },
      onAudioFocusChanged: ({ hasAudioFocus }) => {
        player.audioLost = !hasAudioFocus;
      },
    }),
    [player, handlePlayerReady]
  );

  // Not an effect on rendered state: a room that ends takes the video away, and the player
  // must stop before React lets go of it.
  useEffect(
    () =>
      usePlaybackStore.subscribe((state, previous) => {
        const uri = uriOf(state);
        if (uri !== uriOf(previous) && !isAppOpen()) {
          player.loaded = false;
          // Without a video the notification goes too, so nothing can start it again.
          videoRef.current?.setSource(uri ? buildVideoSource(uri, roomId) : undefined);
        }
        if (state.isPlaying !== previous.isPlaying) {
          player.sent = null;
          if (isAppOpen()) player.stoppedHere = false;
          applyRoom();
        }
      }),
    [player, videoRef, roomId, applyRoom]
  );

  useEffect(() => {
    const closed = DeviceEventEmitter.addListener("popUpPlayerClosed", stopHere);
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active" || !player.loaded) return;
      if (player.stoppedHere && canSend()) catchUp();
      else applyRoom();
    });
    // The app stays disconnected until it is opened again: reconnecting needs a timer.
    const handleDisconnect = () => {
      if (!isAppOpen()) stopHere();
    };
    socket?.on("disconnect", handleDisconnect);
    return () => {
      closed.remove();
      appState.remove();
      socket?.off("disconnect", handleDisconnect);
    };
  }, [player, socket, canSend, stopHere, catchUp, applyRoom]);

  return { playerEvents, isRunning, followRoom, seekTo };
}
