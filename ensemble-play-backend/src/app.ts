import express from "express";
import type { Request, Response } from "express";
import cors from "cors";
import adminRouter from "./admin/admin.router.js";
import { config } from "./config.js";

const app = express();

app.use(cors({ origin: config.corsOrigins, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (config.adminPanelEnabled) {
  app.use("/admin", adminRouter);
}

app.get("/", (_: Request, res: Response) => {
  res
    .status(200)
    .send({ statusCode: 200, success: true, message: "server is up and running", data: null });
});

export default app;
