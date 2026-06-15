import dotenv from "dotenv";

class Config {
  readonly port: number;
  readonly host: string;
  readonly adminPanelEnabled: boolean;
  readonly adminToken: string;
  readonly corsOrigins: string | string[];
  readonly maxDisplayNameLen: number;
  readonly maxMessageLen: number;
  readonly maxPasswordLen: number;
  readonly maxRemoteUrlLen: number;
  readonly maxMessageHistoryLen: number;
  readonly roomExpiryMs: number;
  readonly roomExpiryCheckMs: number;
  readonly logEnabled: boolean;
  readonly logLevel: string;
  readonly logDir: string;
  readonly logMaxSize: string;
  readonly logMaxFiles: string;

  constructor() {
    dotenv.config();
    this.port = Number(process.env.PORT) || 5000;
    this.host = process.env.HOST || "localhost";
    this.adminPanelEnabled = process.env.ADMIN_PANEL_ENABLED === "true";
    this.adminToken = process.env.ADMIN_TOKEN ?? "";
    this.corsOrigins = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS === "*"
        ? "*"
        : process.env.CORS_ORIGINS.split(",").map((s) => s.trim())
      : "*";
    this.maxDisplayNameLen = Number(process.env.MAX_DISPLAY_NAME_LEN) || 32;
    this.maxMessageLen = Number(process.env.MAX_MESSAGE_LEN) || 500;
    this.maxPasswordLen = Number(process.env.MAX_PASSWORD_LEN) || 128;
    this.maxRemoteUrlLen = Number(process.env.MAX_REMOTE_URL_LEN) || 2048;
    this.maxMessageHistoryLen = Number(process.env.MAX_MESSAGE_HISTORY_LEN) || 100;
    this.roomExpiryMs = Number(process.env.ROOM_EXPIRY_MS) || 0;
    this.roomExpiryCheckMs = Number(process.env.ROOM_EXPIRY_CHECK_MS) || 60_000;
    this.logEnabled = process.env.LOG_ENABLED !== "false";
    this.logLevel = process.env.LOG_LEVEL || "info";
    this.logDir = process.env.LOG_DIR || "logs";
    this.logMaxSize = process.env.LOG_MAX_SIZE || "20m";
    this.logMaxFiles = process.env.LOG_MAX_FILES || "14d";
  }
}

export const config = new Config();
