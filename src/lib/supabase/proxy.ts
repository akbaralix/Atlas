import { createServerClient } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";

/**
 * Refreshes the Supabase auth session on every request and returns the
 * response carrying any updated cookies, plus the current user (if any).
 * makeResponse builds the base response (next or rewrite) and is called again
 * when Supabase refreshes cookies, so the refreshed request cookies are forwarded.
 */
export async function updateSession(request: NextRequest, makeResponse: () => NextResponse) {
  let res = makeResponse();
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        const carried = res;
        res = makeResponse();
        carried.cookies.getAll().forEach((c) => res.cookies.set(c));
        cookiesToSet.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });

  // getUser() validates the JWT with Supabase Auth; do not use getSession() here.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response: res, user };
}
