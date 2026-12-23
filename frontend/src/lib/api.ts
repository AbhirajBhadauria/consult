import { apiUrl, supabase } from "./supabase";
export async function apiFetch(path: string, init: RequestInit = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (session?.access_token) headers.set("Authorization", "Bearer " + session.access_token);
  return fetch(apiUrl + path, { ...init, headers });
}
