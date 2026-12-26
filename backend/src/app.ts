import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { Config } from "./config/env.js";
import { authRoutes } from "./routes/auth.routes.js";
import { dataRoutes } from "./routes/data.routes.js";
import { healthRoutes } from "./routes/health.routes.js";
import { aiRoutes } from "./routes/ai.routes.js";
import { errorHandler } from "./middleware/errors.js";
import { reviewQuestion } from "./controllers/review.controller.js";
import { aiHandler } from "./middleware/ai.js";
import { rateLimit } from "express-rate-limit";
export function createApp(config: Config) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.frontendOrigin, exposedHeaders: ["Content-Range","Range-Unit","Preference-Applied","Retry-After","X-Supabase-Api-Version"] }));
  app.use(express.json({ limit: "256kb" }));
  app.post(
    "/api/questions/review",
  
    rateLimit({
      windowMs: 60_000,
      limit: 10,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  
    aiHandler(reviewQuestion)
  );
  app.use("/api/health", healthRoutes(config));
  app.use("/api/ai", aiRoutes);
  app.use("/supabase/auth/v1", authRoutes(config));
  app.use("/supabase/rest/v1", dataRoutes(config));
  app.use((_req,res) => res.status(404).json({message:"Endpoint not found"}));
  app.use(errorHandler);
  return app;
}
