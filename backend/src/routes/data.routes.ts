import { Router } from "express";
import type { Config } from "../config/env.js";
import { dataController } from "../controllers/data.controller.js";
export function dataRoutes(config: Config) {
  const router = Router();
  router.use(dataController(config));
  return router;
}
