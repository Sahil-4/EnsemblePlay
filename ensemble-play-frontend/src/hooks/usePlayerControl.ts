import { RefObject, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, DeviceEventEmitter } from "react-native";
import type { ReactVideoEvents, VideoRef } from "react-native-video";

import { useSocket } from "./useSocket.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { useRoomStore } from "@store/roomStore.ts";
import {
  correctDrift,
  FIRST_SEEK_COST,
  FIRST_SEEK_GAP_MS,
  MAX_SEEK_COST,
  nextSeekGap,
  SEEK_ABOVE,
  SEEK_AGAIN_ABOVE,
  seekCostSeen,
} from "../lib/driftCorrection.ts";
import { decidePlayerChange } from "../lib/playerChange.ts";
import { setPlayerSpeed } from "../lib/playerSpeed.ts";
import { roomTime } from "../lib/roomTime.ts";
import { isServerClockKnown, measureServerClock, serverNow } from "../lib/serverClock.ts";
import { buildVideoSource } from "../lib/videoSource.ts";

// How long after a command a different report from the player still counts as its echo.
const COMMAND_ECHO_MS = 1000;
// How long a seek made here may wait for the room's answer before the room wins again.
const SEEK_ANSWER_MS = 3000;
// How long the player must have been playing before its position can be trusted.
const SETTLE_MS = 300;
// A position that took longer to ask for is too inexact to act on.
const SLOW_ANSWER_MS = 60;
const CLOCK_CHECK_MS = 60_000;
// How long after a seek the player is still at about the same place.
const SAME_PLACE_MS = 10_000;
// Seconds. The player takes a seek as a 32-bit float and rounds it to a millisecond.
const SEEK_ROUNDING = 0.01;

// Kept from room to room, as it belongs to the device: the first seek counts most.
let seekCost = FIRST_SEEK_COST;

type PlaybackState = ReturnType<typeof usePlaybackStore.getState>;

const uriOf = ({ sourceType, localUri, remoteURL }: PlaybackState) =>
  sourceType === "local" ? localUri : remoteURL;

const isAppOpen = () => AppState.currentState === "active";

