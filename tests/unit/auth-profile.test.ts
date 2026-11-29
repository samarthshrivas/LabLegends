import { describe, expect, it } from "vitest";
import {
  DEFAULT_DISPLAY_NAME,
  hydrateProfile,
  MAX_DISPLAY_NAME_LENGTH,
} from "@/lib/auth/profile";
import type { ProfileRow } from "@/lib/auth/profile";

const profileRow = (overrides: Partial<ProfileRow> = {}): ProfileRow => ({
  display_name: "Stored Name",
  role: "student",
  ...overrides,
});

describe("hydrateProfile", () => {
  it("prefers the persisted profile row over auth metadata", () => {
    const result = hydrateProfile({
      profile: profileRow({ display_name: "Stored Name", role: "teacher" }),
      metadata: { display_name: "Metadata Name", role: "student" },
      email: "ignored@example.com",
    });

    expect(result).toEqual({ displayName: "Stored Name", role: "teacher" });
  });

  it("uses metadata display name and server-controlled app metadata role", () => {
    const result = hydrateProfile({
      metadata: { display_name: "Meta Learner" },
      appMetadata: { role: "teacher" },
    });

    expect(result).toEqual({ displayName: "Meta Learner", role: "teacher" });
  });

  it("ignores user-editable metadata role", () => {
    const result = hydrateProfile({
      metadata: { display_name: "Meta Learner", role: "teacher" },
    });

    expect(result).toEqual({ displayName: "Meta Learner", role: "student" });
  });

  it("falls back to the email local-part when metadata has no display name", () => {
    const result = hydrateProfile({ metadata: {}, email: "ada@example.com" });

    expect(result).toEqual({ displayName: "ada", role: "student" });
  });

  it("falls back to Learner when metadata, profile and email are all missing", () => {
    expect(hydrateProfile({})).toEqual({
      displayName: DEFAULT_DISPLAY_NAME,
      role: "student",
    });
    expect(
      hydrateProfile({ metadata: null, profile: null, email: null }),
    ).toEqual({ displayName: DEFAULT_DISPLAY_NAME, role: "student" });
  });

  it("falls back to Learner when the email is null or has no local-part", () => {
    expect(hydrateProfile({ metadata: {}, email: null }).displayName).toBe(
      DEFAULT_DISPLAY_NAME,
    );
    expect(hydrateProfile({ metadata: {}, email: "@example.com" }).displayName).toBe(
      DEFAULT_DISPLAY_NAME,
    );
  });

  it("defaults to student when the app metadata role is not exactly student or teacher", () => {
    for (const role of ["admin", "TEACHER", " teacher ", 42, null]) {
      expect(hydrateProfile({ appMetadata: { role } }).role).toBe("student");
    }
  });

  it("trims and truncates overlong display names to the 80 character constraint", () => {
    const longName = `  ${"x".repeat(MAX_DISPLAY_NAME_LENGTH + 25)}  `;

    const fromMetadata = hydrateProfile({ metadata: { display_name: longName } });
    const fromProfile = hydrateProfile({
      profile: profileRow({ display_name: longName }),
    });

    expect(fromMetadata.displayName).toBe("x".repeat(MAX_DISPLAY_NAME_LENGTH));
    expect(fromProfile.displayName).toBe("x".repeat(MAX_DISPLAY_NAME_LENGTH));
  });

  it("ignores whitespace-only and non-string display names", () => {
    expect(
      hydrateProfile({
        metadata: { display_name: "   " },
        email: "grace@example.com",
      }).displayName,
    ).toBe("grace");
    expect(
      hydrateProfile({
        metadata: { display_name: 123 },
        email: "grace@example.com",
      }).displayName,
    ).toBe("grace");
  });

  it("does not mutate the supplied metadata or profile row", () => {
    const metadata = { display_name: "  Ada  ", role: "teacher" };
    const row = profileRow({ display_name: "  Stored  " });
    const metadataSnapshot = { ...metadata };
    const rowSnapshot = { ...row };

    hydrateProfile({ metadata, profile: row });

    expect(metadata).toEqual(metadataSnapshot);
    expect(row).toEqual(rowSnapshot);
  });
});
