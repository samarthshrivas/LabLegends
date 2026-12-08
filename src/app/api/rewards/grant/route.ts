import { NextResponse, type NextRequest } from "next/server";

import {
  mapGrantErrorToStatus,
  toGrantOutcome,
  validateGrantRequest,
  validateGrantResult,
  type GrantErrorStatus,
} from "@/lib/rewards/grant-response";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Authenticated responses must never be cached or reused for another user. */
const NO_STORE_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store, max-age=0",
};

/**
 * Safe, client-facing wording per status. Database messages, hints and codes are
 * never forwarded, so internal schema details cannot leak through this endpoint.
 */
const ERROR_BODY: Readonly<
  Record<GrantErrorStatus, { readonly code: string; readonly message: string }>
> = {
  400: { code: "VALIDATION_ERROR", message: "The request body is invalid." },
  401: { code: "UNAUTHENTICATED", message: "You must be signed in to grant rewards." },
  403: { code: "FORBIDDEN", message: "You cannot grant rewards for this attempt." },
  404: { code: "NOT_FOUND", message: "The attempt or its evaluation was not found." },
  409: { code: "CONFLICT", message: "Rewards for this attempt are already being granted." },
  422: { code: "UNPROCESSABLE", message: "This attempt is not eligible for rewards." },
  500: { code: "INTERNAL_ERROR", message: "Rewards could not be granted right now." },
};

function errorResponse(status: GrantErrorStatus, details?: readonly string[]): NextResponse {
  const { code, message } = ERROR_BODY[status];
  const error = details && details.length > 0 ? { code, message, details } : { code, message };
  return NextResponse.json({ error }, { status, headers: NO_STORE_HEADERS });
}

/**
 * Only durable, authenticated identities may grant rewards. Mirrors the
 * `hasVerifiedUser` predicate used by the session proxy: a verified JWT is not
 * enough when the subject is anonymous.
 */
function hasVerifiedIdentity(claims: unknown): boolean {
  if (typeof claims !== "object" || claims === null) return false;
  const source = claims as Record<string, unknown>;
  return (
    source.is_anonymous !== true &&
    typeof source.sub === "string" &&
    source.sub.length > 0 &&
    source.aud === "authenticated"
  );
}

/**
 * Grant the server-computed rewards for an attempt the caller owns.
 *
 * The request carries only an `attempt_id`. XP, badges and user identity are
 * derived by the `grant_attempt_rewards` RPC from `auth.uid()` and stored data;
 * nothing the client sends can influence the award.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const supabase = await createClient();

    // Verify the caller's JWT on the server. A verified identity is required so
    // an anonymous request fails as 401 instead of reaching the RPC as 403.
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || !hasVerifiedIdentity(claimsData?.claims)) {
      return errorResponse(401);
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return errorResponse(400);
    }

    const requestValidation = validateGrantRequest(payload);
    if (!requestValidation.success) {
      return errorResponse(400, requestValidation.issues);
    }

    const { data, error } = await supabase.rpc("grant_attempt_rewards", {
      p_attempt_id: requestValidation.data.attempt_id,
    });
    if (error) {
      return errorResponse(mapGrantErrorToStatus(error));
    }

    const resultValidation = validateGrantResult(data);
    if (!resultValidation.success) {
      return errorResponse(500);
    }

    return NextResponse.json(
      { data: toGrantOutcome(resultValidation.data) },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch {
    return errorResponse(500);
  }
}
