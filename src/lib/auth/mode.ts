import { z } from "zod";

/** The active authentication mode. */
export type AuthMode = "demo" | "supabase";

// Every external signal is validated at the boundary with Zod. Invalid or
// absent signals deliberately fall back to demo mode (fail-safe, never fail-open).
const demoModeFlagSchema = z.enum(["true", "false"]);
const supabaseEnvSchema = z.object({
  url: z.string().url(),
  publishableKey: z.string().min(1),
});
const explicitDemoSignalSchema = z.enum(["1", "true", "demo"]);

const authModeInputSchema = z.object({
  demoModeEnv: z.string().optional(),
  supabaseUrl: z.string().optional(),
  supabasePublishableKey: z.string().optional(),
  explicitDemoChoice: z.boolean().optional(),
});

export type AuthModeInput = z.infer<typeof authModeInputSchema>;

/**
 * Resolve the auth mode from explicit signals. Pure: no env reads, no side effects.
 *
 * Precedence (highest first):
 *   1. explicit demo choice (reserved for a future server-validated toggle) -> demo
 *   2. NEXT_PUBLIC_DEMO_MODE=true -> demo
 *   3. absent/invalid demo flag or Supabase env -> demo
 *   4. demo flag === "false" AND valid Supabase env -> supabase
 */
export function resolveAuthMode(input: AuthModeInput): AuthMode {
  const parsed = authModeInputSchema.safeParse(input);
  if (!parsed.success) return "demo";

  const { demoModeEnv, supabaseUrl, supabasePublishableKey, explicitDemoChoice } = parsed.data;

  if (explicitDemoChoice === true) return "demo";

  const demoFlag = demoModeFlagSchema.safeParse(demoModeEnv?.trim().toLowerCase());
  if (!demoFlag.success || demoFlag.data === "true") return "demo";

  const supabase = supabaseEnvSchema.safeParse({
    url: supabaseUrl,
    publishableKey: supabasePublishableKey,
  });
  if (!supabase.success) return "demo";

  return "supabase";
}

/**
 * Interpret a raw demo signal as an explicit demo choice. This helper is
 * reserved for a future server-validated toggle; the current UI exposes only
 * the environment flag. Unrecognised values are ignored.
 */
export function isExplicitDemoChoice(value: string | null | undefined): boolean {
  return explicitDemoSignalSchema.safeParse(value?.trim().toLowerCase()).success;
}

/**
 * Read the auth mode from process.env. Thin impure wrapper so the resolver
 * above stays pure and independently testable.
 */
export function getAuthMode(explicitDemoChoice?: boolean): AuthMode {
  return resolveAuthMode({
    demoModeEnv: process.env.NEXT_PUBLIC_DEMO_MODE,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    explicitDemoChoice,
  });
}
