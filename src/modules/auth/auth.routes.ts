import { Router } from "express";
import { requireAuth, verifyToken } from "../../middlewares/auth.js";
import { me, sync } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/sync", verifyToken, sync);
authRouter.get("/me", requireAuth, me);
