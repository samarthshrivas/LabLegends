import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getAuthMode, isExplicitDemoChoice, resolveAuthMode } from "@/lib/auth/mode";

const VALID_URL = "https://example.supabase.co";
const VALID_KEY = "sb_publishable_test";

const configuredSupabase = {
  supabaseUrl: VALID_URL,
  supabasePublishableKey: VALID_KEY,
};

describe("resolveAuthMode", () => {
  it("returns demo when demo mode env is true even with valid Supabase env", () => {
    expect(resolveAuthMode({ demoModeEnv: "true", ...configuredSupabase })).toBe("demo");
  });

  it("returns demo when demo mode env is TRUE in mixed case with whitespace", () => {
    expect(resolveAuthMode({ demoModeEnv: " TRUE ", ...configuredSupabase })).toBe("demo");
  });

  it("returns demo when Supabase env is absent", () => {
    expect(resolveAuthMode({ demoModeEnv: "false" })).toBe("demo");
  });

  it("returns demo when the Supabase URL is invalid", () => {
    expect(
      resolveAuthMode({
        demoModeEnv: "false",
        supabaseUrl: "not-a-url",
        supabasePublishableKey: VALID_KEY,
      }),
    ).toBe("demo");
  });

  it("returns demo when the Supabase publishable key is empty", () => {
    expect(
      resolveAuthMode({
        demoModeEnv: "false",
        supabaseUrl: VALID_URL,
        supabasePublishableKey: "",
      }),
    ).toBe("demo");
  });

  it("returns supabase only when demo mode is false and Supabase env is valid", () => {
    expect(resolveAuthMode({ demoModeEnv: "false", ...configuredSupabase })).toBe("supabase");
  });

  it("returns demo when demo mode env is absent even with valid Supabase env", () => {
    expect(resolveAuthMode(configuredSupabase)).toBe("demo");
  });

  it("returns demo when demo mode env is invalid even with valid Supabase env", () => {
    expect(resolveAuthMode({ demoModeEnv: "yes", ...configuredSupabase })).toBe("demo");
  });

  it("forces demo for an explicit user choice even when Supabase is configured", () => {
    expect(
      resolveAuthMode({
        demoModeEnv: "false",
        ...configuredSupabase,
        explicitDemoChoice: true,
      }),
    ).toBe("demo");
  });

  it("uses Supabase when the explicit demo choice is false and env is valid", () => {
    expect(
      resolveAuthMode({
        demoModeEnv: "false",
        ...configuredSupabase,
        explicitDemoChoice: false,
      }),
    ).toBe("supabase");
  });
});

describe("isExplicitDemoChoice", () => {
  it("recognises demo query-param and stored-preference values", () => {
    for (const value of ["1", "true", "demo", " DEMO "]) {
      expect(isExplicitDemoChoice(value)).toBe(true);
    }
  });

  it("ignores absent, empty and unrelated values", () => {
    for (const value of [undefined, null, "", "false", "supabase"]) {
      expect(isExplicitDemoChoice(value)).toBe(false);
    }
  });
});

const ENV_KEYS = [
  "NEXT_PUBLIC_DEMO_MODE",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
] as const;

const originalEnv = Object.fromEntries(
  ENV_KEYS.map((key) => [key, process.env[key]]),
) as Record<(typeof ENV_KEYS)[number], string | undefined>;

beforeEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("getAuthMode", () => {
  it("returns demo when no environment is configured", () => {
    expect(getAuthMode()).toBe("demo");
  });

  it("returns supabase when demo mode is false and env is valid", () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "false";
    process.env.NEXT_PUBLIC_SUPABASE_URL = VALID_URL;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = VALID_KEY;

    expect(getAuthMode()).toBe("supabase");
  });

  it("honours an explicit demo choice over configured Supabase env", () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "false";
    process.env.NEXT_PUBLIC_SUPABASE_URL = VALID_URL;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = VALID_KEY;

    expect(getAuthMode(true)).toBe("demo");
  });

  it("falls back to the legacy anon key", () => {
    process.env.NEXT_PUBLIC_DEMO_MODE = "false";
    process.env.NEXT_PUBLIC_SUPABASE_URL = VALID_URL;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "legacy-anon-key";

    expect(getAuthMode()).toBe("supabase");
  });
});
