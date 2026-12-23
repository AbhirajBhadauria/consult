import express from "express";
import cors from "cors";
import helmet from "helmet";
import type { Config } from "./config/env.js";
import { authRoutes } from "./routes/auth.routes.js";
import { dataRoutes } from "./routes/data.routes.js";
import { healthRoutes } from "./routes/health.routes.js";
import { aiRoutes } from "./routes/ai.routes.js";
import { rateLimit } from "express-rate-limit";
import { aiHandler } from "./middleware/ai.js";
import { transcribe } from "./controllers/transcribe.controller.js";
import { uploadVerification, getEvidence } from "./controllers/verification.controller.js";
import { reviewQuestion } from "./controllers/review.controller.js";
import { errorHandler } from "./middleware/errors.js";

export function createApp(config: Config) {
  const app = express();
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: config.frontendOrigin, exposedHeaders: ["Content-Range","Range-Unit","Preference-Applied","Retry-After","X-Supabase-Api-Version"] }));
  const mediaLimit=rateLimit({windowMs:60_000,limit:10,standardHeaders:true,legacyHeaders:false});
  app.post("/api/ai/transcribe",mediaLimit,express.json({limit:"15mb"}),aiHandler(transcribe));
  app.post("/api/verification/upload",mediaLimit,express.json({limit:"8mb"}),aiHandler(uploadVerification));
  app.use(express.json({ limit: "256kb" }));
  app.post("/api/verification/evidence",mediaLimit,aiHandler(getEvidence));
  app.post("/api/questions/review",mediaLimit,aiHandler(reviewQuestion));
  app.use("/api/ai",mediaLimit);
  app.use("/api/health", healthRoutes(config));
  app.use("/api/ai", aiRoutes);
  app.use("/supabase/auth/v1", authRoutes(config));
  app.use("/supabase/rest/v1", dataRoutes(config));
  app.use((_req,res) => res.status(404).json({message:"Endpoint not found"}));
  app.use(errorHandler);
  return app;
}
