import app from "./app.js";
import { config } from "./config.js";
import { initiateSocketIO } from "./socket/index.js";

const httpServer = app.listen(config.port, config.host, () => {
  console.log(`Server is started on http://${config.host}:${config.port}`);
});

initiateSocketIO(httpServer);
