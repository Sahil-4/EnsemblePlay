import { useCallback, useEffect, useRef, useState } from "react";

import { useSocket } from "./useSocket.ts";
import { usePlaybackStore, type PendingLocalPick } from "@store/playbackStore.ts";
import { useRoomStore } from "@store/roomStore.ts";

/**
 * Sets the room's video and reports the server's answer: `onDone` when it accepts,
 * `error` when it doesn't. A phone file sends only its name and size.
 */
export function useSourceSubmit(roomId: string, onDone: () => void) {
  const socket = useSocket();
  const setPendingLocal = usePlaybackStore((state) => state.setPendingLocal);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // A submit cut off by a lost connection gets no reply, so its listeners would
  // outlive this form and answer for the next room.
  const cancelRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cancelRef.current?.();
    };
  }, []);

  const submit = useCallback(
    (source: string | PendingLocalPick) => {
      // The file picker can outlast the form, e.g. when the room ends meanwhile.
      if (!socket || !mountedRef.current || cancelRef.current) return;
      setSubmitting(true);
      setError(null);

      const cleanup = () => {
        socket.off("set-video-source", handleSuccess);
        socket.off("error", handleError);
        cancelRef.current = null;
      };
      cancelRef.current = cleanup;

      const handleSuccess: Parameters<typeof socket.on<"set-video-source">>[1] = () => {
        cleanup();
        setSubmitting(false);
        onDoneRef.current();
      };

      // Failures arrive on the generic "error" event and never reach the ack.
      const handleError: Parameters<typeof socket.on<"error">>[1] = (response) => {
        cleanup();
        setSubmitting(false);
        setPendingLocal(null);
        setError(response.error ?? response.data?.message ?? "Couldn't set the video");
        // `useRoomSocket` got the same event first and stored it for a toast.
        useRoomStore.getState().clearError();
      };

      socket.on("set-video-source", handleSuccess);
      socket.on("error", handleError);
      if (typeof source === "string") {
        socket.emit("set-video-source", { roomId, remoteURL: source });
      } else {
        // Held as pending until the server's echo accepts it (see playbackStore).
        setPendingLocal(source);
        socket.emit("set-video-source", {
          roomId,
          sourceType: "local",
          label: source.label,
          sizeBytes: source.sizeBytes,
        });
      }
    },
    [socket, roomId, setPendingLocal]
  );

  const clearError = useCallback(() => setError(null), []);

  return { submitting, error, submit, clearError };
}
