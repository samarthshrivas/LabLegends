/**
 * Pure profile hydration for Supabase auth users.
 *
 * The `profiles` row is created by the `on_auth_user_created` trigger in
 * `supabase/migrations/20261127174849_initial_schema.sql`. Client code must
 * never insert or update a profile here: this module only derives a safe,
 * display-ready view from data that has already been read.
 */

import type { Tables } from "@/lib/supabase/database.types";
import type { Role } from "@/types/domain";

/** Matches the `char_length(display_name) between 1 and 80` DB constraint. */
export const MAX_DISPLAY_NAME_LENGTH = 80;

export const DEFAULT_DISPLAY_NAME = "Learner";

export const DEFAULT_ROLE: Role = "student";

/** Untrusted `user_metadata` carried by a Supabase auth user. */
export type UserMetadata = Record<string, unknown>;

/** Server-controlled `app_metadata`; the only metadata allowed to set a role. */
export type AppMetadata = Record<string, unknown>;

/** Only the persisted profile fields needed to build the display view. */
export type ProfileRow = Pick<Tables<"profiles">, "display_name" | "role">;

export interface ProfileSource {
  /** User-editable metadata. Safe for display names, never for authorization. */
  metadata?: UserMetadata | null;
  /** Server-controlled metadata. The only metadata source trusted for role. */
  appMetadata?: AppMetadata | null;
  profile?: ProfileRow | null;
  email?: string | null;
}

export interface ProfileView {
  displayName: string;
  role: Role;
}

function safeDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, MAX_DISPLAY_NAME_LENGTH);
}

function safeEmailLocalPart(email: string | null | undefined): string | null {
  if (typeof email !== "string") return null;
  return safeDisplayName(email.split("@", 1)[0] ?? "");
}

function safeRole(value: unknown): Role {
  return value === "student" || value === "teacher" ? value : DEFAULT_ROLE;
}

/**
 * Derives a display name and role without mutating auth or profile state.
 *
 * Display name precedence: persisted profile -> user metadata -> email local-part.
 * Role precedence: persisted profile -> server-controlled app metadata -> student.
 * User metadata is deliberately never consulted for role.
 */
export function hydrateProfile(source: ProfileSource): ProfileView {
  const { metadata, appMetadata, profile, email } = source;

  const displayName =
    safeDisplayName(profile?.display_name) ??
    safeDisplayName(metadata?.display_name) ??
    safeEmailLocalPart(email) ??
    DEFAULT_DISPLAY_NAME;

  const role = safeRole(profile?.role ?? appMetadata?.role);

  return { displayName, role };
}
