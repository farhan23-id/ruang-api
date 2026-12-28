import type { RequestHandler } from "express";
import { supabaseAdmin } from "../config/supabase.js";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";

export const verifyToken: RequestHandler = async (req, _res, next) => {
  const [scheme, token] = req.headers.authorization?.split(" ") ?? [];
  if (scheme !== "Bearer" || !token) {
    throw new AppError(401, "Token tidak ditemukan");
  }

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    throw new AppError(401, "Token tidak valid atau kedaluwarsa");
  }

  req.authUser = data.user;
  next();
};

export const loadProfile: RequestHandler = async (req, _res, next) => {
  if (!req.authUser) {
    throw new AppError(401, "Belum login");
  }

  const profile = await prisma.profile.findUnique({ where: { id: req.authUser.id } });
  if (!profile) {
    throw new AppError(401, "Profil belum tersedia");
  }
  if (!profile.isActive) {
    throw new AppError(403, "Akun dinonaktifkan");
  }

  req.user = profile;
  next();
};

export const requireAuth = [verifyToken, loadProfile];
