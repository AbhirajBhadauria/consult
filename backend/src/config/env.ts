import "dotenv/config";
export type Config = { port: number; frontendOrigin: string; supabaseUrl: string; supabaseKey: string; };
export function readConfig(): Config {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  if (url && new URL(url).protocol !== "https:") throw new Error("SUPABASE_URL must use HTTPS");
  if (key && !key.startsWith("sb_publishable_")) {
    // Legacy anon JWTs are supported, never service-role keys.
    let role;
    try { role = JSON.parse(Buffer.from(key.split(".")[1] || "", "base64url").toString()).role; } catch { /* invalid key */ }
    if (role !== "anon") throw new Error("Use a Supabase publishable or legacy anon key, never a secret/service-role key");
  }
  return { port: Number(process.env.PORT || 4000), frontendOrigin: process.env.FRONTEND_ORIGIN || "http://localhost:5173", supabaseUrl: url.replace(/\/$/, ""), supabaseKey: key };
}
