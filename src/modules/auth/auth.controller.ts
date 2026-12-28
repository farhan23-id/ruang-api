import type { RequestHandler } from "express";
import { AppError } from "../../lib/errors.js";
import { sendSuccess } from "../../lib/response.js";
import { syncProfile } from "./auth.service.js";

export const sync: RequestHandler = async (req, res) => {
  if (!req.authUser) {
    throw new AppError(401, "Belum login");
  }
  sendSuccess(res, await syncProfile(req.authUser));
};

export const me: RequestHandler = (req, res) => {
  sendSuccess(res, req.user);
};
