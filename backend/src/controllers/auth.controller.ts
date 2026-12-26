import type { Request, Response } from "express";
import type { Config } from "../config/env.js";
import { forwardSupabase } from "../services/gateway.js";
const allowed = new Set(["POST /otp","POST /recover","POST /verify","POST /token","POST /logout","GET /user","PUT /user"]);
export function authController(config: Config) {
  return (req: Request, res: Response) => {
    if (!allowed.has(req.method + " " + req.path)) return res.status(404).json({ message: "Auth endpoint not found" });
    return forwardSupabase(req,res,config,"/auth/v1" + req.path);
  };
}
