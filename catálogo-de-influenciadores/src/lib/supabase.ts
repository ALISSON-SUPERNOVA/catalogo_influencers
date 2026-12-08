import { createClient } from "@supabase/supabase-js";

// Credentials may be absent (e.g. visual demo mode without a database). Placeholder
// values keep this module importable; Supabase calls then fail at request time and
// callers fall back to demo data. Real credentials come from .env when configured.
const supabaseUrl = process.env.SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-key";

export const PHOTOS_BUCKET = "fotos-perfil";

// True only when real credentials are present. When false, DB calls short-circuit
// to a fast error so the app boots straight into visual demo mode.
export const dbConfigured = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// Client scoped to the catalogo schema, used for all table reads/writes.
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  db: { schema: "catalogo" },
  auth: { persistSession: false }
});

// Storage isn't schema-scoped, so a plain (default "public" schema) client covers it too.
export const supabaseStorage = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false }
});

// Dedicated client for Supabase Auth calls (signInWithPassword, admin.*) only. Calling
// auth.signInWithPassword() on a client swaps that client's effective identity to the
// signed-in user's session for all subsequent requests — including .from() queries. Keeping
// auth calls on this separate instance means `supabase` above never loses its service_role
// access to the catalogo schema after someone logs in.
export const supabaseAuth = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false }
});
