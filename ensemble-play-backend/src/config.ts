import dotenv from "dotenv";

class Config {
  readonly port: number;
  readonly host: string;
  readonly adminPanelEnabled: boolean;
  readonly adminToken: string;
  readonly corsOrigins: string | string[];

  constructor() {
    dotenv.config();
    this.port = Number(process.env.PORT) || 5000;
    this.host = process.env.HOST || "localhost";
    this.adminPanelEnabled = process.env.ADMIN_PANEL_ENABLED === "true";
    this.adminToken = process.env.ADMIN_TOKEN ?? "";
    this.corsOrigins = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(",").map((s) => s.trim())
      : "*";
  }
}

export const config = new Config();
