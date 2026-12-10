import { createClient } from "@supabase/supabase-js";

// Import this only from server code (route handlers). Client with full access. It can delete users and read any file.
// The key must live in .env.local and your host's environment variables. Never prefix it with NEXT_PUBLIC_.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}