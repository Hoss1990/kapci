import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);

// Client navigateur : garde la session de connexion (page /import).
let browserClient;
export function getSupabase() {
  if (!supabaseConfigured) return null;
  browserClient ??= createClient(SUPABASE_URL, SUPABASE_KEY);
  return browserClient;
}
