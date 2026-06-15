import app from "./app.js";
import { config } from "./config.js";
import { initiateSocketIO } from "./socket/index.js";
import { startRoomExpiryScheduler } from "./services/room-expiry.service.js";
import logger from "./utils/logger.js";

const httpServer = app.listen(config.port, config.host, () => {
  logger.info(`server started on http://${config.host}:${config.port}`);
});

const io = initiateSocketIO(httpServer);

if (config.roomExpiryMs > 0) {
  startRoomExpiryScheduler(io, config.roomExpiryCheckMs);
  logger.info("room expiry scheduler started", {
    roomExpiryMs: config.roomExpiryMs,
    checkIntervalMs: config.roomExpiryCheckMs,
  });
}
