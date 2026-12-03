/**
 * Pure route rules shared by the proxy and the auth screens.
 *
 * These helpers decide *where* a request should go. They never read cookies,
 * call Supabase or perform navigation, so the redirect policy stays
 * deterministic and unit-testable (domain logic outside React components).
 */
import type { Role } from "@/types/domain";

export const LOGIN_PATH = "/login";
export const STUDENT_WORKSPACE = "/student";
export const TEACHER_WORKSPACE = "/teacher";

/** Prefixes that require a signed-in session. Matching is segment-aware. */
const PROTECTED_PREFIXES: readonly string[] = [
  STUDENT_WORKSPACE,
  TEACHER_WORKSPACE,
  "/lab",
  "/results",
  "/missions",
  "/progress",
  "/tutorial",
];

/** Exact paths that are always reachable, signed in or not. */
const PUBLIC_PATHS: ReadonlySet<string> = new Set([
  "/",
  "/offline",
  "/manifest.webmanifest",
  "/sw.js",
]);

export interface RouteRedirectInput {
  /** Incoming pathname, optionally carrying a query string or hash. */
  path: string;
  isAuthenticated: boolean;
  /** Present for authenticated sessions; a missing role falls back to student. */
  role: Role | null;
}

/**
 * Strip query/hash and trailing slashes so `/student/`, `/student?tab=1`
 * and `/student` all resolve to the same route for matching purposes.
 */
function normalizePath(path: string): string {
  const rawPathname = path.split(/[?#]/, 1)[0] || "/";
  let pathname = rawPathname;

  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    // Keep the raw value when percent-encoding is malformed.
  }

  const withSlash = pathname.replace(/\\/g, "/").replace(/\/{2,}/g, "/");
  const prefixed = withSlash.startsWith("/") ? withSlash : `/${withSlash}`;
  return prefixed.length > 1 ? prefixed.replace(/\/+$/, "") || "/" : prefixed;
}

export function isPublicPath(path: string): boolean {
  return PUBLIC_PATHS.has(normalizePath(path));
}

export function isProtectedPath(path: string): boolean {
  const normalized = normalizePath(path);
  return PROTECTED_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

/**
 * Build a login URL that returns the learner to the protected page.
 * Only same-origin paths are accepted so `next` cannot become an open
 * redirect when the login screen later consumes it.
 */
export function buildLoginRedirect(nextPath: string): string {
  const trimmed = nextPath.trim();
  const safeNext =
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.startsWith("/\\") &&
    !/[\u0000-\u001F\u007F]/.test(trimmed)
      ? trimmed
      : "/";
  return `${LOGIN_PATH}?next=${encodeURIComponent(safeNext)}`;
}

/** Map a role to its post-sign-in landing page. */
export function workspacePathForRole(role: Role): string {
  return role === "teacher" ? TEACHER_WORKSPACE : STUDENT_WORKSPACE;
}

/**
 * Decide the redirect for a request. `null` means "continue to this route".
 * Public and unknown paths are never redirected.
 */
export function resolveRouteRedirect(input: RouteRedirectInput): string | null {
  const normalized = normalizePath(input.path);

  if (isPublicPath(normalized)) return null;

  if (normalized === LOGIN_PATH) {
    return input.isAuthenticated
      ? workspacePathForRole(input.role ?? "student")
      : null;
  }

  if (!input.isAuthenticated && isProtectedPath(normalized)) {
    return buildLoginRedirect(input.path);
  }

  // Teacher routes require the server-controlled teacher role. RLS remains the
  // data authority; this redirect only prevents students from opening teacher UI.
  if (
    input.isAuthenticated &&
    (normalized === TEACHER_WORKSPACE || normalized.startsWith(`${TEACHER_WORKSPACE}/`)) &&
    input.role !== "teacher"
  ) {
    return STUDENT_WORKSPACE;
  }

  return null;
}
