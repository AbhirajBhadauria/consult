import type { Request, Response } from "express";
import type { Config } from "../config/env.js";
export function health(_req: Request, res: Response) {
  res.json({ status: "ok", service: "consult-backend" });
}
export function upstreamHealth(config: Config) {
  return async (_req: Request, res: Response) => {
    if (!config.supabaseUrl || !config.supabaseKey) return res.status(503).json({status:"unconfigured"});
    const check = async (path: string) => {
      try {
        const response = await fetch(config.supabaseUrl + path, { headers: { apikey: config.supabaseKey }, signal: AbortSignal.timeout(5000) });
        return { ok: response.ok, httpStatus: response.status };
      } catch { return { ok:false, httpStatus:null }; }
    };
    const [auth, database] = await Promise.all([check("/auth/v1/health"),check("/rest/v1/profiles?select=id&limit=0")]);
    return res.status(auth.ok && database.ok ? 200 : 503).json({auth,database,emailDelivery:"not tested"});
  };
}
