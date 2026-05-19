import app from "./app.js";
import dotenv from "dotenv";
import { initiateSocketIO } from "./socket/index.js";

dotenv.config();

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || "localhost";

const httpServer = app.listen(PORT, HOST, () => {
  console.log(`Server is started on http://${HOST}:${PORT}`);
});

initiateSocketIO(httpServer);
