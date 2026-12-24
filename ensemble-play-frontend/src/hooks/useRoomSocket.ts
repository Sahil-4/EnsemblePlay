import { useEffect } from "react";

import { useSocket } from "./useSocket.ts";
import { useRoomStore } from "@store/roomStore.ts";
import { usePlaybackStore } from "@store/playbackStore.ts";
import { noteServerTime } from "../lib/serverClock.ts";

export function useRoomSocket(roomId: string | null): void {
  const socket = useSocket();

  const setRoom = useRoomStore((state) => state.setRoom);
  const clearRoom = useRoomStore((state) => state.clearRoom);
  const addViewer = useRoomStore((state) => state.addViewer);
  const removeViewer = useRoomStore((state) => state.removeViewer);
  const setViewerReady = useRoomStore((state) => state.setViewerReady);
  const setHost = useRoomStore((state) => state.setHost);
  const addMessage = useRoomStore((state) => state.addMessage);
  const setError = useRoomStore((state) => state.setError);
  const setEndedReason = useRoomStore((state) => state.setEndedReason);

  const setPlayback = usePlaybackStore((state) => state.setPlayback);
  const setSource = usePlaybackStore((state) => state.setSource);
  const setPendingLocal = usePlaybackStore((state) => state.setPendingLocal);
  const syncTo = usePlaybackStore((state) => state.syncTo);
  const clearPlayback = usePlaybackStore((state) => state.clearPlayback);

  useEffect(() => {
    if (!socket) return;

    // Read when the reply arrives. As a dependency it would subscribe again on every
    // change, after the one-shot listeners of the request that set it.
    const localDisplayName = () => useRoomStore.getState().displayName ?? "";

    const handleRoomCreated: Parameters<typeof socket.on<"room-created">>[1] = (response) => {
      if (!response.data) return;
      setRoom(response.data.room, localDisplayName(), true);
      setPlayback(response.data.room.playbackInfo);
    };

    const handleRoomJoinSuccess: Parameters<typeof socket.on<"room-join-success">>[1] = (
      response
    ) => {
      if (!response.data) return;
      const { room } = response.data;
      // The host can come back in through a code or link, e.g. from Home's recent rooms.
      setRoom(room, localDisplayName(), room.host.socketId === socket.id);
      setPlayback(room.playbackInfo);
    };

    const handleRoomJoinFailed: Parameters<typeof socket.on<"room-join-failed">>[1] = (
      response
    ) => {
      setError(response.error ?? response.data?.message ?? "Failed to join room");
    };

    const handleRoomDestroyed: Parameters<typeof socket.on<"room-destroyed">>[1] = () => {
      setEndedReason("destroyed");
      clearRoom();
      clearPlayback();
    };

    // The room is gone for this client: show why instead of a stale room.
    const loseRoom = () => {
      setEndedReason("connection-lost");
      clearRoom();
      clearPlayback();
    };

    // A reconnect gets a new socket id that is in no room, so a room held from
    // before the drop is lost. Every mounted instance of this hook runs this;
    // the first one clears the room, which makes the rest no-ops.
    const handleConnect = () => {
      const { roomId: activeRoomId, viewers } = useRoomStore.getState();
      if (!activeRoomId || viewers.some((viewer) => viewer.socketId === socket.id)) return;
      loseRoom();
    };

    const handleViewerJoined: Parameters<typeof socket.on<"viewer-joined">>[1] = (response) => {
      if (!response.data) return;
      addViewer({
        socketId: response.data.viewerSocketId,
        joinedAt: response.data.joinedAt,
        isReady: false,
        displayName: response.data.displayName,
      });
    };

    const handleViewerLeft: Parameters<typeof socket.on<"viewer-left">>[1] = (response) => {
      if (!response.data) return;
      removeViewer(response.data.viewerSocketId);
    };

    const handleViewerReady: Parameters<typeof socket.on<"viewer-ready">>[1] = (response) => {
      if (!response.data) return;
      setViewerReady(response.data.viewerSocketId, true);
    };

    const handleViewerUnready: Parameters<typeof socket.on<"viewer-unready">>[1] = (response) => {
      if (!response.data) return;
      setViewerReady(response.data.viewerSocketId, false);
    };

    const handleViewerKicked: Parameters<typeof socket.on<"viewer-kicked">>[1] = (response) => {
      if (!response.data) return;
      if (response.data.viewerSocketId === socket.id) {
        setEndedReason("kicked");
        clearRoom();
        clearPlayback();
        return;
      }
      removeViewer(response.data.viewerSocketId);
    };

    const handleHostChanged: Parameters<typeof socket.on<"host-changed">>[1] = (response) => {
      if (!response.data) return;
      const { socketId, displayName: newHostDisplayName } = response.data.newHost;
      const existingViewer = useRoomStore
        .getState()
        .viewers.find((viewer) => viewer.socketId === socketId);
      setHost({
        socketId,
        displayName: newHostDisplayName,
        joinedAt: existingViewer?.joinedAt ?? Date.now(),
        isReady: existingViewer?.isReady ?? false,
      });
    };

    const handleReceiveMessage: Parameters<typeof socket.on<"receive-message">>[1] = (response) => {
      if (!response.data) return;
      addMessage(response.data.message);
    };

    const handleSetVideoSource: Parameters<typeof socket.on<"set-video-source">>[1] = (
      response
    ) => {
      if (!response.data) return;
      noteServerTime(response.data.serverTime);
      setSource(response.data);
    };

    const handleGetPlaybackInfo: Parameters<typeof socket.on<"get-playback-info">>[1] = (
      response
    ) => {
      if (!response.data) return;
      setPlayback(response.data.playback);
    };

    const handlePlay: Parameters<typeof socket.on<"play">>[1] = (response) => {
      if (!response.data) return;
      const { playbackTime, serverTime } = response.data;
      noteServerTime(serverTime);
      syncTo({ isPlaying: true, currentTime: playbackTime, lastSynced: serverTime });
    };

    const handlePause: Parameters<typeof socket.on<"pause">>[1] = (response) => {
      if (!response.data) return;
      const { playbackTime, serverTime } = response.data;
      noteServerTime(serverTime);
      syncTo({ isPlaying: false, currentTime: playbackTime, lastSynced: serverTime });
    };

    const handleSeek: Parameters<typeof socket.on<"seek">>[1] = (response) => {
      if (!response.data) return;
      const { playbackTime, serverTime } = response.data;
      noteServerTime(serverTime);
      syncTo({ currentTime: playbackTime, lastSynced: serverTime });
    };

    const handleError: Parameters<typeof socket.on<"error">>[1] = (response) => {
      // The server rejected something; a host pick it never accepted must not stay "playing".
      setPendingLocal(null);
      // Not worth a toast: with no room there is nothing to report (e.g. leaving
      // one that is already gone), and with one the ended screen says it.
      if (response.code === "ROOM_NOT_FOUND") {
        if (useRoomStore.getState().roomId) loseRoom();
        return;
      }
      setError(response.error ?? response.data?.message ?? "Something went wrong");
    };

    socket.on("connect", handleConnect);
    socket.on("room-created", handleRoomCreated);
    socket.on("room-join-success", handleRoomJoinSuccess);
    socket.on("room-join-failed", handleRoomJoinFailed);
    socket.on("room-destroyed", handleRoomDestroyed);
    socket.on("viewer-joined", handleViewerJoined);
    socket.on("viewer-left", handleViewerLeft);
    socket.on("viewer-ready", handleViewerReady);
    socket.on("viewer-unready", handleViewerUnready);
    socket.on("viewer-kicked", handleViewerKicked);
    socket.on("host-changed", handleHostChanged);
    socket.on("receive-message", handleReceiveMessage);
    socket.on("set-video-source", handleSetVideoSource);
    socket.on("get-playback-info", handleGetPlaybackInfo);
    socket.on("play", handlePlay);
    socket.on("pause", handlePause);
    socket.on("seek", handleSeek);
    socket.on("error", handleError);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("room-created", handleRoomCreated);
      socket.off("room-join-success", handleRoomJoinSuccess);
      socket.off("room-join-failed", handleRoomJoinFailed);
      socket.off("room-destroyed", handleRoomDestroyed);
      socket.off("viewer-joined", handleViewerJoined);
      socket.off("viewer-left", handleViewerLeft);
      socket.off("viewer-ready", handleViewerReady);
      socket.off("viewer-unready", handleViewerUnready);
      socket.off("viewer-kicked", handleViewerKicked);
      socket.off("host-changed", handleHostChanged);
      socket.off("receive-message", handleReceiveMessage);
      socket.off("set-video-source", handleSetVideoSource);
      socket.off("get-playback-info", handleGetPlaybackInfo);
      socket.off("play", handlePlay);
      socket.off("pause", handlePause);
      socket.off("seek", handleSeek);
      socket.off("error", handleError);
    };
  }, [
    socket,
    roomId,
    setRoom,
    clearRoom,
    addViewer,
    removeViewer,
    setViewerReady,
    setHost,
    addMessage,
    setError,
    setEndedReason,
    setPlayback,
    setSource,
    setPendingLocal,
    syncTo,
    clearPlayback,
  ]);
}
