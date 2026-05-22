import type PlaybackController from "../../controllers/playback.controller.js";
import { playbackController } from "../../controllers/playback.controller.js";
import type { IOServerT, SocketServerT } from "../../types/socket.types.js";
import { EVENTS } from "../events.js";

export const registerPlaybackHandlers = (
  socket: SocketServerT,
  io: IOServerT,
  controller: PlaybackController = playbackController,
): void => {
  socket.on(EVENTS.SET_VIDEO_SOURCE, (payload: unknown) =>
    controller.setVideoSource(socket, io, payload),
  );
  socket.on(EVENTS.GET_PLAYBACK_INFO, (payload: unknown) =>
    controller.getPlaybackInfo(socket, payload),
  );
  socket.on(EVENTS.PLAY, (payload: unknown) => controller.play(socket, io, payload));
  socket.on(EVENTS.PAUSE, (payload: unknown) => controller.pause(socket, io, payload));
  socket.on(EVENTS.SEEK, (payload: unknown) => controller.seek(socket, io, payload));
};
