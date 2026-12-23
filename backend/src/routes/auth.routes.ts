import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import type { Config } from "../config/env.js";
import { authController } from "../controllers/auth.controller.js";
export function authRoutes(config: Config) {
  const router = Router();
  const limit = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false,
    message: { message: "Too many authentication requests. Try again shortly." } });
  router.use(limit, authController(config));
  return router;
}
