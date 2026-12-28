import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error-handler.js";
import { globalRateLimit } from "./middlewares/rate-limit.js";
import { requestId, requestLogger } from "./middlewares/request-id.js";
import { apiRouter } from "./routes.js";

export const app = express();
app.use(requestId);
app.use(requestLogger);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGINS }));
app.use(globalRateLimit);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.status(200).json({ success: true, data: { status: "ok" } });
});

app.use("/api", apiRouter);
app.use(notFound);
app.use(errorHandler);
