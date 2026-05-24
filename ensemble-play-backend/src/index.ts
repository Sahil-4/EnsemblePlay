import app from "./app.js";
import { config } from "./config.js";
import { initiateSocketIO } from "./socket/index.js";
import { startRoomExpiryScheduler } from "./services/room-expiry.service.js";

const httpServer = app.listen(config.port, config.host, () => {
  console.log(`Server is started on http://${config.host}:${config.port}`);
});

initiateSocketIO(httpServer);

if (config.roomExpiryMs > 0) {
  startRoomExpiryScheduler(config.roomExpiryCheckMs);
  console.log(
    `Room expiry enabled: rooms expire after ${config.roomExpiryMs}ms, checked every ${config.roomExpiryCheckMs}ms`,
  );
}
