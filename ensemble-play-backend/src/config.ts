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
  readonly roomExpiryMs: number;
  readonly roomExpiryCheckMs: number;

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
    this.roomExpiryMs = Number(process.env.ROOM_EXPIRY_MS) || 0;
    this.roomExpiryCheckMs = Number(process.env.ROOM_EXPIRY_CHECK_MS) || 60_000;
  }
}

export const config = new Config();