/**
 * Keeps the player playing or paused as the room is, also in the small window and in the
 * background, and tells the room when someone presses play or pause outside the app's own
 * controls. Also corrects the player when it drifts away from the room. Everything goes
 * through `videoRef` and runs on the player's own events: React Native applies no prop
 * changes and runs no timers while the app is not open.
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
    /** Last known position in seconds, and when that was. */
    position: 0,
    positionAt: 0,
    playingSince: 0,
    speed: 1,
    dragging: false,
    /** Targets of the last few seeks made by this code. Any other seek is a press. */
    ownSeeks: [] as number[],
    /** On the way to a seek's target: not playing on from there yet. */
    seeking: false,
    /** How far the last seek aimed ahead, until it is known how far off it was. */
    aimedAhead: null as number | null,
    /** What such seeks cost at this place, and when that was last seen. */
    costHere: FIRST_SEEK_COST,
    costHereAt: -Infinity,
    /** Seconds. The video is downloaded up to here. */
    bufferedTo: 0,
    /** Until then a seek made here waits for the room's answer. */
    seekSentUntil: 0,
    /** Counts what makes a position asked for before it worthless. */
    changes: 0,
    askedAt: -Infinity,
    correctedAt: -Infinity,
    seekGap: 0,
    clockCheckedAt: 0,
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

  const setSpeed = useCallback(
    (speed: number) => {
      if (speed === 1 && player.speed === 1) return;
      player.speed = speed;
      setPlayerSpeed(speed);
    },
    [player]
  );

  const stopHere = useCallback(() => {
    player.stoppedHere = true;
    setIsRunning(false);
    applyRoom();
  }, [player, applyRoom]);

  const seekTo = useCallback(
    (time: number) => {
      player.ended = false;
      player.changes++;
      player.position = time;
      player.positionAt = performance.now();
      player.ownSeeks = [...player.ownSeeks.slice(-4), time];
      player.seeking = true;
      player.aimedAhead = null;
      setSpeed(1);
      videoRef.current?.seek(time);
    },
    [player, videoRef, setSpeed]
  );

  /** Seeks to where the room will be when the player has got there, `cost` seconds later. */
  const seekAhead = useCallback(
    (cost: number) => {
      const time = roomTime(usePlaybackStore.getState(), player.duration);
      seekTo(Math.min(time + cost, player.duration));
      player.aimedAhead = cost;
    },
    [player, seekTo]
  );

  /** Goes to the room's time, unless the player is close enough to only be corrected. */
  const goToRoom = useCallback(() => {
    const state = usePlaybackStore.getState();
    const time = roomTime(state, player.duration);
    if (!state.isPlaying || player.stoppedHere) {
      seekTo(time);
      return;
    }
    const waiting = player.seeking || !player.reportedPlaying;
    const moved = waiting ? 0 : (performance.now() - player.positionAt) / 1000;
    const ahead = player.position + moved - time;
    // A seek under way aims ahead on purpose.
    if (ahead < -SEEK_ABOVE || ahead > SEEK_ABOVE + (waiting ? seekCost : 0)) {
      seekAhead(seekCost);
    }
  }, [player, seekTo, seekAhead]);

  const catchUp = useCallback(() => {
    player.stoppedHere = false;
    goToRoom();
    applyRoom();
  }, [player, goToRoom, applyRoom]);

  /** Call when a video has loaded. */
  const followRoom = useCallback(
    (duration: number) => {
      player.loaded = true;
      player.duration = duration;
      player.position = 0;
      player.positionAt = performance.now();
      // A late pick or join missed the last sync event.
      if (roomTime(usePlaybackStore.getState(), duration) > 0) goToRoom();
      applyRoom();
    },
    [player, goToRoom, applyRoom]
  );

  const sendSeek = useCallback(
    (playbackTime: number) => {
      player.seekSentUntil = performance.now() + SEEK_ANSWER_MS;
      socket?.emit("seek", { roomId, playbackTime });
    },
    [player, socket, roomId]
  );

  /** Seeks here and for everyone in the room. */
  const seekRoom = useCallback(
    (time: number) => {
      const { isPlaying } = usePlaybackStore.getState();
      const ahead = isPlaying && !player.stoppedHere ? seekCost : 0;
      seekTo(Math.min(time + ahead, player.duration));
      sendSeek(time);
    },
    [player, seekTo, sendSeek]
  );

  const mayCorrect = useCallback(() => {
    const { isPlaying, lastSynced } = usePlaybackStore.getState();
    const now = performance.now();
    return (
      isPlaying &&
      // A server that does not say since when can't be followed.
      lastSynced !== null &&
      player.loaded &&
      player.reportedPlaying &&
      !player.stoppedHere &&
      !player.ended &&
      !player.dragging &&
      now > player.seekSentUntil &&
      now - player.playingSince > SETTLE_MS
    );
  }, [player]);

  /** Compares the player with the room and wins back the difference. */
  const correct = useCallback(async () => {
    const asked = performance.now();
    // One question at a time, but one that was never answered must not block forever.
    if (!mayCorrect() || asked - player.askedAt < 1000) return;
    player.askedAt = asked;
    const { changes } = player;
    const position = await videoRef.current?.getCurrentPosition().catch(() => null);
    player.askedAt = -Infinity;
    const answered = performance.now();
    if (typeof position !== "number" || changes !== player.changes || !mayCorrect()) return;
    if (answered - asked > SLOW_ANSWER_MS) return;

    const now = serverNow((asked + answered) / 2);
    const time = roomTime(usePlaybackStore.getState(), player.duration, now);
    if (time >= player.duration) {
      setSpeed(1);
      return;
    }
    const drift = time - position;
    if (player.aimedAhead !== null) {
      const seen = seekCostSeen(player.aimedAhead, drift);
      // A key frame passed in between makes the next seek much cheaper. The average keeps
      // the player from landing behind and ahead in turn.
      const again = answered - player.costHereAt < SAME_PLACE_MS;
      player.costHere = again ? (player.costHere + seen) / 2 : seen;
      player.costHereAt = answered;
      player.aimedAhead = null;
      if (seen < MAX_SEEK_COST) seekCost = (seekCost + seen) / 2;
    }
    // What a seek costs depends on the place: more the further it is from a key frame.
    const samePlace = answered - player.costHereAt < SAME_PLACE_MS;
    const cost = samePlace ? player.costHere : seekCost;
    const sinceSeek = answered - player.correctedAt;
    // The long waits are for slow connections. Those never put the player ahead, and a seek
    // to what is downloaded already does not need them.
    const connectionSafe = drift < 0 || time + cost < player.bufferedTo;
    const gap = connectionSafe ? Math.min(player.seekGap, FIRST_SEEK_GAP_MS) : player.seekGap;
    const seekAbove = samePlace ? SEEK_AGAIN_ABOVE : SEEK_ABOVE;
    const answer = correctDrift(drift, player.speed, sinceSeek > gap ? seekAbove : Infinity);
    if (answer !== "seek") {
      setSpeed(answer);
      return;
    }
    player.seekGap = nextSeekGap(player.seekGap, sinceSeek);
    player.correctedAt = answered;
    seekAhead(cost);
  }, [player, videoRef, mayCorrect, setSpeed, seekAhead]);

  /** Call with every progress report of the player. */
  const reportPosition = useCallback(
    (time: number, bufferedTo: number) => {
      const now = performance.now();
      player.bufferedTo = bufferedTo;
      player.position = time;
      player.positionAt = now;
      if (socket && isServerClockKnown() && now - player.clockCheckedAt > CLOCK_CHECK_MS) {
        player.clockCheckedAt = now;
        measureServerClock(socket);
      }
      correct();
    },
    [player, socket, correct]
  );

  const setDragging = useCallback(
    (dragging: boolean) => {
      player.dragging = dragging;
      if (dragging) setSpeed(1);
    },
    [player, setSpeed]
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
        player.changes++;
        setSpeed(1);
      },
      onPlaybackStateChanged: ({ isPlaying }) => {
        player.reportedPlaying = isPlaying;
        player.changes++;
        if (isPlaying) {
          player.seeking = false;
          player.playingSince = performance.now();
        } else {
          setSpeed(1);
        }
      },
      // The notification and headsets seek the player directly.
      onSeek: ({ currentTime, seekTime }) => {
        const own = player.ownSeeks.some((time) => Math.abs(time - seekTime) < SEEK_ROUNDING);
        if (own || !player.loaded || player.ended || player.stoppedHere || !canSend()) return;
        player.position = currentTime;
        player.positionAt = performance.now();
        sendSeek(currentTime);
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
    [player, handlePlayerReady, setSpeed, canSend, sendSeek]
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
        const pressed = state.isPlaying !== previous.isPlaying;
        if (pressed) {
          player.sent = null;
          if (isAppOpen()) player.stoppedHere = false;
        }
        const moved =
          state.lastSynced !== previous.lastSynced || state.currentTime !== previous.currentTime;
        // A new video goes to the room's time once it has loaded.
        if (moved && player.loaded && uri === uriOf(previous) && state.lastSynced !== null) {
          player.seekSentUntil = 0;
          player.seekGap = 0;
          player.costHereAt = -Infinity;
          goToRoom();
        }
        if (pressed) applyRoom();
      }),
    [player, videoRef, roomId, goToRoom, applyRoom]
  );

  useEffect(() => {
    const closed = DeviceEventEmitter.addListener("popUpPlayerClosed", stopHere);
    const appState = AppState.addEventListener("change", (state) => {
      if (state !== "active") setSpeed(1);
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
  }, [player, socket, canSend, stopHere, catchUp, applyRoom, setSpeed]);

  return { playerEvents, isRunning, followRoom, seekRoom, reportPosition, setDragging };
}
