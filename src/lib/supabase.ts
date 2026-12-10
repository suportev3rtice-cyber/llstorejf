import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://grueytgxoszkyemkkcdr.supabase.co";
const DEFAULT_SUPABASE_KEY =
  "sb_publishable_2D-ovIiPs_JBErnpWD2JuA_BrFuj4WV";

function cleanEnvValue(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/^["']|["']$/g, "").trim();
}

function isValidHttpUrl(candidate: string): boolean {
  if (!candidate) return false;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function resolveSupabaseUrl(): string {
  const candidates = [
    import.meta.env.NEXT_PUBLIC_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_URL,
  ];
  for (const raw of candidates) {
    const cleaned = cleanEnvValue(raw);
    if (isValidHttpUrl(cleaned)) {
      return cleaned;
    }
  }
  return DEFAULT_SUPABASE_URL;
}

function resolveSupabaseKey(): string {
  const candidates = [
    import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    import.meta.env.VITE_SUPABASE_ANON_KEY,
  ];
  for (const raw of candidates) {
    const cleaned = cleanEnvValue(raw);
    if (
      cleaned &&
      !cleaned.startsWith("MY_") &&
      cleaned !== "undefined" &&
      cleaned !== "null"
    ) {
      return cleaned;
    }
  }
  return DEFAULT_SUPABASE_KEY;
}

export const SUPABASE_URL = resolveSupabaseUrl();
export const SUPABASE_ANON_KEY = resolveSupabaseKey();

export function isSupabaseConfigured(): boolean {
  return isValidHttpUrl(SUPABASE_URL) && Boolean(SUPABASE_ANON_KEY);
}

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
    },
  }
);

export function getSupabaseClient(): SupabaseClient {
  return supabase;
}
