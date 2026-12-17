import "server-only";
import dns from "node:dns";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServiceRoleKey, getSupabaseUrl } from "./config";

dns.setDefaultResultOrder("ipv4first");

/**
 * Service-role client. Bypasses RLS, so only use it in server-side route
 * handlers and never expose the key to the browser.
 */
export function createSupabaseAdminClient() {
  return createClient(getSupabaseUrl(), getSupabaseServiceRoleKey(), {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
