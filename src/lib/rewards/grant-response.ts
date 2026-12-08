import { z } from "zod";

/**
 * Pure boundary helpers for the server-authoritative reward grant flow.
 *
 * The client may only identify which attempt to grade. XP, scores, badges and
 * user identity are derived server-side by the `grant_attempt_rewards` RPC, so
 * no helper here accepts them as input.
 */

/** Validation outcome that never throws, so callers can map it to HTTP. */
export type Validation<T> =
  | { readonly success: true; readonly data: T }
  | { readonly success: false; readonly issues: readonly string[] };

function validationIssues(error: z.ZodError): readonly string[] {
  return error.issues.map((issue) => issue.message);
}

// ---------------------------------------------------------------------------
// Request boundary
// ---------------------------------------------------------------------------

/**
 * Strict request shape: an attempt id and nothing else. `strictObject` turns a
 * client-supplied `xp`, `score` or `user_id` into a validation failure instead
 * of silently ignoring it.
 */
export const grantRequestSchema = z.strictObject({
  attempt_id: z.uuid(),
});

export type GrantRequest = z.infer<typeof grantRequestSchema>;

export function validateGrantRequest(value: unknown): Validation<GrantRequest> {
  const parsed = grantRequestSchema.safeParse(value);
  if (parsed.success) return { success: true, data: parsed.data };
  return { success: false, issues: validationIssues(parsed.error) };
}

// ---------------------------------------------------------------------------
// RPC response boundary
// ---------------------------------------------------------------------------

/** Shape returned by `grant_attempt_rewards`. */
export const grantResultSchema = z.object({
  xp: z.number().nonnegative(),
  badges: z.array(z.string()),
  alreadyGranted: z.boolean(),
});

export type GrantResult = z.infer<typeof grantResultSchema>;

export function validateGrantResult(value: unknown): Validation<GrantResult> {
  const parsed = grantResultSchema.safeParse(value);
  if (parsed.success) return { success: true, data: parsed.data };
  return { success: false, issues: validationIssues(parsed.error) };
}

// ---------------------------------------------------------------------------
// Idempotency
// ---------------------------------------------------------------------------

export interface GrantOutcome {
  readonly xp: number;
  readonly badges: readonly string[];
  readonly alreadyGranted: boolean;
}

/**
 * A replay is a success, not an error: the RPC returns the original grant
 * state, so retries surface the same XP and badges. Copying the badge list
 * keeps this helper pure and prevents callers from mutating the parsed result.
 */
export function toGrantOutcome(result: GrantResult): GrantOutcome {
  return {
    xp: result.xp,
    badges: [...result.badges],
    alreadyGranted: result.alreadyGranted,
  };
}

// ---------------------------------------------------------------------------
// Error mapping
// ---------------------------------------------------------------------------

export type GrantErrorStatus = 400 | 401 | 403 | 404 | 409 | 422 | 500;

/** Minimal structural shape of a Postgres/PostgREST error — no Supabase import. */
export interface RpcErrorLike {
  readonly code?: string | null;
}

const CODE_TO_STATUS: Readonly<Partial<Record<string, GrantErrorStatus>>> = {
  // Malformed input that reached the database (e.g. a non-UUID attempt id).
  "22P02": 400,
  "PGRST100": 400,
  // Well-formed request rejected by a domain constraint raised by the RPC.
  "22023": 422,
  // Missing or expired credentials.
  "28000": 401,
  "PGRST301": 401,
  "401": 401,
  // Authenticated caller lacks permission / RLS denied the row.
  "42501": 403,
  // Requested resource does not exist.
  "P0002": 404,
  "PGRST116": 404,
  // Conflicting or concurrent grant (unique violation / serialization failure).
  "23505": 409,
  "40001": 409,
  // Well-formed request rejected by a domain constraint or RPC raise exception.
  "23502": 422,
  "23503": 422,
  "23514": 422,
  "P0001": 422,
  // Unexpected server-side failures.
  "XX000": 500,
  "42P01": 500,
  "42703": 500,
  "08000": 500,
  "08006": 500,
};

/**
 * Map a database error code to a stable HTTP status. Unknown or missing codes
 * default to 500 so internal details are never inferred from error messages.
 */
export function mapGrantErrorToStatus(
  error: RpcErrorLike | null | undefined,
): GrantErrorStatus {
  const code = error?.code?.trim();
  if (!code) return 500;
  return CODE_TO_STATUS[code] ?? 500;
}
