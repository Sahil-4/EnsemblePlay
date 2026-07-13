import { createLogger, format, transports } from "winston";
import DailyRotateFile from "winston-daily-rotate-file";
import { config } from "../config.js";

const consoleFormat = format.combine(
  format.colorize(),
  format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  format.printf(({ level, message, timestamp, ...meta }) => {
    const metaStr = Object.keys(meta).length ? " " + JSON.stringify(meta) : "";
    return `${String(timestamp)} [${level}]: ${String(message)}${metaStr}`;
  }),
);

const fileFormat = format.combine(
  format.timestamp(),
  format.errors({ stack: true }),
  format.json(),
);

const logger = createLogger({
  level: config.logLevel,
  silent: !config.logEnabled,
  transports: [
    new transports.Console({ format: consoleFormat }),
    new DailyRotateFile({
      dirname: config.logDir,
      filename: "ensemble-play-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      maxSize: config.logMaxSize,
      maxFiles: config.logMaxFiles,
      format: fileFormat,
      auditFile: `${config.logDir}/.audit.json`,
    }),
    new DailyRotateFile({
      level: "error",
      dirname: config.logDir,
      filename: "ensemble-play-error-%DATE%.log",
      datePattern: "YYYY-MM-DD",
      maxSize: config.logMaxSize,
      maxFiles: config.logMaxFiles,
      format: fileFormat,
      auditFile: `${config.logDir}/.audit-error.json`,
    }),
  ],
});

export default logger;
