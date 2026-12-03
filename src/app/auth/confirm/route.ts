import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAuthMode } from "@/lib/auth/mode";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const AUTH_ERROR_PATH = "/auth/auth-code-error";

const tokenConfirmSchema = z.object({
  token_hash: z.string().min(1),
  type: z.enum(["signup", "invite", "magiclink", "recovery", "email_change", "email"]),
  next: z.string().optional(),
});

const codeConfirmSchema = z.object({
  code: z.string().min(1),
  next: z.string().optional(),
});

/** Accept only same-origin relative paths; reject protocol-relative tricks. */
function safeNextPath(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;

  try {
    const base = "https://lablegends.local";
    const url = new URL(trimmed, base);
    if (url.origin !== base) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

function redirectTo(request: NextRequest, path: string): NextResponse {
  const response = NextResponse.redirect(new URL(path, request.url));
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}

/**
 * PKCE/email confirmation endpoint.
 *
 * Accepts either a `token_hash` + `type` pair (token-hash email templates) or
 * a `code` (default Supabase confirmation URLs). Both are exchanged on the
 * server before any redirect, and `next` is constrained to a same-origin path.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  if (getAuthMode() === "demo") {
    return redirectTo(request, "/login");
  }

  const params = Object.fromEntries(request.nextUrl.searchParams.entries());
  const tokenResult = tokenConfirmSchema.safeParse(params);
  const codeResult = codeConfirmSchema.safeParse(params);

  if (!tokenResult.success && !codeResult.success) {
    return redirectTo(request, AUTH_ERROR_PATH);
  }

  const supabase = await createClient();

  if (tokenResult.success) {
    const { type, token_hash, next } = tokenResult.data;
    const fallback = type === "recovery" ? "/recover?reset=1" : "/student";
    const { error } = await supabase.auth.verifyOtp({
      type: type as EmailOtpType,
      token_hash,
    });
    if (error) return redirectTo(request, AUTH_ERROR_PATH);
    return redirectTo(request, safeNextPath(next, fallback));
  }

  if (codeResult.success) {
    const { code, next } = codeResult.data;
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return redirectTo(request, AUTH_ERROR_PATH);
    return redirectTo(request, safeNextPath(next, "/student"));
  }

  return redirectTo(request, AUTH_ERROR_PATH);
}
