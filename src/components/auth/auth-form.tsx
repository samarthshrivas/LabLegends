"use client";

import {
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
  type Ref,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import {
  ArrowRight,
  KeyRound,
  LoaderCircle,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button, buttonStyles } from "@/components/ui/button";
import { useSession } from "@/lib/auth/session-provider";
import { hydrateProfile } from "@/lib/auth/profile";
import { workspacePathForRole } from "@/lib/auth/routes";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type AuthVariant = "sign-in" | "sign-up" | "recover";

type GradeBand = "6-8" | "9-10" | "11-12" | "undergrad";
type FieldErrors = Record<string, string>;

const OFFLINE_MESSAGE = "You appear to be offline. Reconnect and try again.";

const FIELD_BASE =
  "w-full rounded-xl border border-line bg-panel-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint/70 " +
  "transition-colors duration-200 focus:border-primary focus:outline-none focus-visible:outline-none disabled:opacity-50";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254, "Email is too long.");
const signInPasswordSchema = z
  .string()
  .min(6, "Use at least 6 characters.")
  .max(128, "Password is too long.");
const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Password is too long.");
const displayNameSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(80, "Keep the display name under 80 characters.");
const gradeBandSchema = z.enum(["6-8", "9-10", "11-12", "undergrad"]);

const signInSchema = z.object({
  email: emailSchema,
  password: signInPasswordSchema,
});
const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: displayNameSchema,
  gradeBand: gradeBandSchema,
});
const requestResetSchema = z.object({ email: emailSchema });
const updatePasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

const WORKFLOW_STEPS = [
  "Change one variable. Hold another steady.",
  "Commit to a prediction before the decisive run.",
  "Cite the observation that settles the claim.",
  "Get criterion-level feedback, then retry freely.",
];

/**
 * Accept only same-origin relative paths. The URL check also rejects
 * backslash tricks such as `/\\example.com` that some browsers treat as
 * protocol-relative URLs.
 */
export function sanitizeNextPath(
  value: string | null | undefined,
  fallback = "/student",
): string {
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

/** Prefer the configured public origin; fall back to the current browser origin. */
function getSiteOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return window.location.origin;
}

/** Read the current URL search string without a setState-in-effect render. */
function subscribeToLocation(): () => void {
  return () => {};
}

function getLocationSearch(): string {
  return typeof window === "undefined" ? "" : window.location.search;
}

function getServerLocationSearch(): string {
  return "";
}

function collectFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !errors[key]) errors[key] = issue.message;
  }
  return errors;
}

/** Map transport and Supabase auth failures to plain, non-sensitive messages. */
function friendlyAuthError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  const normalized = message.toLowerCase();

  if (
    normalized.includes("offline") ||
    normalized.includes("failed to fetch") ||
    normalized.includes("network")
  ) {
    return OFFLINE_MESSAGE;
  }
  if (normalized.includes("invalid login credentials")) {
    return "That email and password don't match. Try again or reset your password.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Check your email for the confirmation link, then sign in.";
  }
  if (
    normalized.includes("already registered") ||
    normalized.includes("user already exists")
  ) {
    return "An account with that email already exists. Sign in instead.";
  }
  if (normalized.includes("password should be at least")) {
    return "Use a password with at least 8 characters.";
  }
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) {
    return "Too many attempts. Wait a moment and try again.";
  }
  if (
    normalized.includes("session missing") ||
    normalized.includes("expired") ||
    normalized.includes("invalid token")
  ) {
    return "That link has expired. Request a new reset link.";
  }
  return "We couldn't complete that request. Please try again.";
}

interface FieldProps {
  id: string;
  label: string;
  type?: "email" | "password" | "text";
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}

