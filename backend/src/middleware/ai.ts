import type { Request, Response } from "express";
type Handler = (request: globalThis.Request) => Promise<globalThis.Response>;
export function aiHandler(handler: Handler) {
  return async (req: Request, res: Response) => {
    const authorization = req.get("authorization");
    if (!authorization?.startsWith("Bearer ") || authorization === "Bearer consult-proxy-public") return res.status(401).json({error:"Please log in first."});
    const response = await handler(new globalThis.Request("http://localhost" + req.originalUrl, {
      method: "POST", headers: { authorization, "content-type": "application/json" }, body: JSON.stringify(req.body ?? null),
    }));
    res.status(response.status);
    res.set("Content-Type", response.headers.get("content-type") || "application/json");
    res.set("Cache-Control", "no-store");
    return res.send(await response.text());
  };
}
