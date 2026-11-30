import { createClient as createSupabaseClient } from '@supabase/supabase-js';

// Server-only. Uses the SERVICE ROLE key, which bypasses RLS.
// NEVER expose this key to the browser. Do NOT prefix with NEXT_PUBLIC.
export function createServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
