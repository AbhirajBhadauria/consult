import type { Request, Response } from "express";
import type { Config } from "../config/env.js";

const forwardHeaders = ["authorization","content-type","accept","prefer","range","range-unit","accept-profile","content-profile","x-supabase-api-version","x-client-info"];
const returnHeaders = ["content-type","content-range","range-unit","preference-applied","retry-after","www-authenticate","x-supabase-api-version"];

export async function forwardSupabase(req: Request, res: Response, config: Config, upstreamPath: string) {
  if (!config.supabaseUrl || !config.supabaseKey) {
    return res.status(503).json({ message: "Supabase is not configured. Set backend/.env.", code: "backend_unconfigured" });
  }
  const query = new URL(req.originalUrl, "http://localhost").search;
  const upstream = new URL(config.supabaseUrl + upstreamPath + query);
  const headers = new Headers({ apikey: config.supabaseKey });
  for (const name of forwardHeaders) {
    const value = req.get(name);
    if (value) headers.set(name, value);
  }
  // Never elevate privileges. Replace the SDK's anonymous marker with the configured public key.
  if (headers.get("authorization") === "Bearer consult-proxy-public") {
    headers.delete("authorization");
    if (!config.supabaseKey.startsWith("sb_publishable_")) headers.set("authorization", "Bearer " + config.supabaseKey);
  }
  // Never let a browser use the gateway to select arbitrary DB schemas.
  for (const name of ["accept-profile", "content-profile"]) {
    if (headers.has(name) && headers.get(name) !== "public") return res.status(403).json({ message: "Schema not allowed" });
  }
  try {
    const response = await fetch(upstream, {
      method: req.method, headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : req.body === undefined ? undefined : JSON.stringify(req.body),
      redirect: "error", signal: AbortSignal.timeout(30000),
    });
    for (const name of returnHeaders) {
      const value = response.headers.get(name);
      if (value) res.set(name, value);
    }
    res.set("Cache-Control", "no-store");
    res.status(response.status);
    if (req.method === "HEAD" || response.status === 204 || response.status === 304) return res.end();
    return res.send(Buffer.from(await response.arrayBuffer()));
  } catch {
    return res.status(502).json({ message: "Supabase upstream is unreachable", code: "upstream_unavailable" });
  }
}