function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  placeholder,
  hint,
  error,
  disabled = false,
  inputRef,
}: FieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        disabled={disabled}
        aria-describedby={cn(hint && hintId, error && errorId) || undefined}
        aria-invalid={error ? true : undefined}
        className={cn(FIELD_BASE, error && "border-negative")}
      />
      {hint ? (
        <p id={hintId} className="text-xs leading-relaxed text-ink-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-xs font-medium text-negative">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

/** Shared accessible shell for all account screens. */
export function AuthShell({ eyebrow, title, description, children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_0.9fr]">
      <div className="relative flex flex-col">
        <div className="pointer-events-none absolute inset-0 starfield opacity-40" aria-hidden="true" />
        <header className="relative container-page flex h-16 items-center justify-between">
          <BrandMark />
          <ThemeToggle />
        </header>

        <main className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md space-y-7">
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {eyebrow}
              </p>
              <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
              <p className="text-sm leading-relaxed text-ink-soft">{description}</p>
            </div>
            {children}
          </div>
        </main>

        <footer className="relative container-page flex flex-wrap items-center justify-between gap-2 pb-6 text-xs text-ink-faint">
          <Link href="/" className="hover:text-ink">
            ← Back to overview
          </Link>
          <span>Prototype · synthetic data only</span>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-line bg-canvas-deep lg:block">
        <div className="pointer-events-none absolute inset-0 grid-veil opacity-60" aria-hidden="true" />
        <div
          className="pointer-events-none absolute left-1/2 top-1/3 size-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-[110px]"
          aria-hidden="true"
        />
        <div className="relative flex h-full flex-col justify-center gap-10 p-12 xl:p-16">
          <div>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-primary">
              The defining workflow
            </p>
            <p className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink xl:text-4xl">
              Observe → Question → Hypothesize → Experiment → Analyze → Reward → Observe
            </p>
          </div>
          <ol className="space-y-4">
            {WORKFLOW_STEPS.map((item, index) => (
              <li key={item} className="flex items-start gap-3 text-sm text-ink-soft">
                <span className="numeric grid size-7 shrink-0 place-items-center rounded-full border border-line bg-panel-soft text-[0.6875rem] text-primary">
                  0{index + 1}
                </span>
                {item}
              </li>
            ))}
          </ol>
          <p className="max-w-sm text-xs leading-relaxed text-ink-faint">
            Simulations are idealised teaching models with documented assumptions. They are not measurements and
            the prototype makes no claim of validated learning outcomes.
          </p>
        </div>
      </aside>
    </div>
  );
}

function DemoNotice() {
  return (
    <AuthShell
      eyebrow="Demo entry"
      title="Accounts are off in demo mode"
      description="This prototype uses synthetic local data. No account or password is needed."
    >
      <div className="panel space-y-5 p-5 sm:p-6">
        <p role="status" className="text-sm leading-relaxed text-ink-soft">
          Choose a role and a display name on the demo entry screen. Progress stays in this browser only.
        </p>
        <Link href="/login" className={buttonStyles("primary", "lg", "w-full")}>
          Go to demo entry
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </AuthShell>
  );
}

export function AuthForm({ variant }: { variant: AuthVariant }) {
  const session = useSession();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gradeBand, setGradeBand] = useState<GradeBand>("9-10");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const search = useSyncExternalStore(
    subscribeToLocation,
    getLocationSearch,
    getServerLocationSearch,
  );
  const nextPath = useMemo(() => {
    const requested = new URLSearchParams(search).get("next");
    return requested ? sanitizeNextPath(requested) : null;
  }, [search]);
  const isReset = useMemo(
    () => new URLSearchParams(search).get("reset") === "1",
    [search],
  );

  if (session.mode === "demo") return <DemoNotice />;

  const showUpdatePassword = variant === "recover" && isReset && Boolean(session.user);
  const showExpiredReset = variant === "recover" && isReset && !session.loading && !session.user;

  const copy =
    variant === "sign-in"
      ? {
          eyebrow: "Account access",
          title: "Welcome back",
          description: "Sign in to continue your investigations and keep your reasoning history.",
        }
      : variant === "sign-up"
        ? {
            eyebrow: "Create an account",
            title: "Start your lab notebook",
            description: "Use a pseudonym and a school-approved email. New accounts start as students; teacher access is provisioned separately.",
          }
        : showUpdatePassword
          ? {
              eyebrow: "Account recovery",
              title: "Choose a new password",
              description: "Your reset link was verified. Set a new password to return to your workspace.",
            }
          : showExpiredReset
            ? {
                eyebrow: "Account recovery",
                title: "That reset link expired",
                description: "Request a fresh reset link to choose a new password.",
              }
            : {
                eyebrow: "Account recovery",
                title: "Reset your password",
                description: "We'll email a same-origin reset link. Nothing is sent in demo mode.",
              };

  const submitLabel =
    variant === "sign-in"
      ? "Sign in"
      : variant === "sign-up"
        ? "Create account"
        : showUpdatePassword
          ? "Set new password"
          : "Send reset link";

  const clearMessages = () => {
    setFieldErrors({});
    setFormError(null);
    setNotice(null);
  };

  const handleSignIn = async () => {
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error));
      return;
    }

    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.signInWithPassword(parsed.data);
    if (authError) {
      setFormError(friendlyAuthError(authError));
      return;
    }

    const view = hydrateProfile({
      metadata: data.user?.user_metadata,
      appMetadata: data.user?.app_metadata,
      email: data.user?.email,
    });
    router.push(nextPath ?? workspacePathForRole(view.role));
    router.refresh();
  };

  const handleSignUp = async () => {
    const parsed = signUpSchema.safeParse({ email, password, displayName, gradeBand });
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error));
      return;
    }

    const supabase = createClient();
    // New accounts are always students. Teacher roles are provisioned by an
    // administrator; the client never writes the protected `role` column.
    const destination = nextPath ?? workspacePathForRole("student");
    const emailRedirectTo = `${getSiteOrigin()}/auth/confirm?next=${encodeURIComponent(destination)}`;
    const { data, error: authError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo,
        data: {
          display_name: parsed.data.displayName,
          grade_band: parsed.data.gradeBand,
        },
      },
    });

    if (authError) {
      setFormError(friendlyAuthError(authError));
      return;
    }

    if (data.session) {
      router.push(destination);
      router.refresh();
      return;
    }

    setNotice("Check your email for a confirmation link. You'll return to LabLegends once it's confirmed.");
  };

  const handleRequestReset = async () => {
    const parsed = requestResetSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error));
      return;
    }

    const supabase = createClient();
    const resetDestination = "/recover?reset=1";
    const redirectTo = `${getSiteOrigin()}/auth/confirm?next=${encodeURIComponent(resetDestination)}`;
    const { error: authError } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo,
    });

    if (authError) {
      setFormError(friendlyAuthError(authError));
      return;
    }

    setNotice("If an account exists for that email, a reset link is on its way. Check your inbox.");
  };

  const handleUpdatePassword = async () => {
    if (!session.user) {
      setFormError("That link has expired. Request a new reset link.");
      return;
    }

    const parsed = updatePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setFieldErrors(collectFieldErrors(parsed.error));
      return;
    }

    const supabase = createClient();
    const { error: authError } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (authError) {
      setFormError(friendlyAuthError(authError));
      return;
    }

    setNotice("Password updated. Taking you to your workspace…");
    router.push(nextPath ?? workspacePathForRole(session.user?.role ?? "student"));
    router.refresh();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    clearMessages();

    if (session.isOffline) {
      setFormError(OFFLINE_MESSAGE);
      return;
    }
    if (session.mode !== "supabase") {
      setFormError("Accounts are unavailable in demo mode. Use the demo entry screen instead.");
      return;
    }

    setBusy(true);
    try {
      if (variant === "sign-in") await handleSignIn();
      else if (variant === "sign-up") await handleSignUp();
      else if (showUpdatePassword) await handleUpdatePassword();
      else await handleRequestReset();
    } catch (error) {
      setFormError(friendlyAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell {...copy}>
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={busy}
        aria-describedby="auth-form-status"
        className="panel space-y-5 p-5 sm:p-6"
      >
        <div id="auth-form-status" aria-live="polite" aria-atomic="true" className="space-y-2">
          {session.loading ? (
            <p role="status" className="text-xs text-ink-faint">
              Checking your session…
            </p>
          ) : null}
          {session.isOffline ? (
            <p role="status" className="rounded-lg border border-line bg-panel-soft px-3 py-2 text-xs text-ink-soft">
              {OFFLINE_MESSAGE}
            </p>
          ) : null}
          {session.error ? (
            <p role="alert" className="rounded-lg border border-negative/30 bg-negative-soft px-3 py-2 text-xs text-negative">
              {session.error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="rounded-lg border border-positive/30 bg-positive-soft px-3 py-2 text-xs text-positive">
              {notice}
            </p>
          ) : null}
          {formError ? (
            <p role="alert" className="rounded-lg border border-negative/30 bg-negative-soft px-3 py-2 text-xs text-negative">
              {formError}
            </p>
          ) : null}
        </div>

        {variant === "sign-up" ? (
          <>
            <Field
              id="auth-display-name"
              label="Display name"
              value={displayName}
              onChange={(value) => setDisplayName(value)}
              placeholder="e.g. Ava"
              hint="A pseudonym is fine. Real student details are never collected."
              autoComplete="nickname"
              error={fieldErrors.displayName}
              disabled={busy}
            />

            <div className="space-y-2">
              <label htmlFor="auth-grade-band" className="block text-sm font-medium text-ink">
                Grade band
              </label>
              <select
                id="auth-grade-band"
                value={gradeBand}
                onChange={(event) => setGradeBand(event.target.value as GradeBand)}
                disabled={busy}
                className={FIELD_BASE}
              >
                <option value="6-8">Grades 6–8</option>
                <option value="9-10">Grades 9–10</option>
                <option value="11-12">Grades 11–12</option>
                <option value="undergrad">First-year undergraduate</option>
              </select>
            </div>
          </>
        ) : null}

        {variant === "sign-in" || variant === "sign-up" || (!showUpdatePassword && variant === "recover") ? (
          <Field
            id="auth-email"
            label="Email"
            type="email"
            value={email}
            onChange={(value) => setEmail(value)}
            placeholder="you@example.com"
            autoComplete="email"
            error={fieldErrors.email}
            disabled={busy}
          />
        ) : null}

        {variant === "sign-in" || variant === "sign-up" || showUpdatePassword ? (
          <Field
            id="auth-password"
            label={showUpdatePassword ? "New password" : "Password"}
            type="password"
            value={password}
            onChange={(value) => setPassword(value)}
            placeholder={showUpdatePassword ? "At least 8 characters" : "Your password"}
            autoComplete={showUpdatePassword ? "new-password" : variant === "sign-up" ? "new-password" : "current-password"}
            hint={variant === "sign-up" || showUpdatePassword ? "Use at least 8 characters." : undefined}
            error={fieldErrors.password}
            disabled={busy}
          />
        ) : null}

        {showUpdatePassword ? (
          <Field
            id="auth-confirm-password"
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={(value) => setConfirmPassword(value)}
            placeholder="Repeat your new password"
            autoComplete="new-password"
            error={fieldErrors.confirmPassword}
            disabled={busy}
          />
        ) : null}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
              Working…
            </>
          ) : (
            <>
              {submitLabel}
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
          {variant === "sign-in" ? (
            <>
              <Link href="/sign-up" className="hover:text-ink">
                Create an account
              </Link>
              <Link href="/recover" className="hover:text-ink">
                Forgot password?
              </Link>
            </>
          ) : null}
          {variant === "sign-up" ? (
            <Link href="/login" className="hover:text-ink">
              Already have an account? Sign in
            </Link>
          ) : null}
          {variant === "recover" && !showUpdatePassword ? (
            <Link href="/login" className="hover:text-ink">
              Remembered it? Back to sign in
            </Link>
          ) : null}
          {showUpdatePassword ? (
            <Link href="/recover" className="hover:text-ink">
              Need a new link? Request another
            </Link>
          ) : null}
        </div>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-faint">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-positive" aria-hidden="true" />
          Account data is used only for sign-in and progress. Demo mode never creates an account.
        </p>
      </form>

      <div className="flex items-center justify-center gap-4 text-xs text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="size-3.5" aria-hidden="true" />
          Email confirmation
        </span>
        <span className="inline-flex items-center gap-1.5">
          <KeyRound className="size-3.5" aria-hidden="true" />
          PKCE reset links
        </span>
      </div>
    </AuthShell>
  );
}
