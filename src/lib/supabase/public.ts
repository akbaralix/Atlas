import { createServerClient } from "@supabase/ssr";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Cookie-less Supabase client acting as an anonymous visitor (anon key, RLS).
 * Used where no request exists or the result must not depend on who is signed
 * in, e.g. sitemap.xml: it only ever sees what the public can see.
 */
export function createPublicClient() {
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: { getAll: () => [], setAll: () => undefined },
  });
}
