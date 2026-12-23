import { createClient } from "@supabase/supabase-js";
import { readConfig } from "../config/env.js";

export async function createSupabaseServer(authorization: string | null) {
  const { supabaseUrl, supabaseKey } = readConfig();
  if (!supabaseUrl || !supabaseKey) throw new Error("Supabase is not configured");
  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: authorization ? { Authorization: authorization } : {} },
  });
}
