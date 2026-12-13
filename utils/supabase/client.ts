import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "./info";

const supabaseUrl = `https://${projectId}.supabase.co`;
const key = "__flourish_supabase__";

declare global {
  interface Window { [key: string]: SupabaseClient | undefined }
}

function getClient(): SupabaseClient {
  if (typeof window !== "undefined" && window[key]) return window[key]!;
  const client = createClient(supabaseUrl, publicAnonKey, {
    auth: {
      storageKey: "flourish_frost_auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  if (typeof window !== "undefined") window[key] = client;
  return client;
}

export const supabase = getClient();

export const BUCKET = "gallery-photos";
export const MAX_FILE_MB = 20;
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;
export const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
