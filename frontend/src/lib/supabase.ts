import { createClient } from "@supabase/supabase-js";

export const apiUrl = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
// Express injects the actual publishable key; this public marker is not a credential.
export const supabase = createClient(apiUrl + "/supabase", "consult-proxy-public", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "consult-react-session" },
});
