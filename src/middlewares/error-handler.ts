import type { ErrorRequestHandler, RequestHandler } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export const notFound: RequestHandler = (req, _res, next) => {
  next(new AppError(404, `Route ${req.method} ${req.path} tidak ditemukan`));
};

// 4 parameter untuk error handler
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const requestId = res.locals.requestId;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { message: err.message, details: err.details, requestId },
    });
    return;
  }

  // body JSON rusak adalah kesalahan client, bukan server
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({
      success: false,
      error: { message: "JSON tidak valid", requestId },
    });
    return;
  }

  console.error(requestId, err);

  res.status(500).json({
    success: false,
    error: {
      message: "Terjadi kesalahan pada server",
      requestId,
      stack: env.NODE_ENV === "production" ? undefined : err.stack,
    },
  });
};
