import type { RequestHandler } from "express";
import { AppError } from "../lib/errors.js";

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== "ADMIN") {
    throw new AppError(403, "Akses khusus admin");
  }
  next();
};
