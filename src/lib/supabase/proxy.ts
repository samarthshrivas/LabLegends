import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getAuthMode } from "@/lib/auth/mode";
import { hydrateProfile, type UserMetadata } from "@/lib/auth/profile";
import { resolveRouteRedirect } from "@/lib/auth/routes";
import type { Role } from "@/types/domain";
import { getSupabaseEnv } from "./config";
import type { Database } from "./database.types";

/**
 * Cache policy for responses that carry refreshed auth cookies. Without these
 * headers a CDN could serve one learner's session token to another. The values
 * mirror the headers @supabase/ssr passes to `setAll`.
 */
const SESSION_CACHE_HEADERS: Readonly<Record<string, string>> = {
  "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
  Expires: "0",
  Pragma: "no-cache",
  Vary: "Cookie",
};

function applySessionCacheHeaders(
  response: NextResponse,
  source?: NextResponse,
): void {
  for (const [name, fallback] of Object.entries(SESSION_CACHE_HEADERS)) {
    response.headers.set(name, source?.headers.get(name) ?? fallback);
  }
}

/** Narrow untrusted JWT metadata to the shape `hydrateProfile` accepts. */
function asUserMetadata(value: unknown): UserMetadata | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as UserMetadata;
}

/**
 * Derive the app role from verified claims. Supabase's top-level `role` claim
 * is the Postgres role (`authenticated`), not our app role. Only the
 * server-controlled `app_metadata.role` is trusted; user metadata is editable
 * by the signed-in user and must never grant authorization.
 */
function roleFromClaims(claims: unknown): Role {
  const source = asUserMetadata(claims);
  if (!source) return "student";

  return hydrateProfile({
    appMetadata: asUserMetadata(source.app_metadata),
  }).role;
}

/** A verified JWT is not enough: anonymous users have no durable identity. */
function hasVerifiedUser(claims: unknown): boolean {
  const source = asUserMetadata(claims);
  if (!source) return false;

  return (
    source.is_anonymous !== true &&
    typeof source.sub === "string" &&
    source.sub.length > 0 &&
    source.aud === "authenticated"
  );
}

/** Copy refreshed cookies onto a redirect without leaking the `next` response. */
function copyAuthCookies(source: NextResponse, target: NextResponse): void {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
}

/**
 * Refresh the Supabase session and apply the shared redirect policy.
 *
 * Demo mode (or an absent/invalid config) is a pure pass-through so the
 * existing demo flow is untouched. In Supabase mode only the publishable key
 * and the request's user JWT cookies are used; no service-role key is read.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  if (getAuthMode() === "demo") {
    return NextResponse.next({ request });
  }

  const env = getSupabaseEnv();
  if (!env) {
    return NextResponse.next({ request });
  }

  // `setAll` reassigns this response after a token refresh. Always return the
  // latest instance so rotated cookies reach the browser.
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          supabaseResponse.headers.set(name, value);
        });
        applySessionCacheHeaders(supabaseResponse);
      },
    },
  });

  // getClaims() verifies the JWT signature and refreshes near-expiry tokens.
  // Reading the session straight from cookies would trust untrusted values.
  let claims: unknown = null;
  try {
    const result = await supabase.auth.getClaims();
    if (!result.error) claims = result.data?.claims ?? null;
  } catch {
    claims = null;
  }

  const authenticated = hasVerifiedUser(claims);
  if (authenticated) applySessionCacheHeaders(supabaseResponse);

  const redirectPath = resolveRouteRedirect({
    path: `${request.nextUrl.pathname}${request.nextUrl.search}`,
    isAuthenticated: authenticated,
    role: authenticated ? roleFromClaims(claims) : null,
  });

  if (!redirectPath) return supabaseResponse;

  const redirectResponse = NextResponse.redirect(new URL(redirectPath, request.url));
  copyAuthCookies(supabaseResponse, redirectResponse);
  applySessionCacheHeaders(redirectResponse, supabaseResponse);
  return redirectResponse;
}
