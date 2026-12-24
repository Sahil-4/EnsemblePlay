import type PlaybackController from "../../controllers/playback.controller.js";
import { playbackController } from "../../controllers/playback.controller.js";
import type { IOServerT, SocketServerT } from "../../types/socket.types.js";
import { EVENTS } from "../events.js";
import logger from "../../utils/logger.js";

export const registerPlaybackHandlers = (
  socket: SocketServerT,
  io: IOServerT,
  controller: PlaybackController = playbackController,
): void => {
  socket.on(EVENTS.SET_VIDEO_SOURCE, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.SET_VIDEO_SOURCE, socketId: socket.id });
    controller.setVideoSource(socket, io, payload, ack);
  });

  socket.on(EVENTS.GET_PLAYBACK_INFO, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.GET_PLAYBACK_INFO, socketId: socket.id });
    controller.getPlaybackInfo(socket, payload, ack);
  });

  socket.on(EVENTS.PLAY, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.PLAY, socketId: socket.id });
    controller.play(socket, io, payload, ack);
  });

  socket.on(EVENTS.PAUSE, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.PAUSE, socketId: socket.id });
    controller.pause(socket, io, payload, ack);
  });

  socket.on(EVENTS.SEEK, (payload: unknown, ack?: (res: unknown) => void) => {
    logger.debug("event received", { event: EVENTS.SEEK, socketId: socket.id });
    controller.seek(socket, io, payload, ack);
  });

  socket.on(EVENTS.TIME_SYNC, (_payload: unknown, ack?: (res: unknown) => void) => {
    controller.timeSync(ack);
  });
};
