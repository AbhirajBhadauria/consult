import { Router } from "express";
import type { Config } from "../config/env.js";
import { health, upstreamHealth } from "../controllers/health.controller.js";
export function healthRoutes(config: Config) {
  const router = Router();
  router.get("/", health);
  router.get("/supabase", upstreamHealth(config));
  return router;
}
