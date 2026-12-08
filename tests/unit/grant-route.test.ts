import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

interface MockSupabaseOptions {
  claims?: unknown;
  claimsError?: { message: string } | null;
  rpcData?: unknown;
  rpcError?: { code?: string | null; message?: string } | null;
}

function makeSupabase(options: MockSupabaseOptions = {}) {
  const rpc = vi.fn().mockResolvedValue({
    data: options.rpcData ?? null,
    error: options.rpcError ?? null,
  });

  const getClaims = vi.fn().mockResolvedValue({
    data: options.claims === undefined ? undefined : { claims: options.claims },
    error: options.claimsError ?? null,
  });

  return {
    auth: { getClaims },
    rpc,
  };
}

function makeRequest(body: unknown, init?: { contentType?: string; rawBody?: string }): NextRequest {
  const headers = new Headers();
  if (init?.contentType) {
    headers.set("content-type", init.contentType);
  }
  return new NextRequest("http://localhost:3000/api/rewards/grant", {
    method: "POST",
    headers,
    body: init?.rawBody ?? JSON.stringify(body),
  });
}

async function loadPost() {
  const mod = await import("@/app/api/rewards/grant/route");
  return mod.POST;
}

const VALID_ATTEMPT_ID = "11111111-1111-4111-8111-111111111111";
const AUTHENTICATED_CLAIMS = {
  sub: "user-123",
  aud: "authenticated",
  is_anonymous: false,
};

describe("POST /api/rewards/grant", () => {
  beforeEach(() => {
    vi.resetModules();
    createClientMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when the caller is unauthenticated", async () => {
    // Arrange
    const supabase = makeSupabase({ claims: null });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();
    const request = makeRequest({ attempt_id: VALID_ATTEMPT_ID });

    // Act
    const response = await POST(request);
    const body = (await response.json()) as unknown;

    // Assert
    expect(response.status).toBe(401);
    expect(response.headers.get("cache-control")).toBe("private, no-store, max-age=0");
    expect(body).toEqual({
      error: { code: "UNAUTHENTICATED", message: "You must be signed in to grant rewards." },
    });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("returns 401 when claims are missing required identity fields", async () => {
    // Arrange
    const invalidClaims = [
      { aud: "authenticated", is_anonymous: false },
      { sub: "user-123", is_anonymous: false },
      { sub: "user-123", aud: "anon", is_anonymous: false },
      { sub: "", aud: "authenticated", is_anonymous: false },
      { sub: "user-123", aud: "authenticated", is_anonymous: true },
    ];
    const POST = await loadPost();

    // Act
    const statuses: number[] = [];
    for (const claims of invalidClaims) {
      const supabase = makeSupabase({ claims });
      createClientMock.mockResolvedValueOnce(supabase);
      const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));
      statuses.push(response.status);
    }

    // Assert
    expect(statuses).toEqual([401, 401, 401, 401, 401]);
  });

  it("returns 401 when getClaims returns an error", async () => {
    // Arrange
    const supabase = makeSupabase({
      claims: AUTHENTICATED_CLAIMS,
      claimsError: { message: "JWT expired" },
    });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));

    // Assert
    expect(response.status).toBe(401);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("returns 400 for malformed JSON", async () => {
    // Arrange
    const supabase = makeSupabase({ claims: AUTHENTICATED_CLAIMS });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();
    const request = new NextRequest("http://localhost:3000/api/rewards/grant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not-json",
    });

    // Act
    const response = await POST(request);
    const body = (await response.json()) as { error: { code: string; message: string } };

    // Assert
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("private, no-store, max-age=0");
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("returns 400 with details when request validation fails", async () => {
    // Arrange
    const supabase = makeSupabase({ claims: AUTHENTICATED_CLAIMS });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: "not-a-uuid" }));
    const body = (await response.json()) as {
      error: { code: string; message: string; details?: string[] };
    };

    // Assert
    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.message).toBe("The request body is invalid.");
    expect(Array.isArray(body.error.details)).toBe(true);
    expect(body.error.details?.length).toBeGreaterThan(0);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("rejects client-supplied xp/score/user_id and does not call RPC", async () => {
    // Arrange
    const supabase = makeSupabase({ claims: AUTHENTICATED_CLAIMS });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();
    const payload = {
      attempt_id: VALID_ATTEMPT_ID,
      xp: 9999,
      score: 100,
      user_id: "attacker-controlled-user",
    };

    // Act
    const response = await POST(makeRequest(payload));
    const body = (await response.json()) as { error: { code: string; details?: string[] } };

    // Assert
    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details?.some((detail) => /unrecognized/i.test(detail))).toBe(true);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("maps RPC errors to safe HTTP responses without leaking DB details", async () => {
    // Arrange
    const cases: Array<{ code: string; status: number; errorCode: string }> = [
      { code: "22P02", status: 400, errorCode: "VALIDATION_ERROR" },
      { code: "28000", status: 401, errorCode: "UNAUTHENTICATED" },
      { code: "42501", status: 403, errorCode: "FORBIDDEN" },
      { code: "P0002", status: 404, errorCode: "NOT_FOUND" },
      { code: "23505", status: 409, errorCode: "CONFLICT" },
      { code: "22023", status: 422, errorCode: "UNPROCESSABLE" },
      { code: "XX000", status: 500, errorCode: "INTERNAL_ERROR" },
      { code: "SOME_UNKNOWN_CODE", status: 500, errorCode: "INTERNAL_ERROR" },
    ];
    const POST = await loadPost();

    // Act
    const results: Array<{ status: number; body: unknown }> = [];
    for (const entry of cases) {
      const supabase = makeSupabase({
        claims: AUTHENTICATED_CLAIMS,
        rpcError: { code: entry.code, message: "secret db detail" },
      });
      createClientMock.mockResolvedValueOnce(supabase);
      const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));
      results.push({ status: response.status, body: await response.json() });
    }

    // Assert
    expect(results.map((result) => result.status)).toEqual(cases.map((entry) => entry.status));
    expect(results.map((result) => (result.body as { error: { code: string } }).error.code)).toEqual(
      cases.map((entry) => entry.errorCode),
    );
    for (const result of results) {
      expect(JSON.stringify(result.body)).not.toContain("secret db detail");
      expect(JSON.stringify(result.body)).not.toContain("XX000");
      expect(JSON.stringify(result.body)).not.toContain("23505");
    }
  });

  it("returns 500 when the RPC result is malformed", async () => {
    // Arrange
    const supabase = makeSupabase({
      claims: AUTHENTICATED_CLAIMS,
      rpcData: { xp: "not-a-number", badges: [], alreadyGranted: false },
    });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));
    const body = (await response.json()) as unknown;

    // Assert
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("private, no-store, max-age=0");
    expect(body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Rewards could not be granted right now." },
    });
  });

  it("returns 200 with the grant outcome and no-store headers on success", async () => {
    // Arrange
    const supabase = makeSupabase({
      claims: AUTHENTICATED_CLAIMS,
      rpcData: { xp: 134, badges: ["mission-solver"], alreadyGranted: false },
    });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));
    const body = (await response.json()) as unknown;

    // Assert
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store, max-age=0");
    expect(body).toEqual({
      data: { xp: 134, badges: ["mission-solver"], alreadyGranted: false },
    });
    expect(supabase.rpc).toHaveBeenCalledTimes(1);
    expect(supabase.rpc).toHaveBeenCalledWith("grant_attempt_rewards", {
      p_attempt_id: VALID_ATTEMPT_ID,
    });
  });

  it("returns the same XP/badges when the RPC reports an idempotent replay", async () => {
    // Arrange
    const rpcResult = {
      xp: 134,
      badges: ["hypothesis-builder", "mission-solver"],
      alreadyGranted: true,
    };
    const supabase = makeSupabase({ claims: AUTHENTICATED_CLAIMS, rpcData: rpcResult });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));
    const body = (await response.json()) as { data: { xp: number; badges: string[]; alreadyGranted: boolean } };

    // Assert
    expect(response.status).toBe(200);
    expect(body.data).toEqual(rpcResult);
    expect(body.data.alreadyGranted).toBe(true);
  });

  it("uses only the validated attempt_id and ignores client-supplied XP/score/user_id by contract", async () => {
    // Arrange
    const supabase = makeSupabase({
      claims: AUTHENTICATED_CLAIMS,
      rpcData: { xp: 50, badges: [], alreadyGranted: false },
    });
    createClientMock.mockResolvedValue(supabase);
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));

    // Assert
    expect(response.status).toBe(200);
    expect(supabase.rpc).toHaveBeenCalledWith("grant_attempt_rewards", {
      p_attempt_id: VALID_ATTEMPT_ID,
    });
    const rpcArgs = supabase.rpc.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(Object.keys(rpcArgs).sort()).toEqual(["p_attempt_id"]);
    expect(rpcArgs).not.toHaveProperty("xp");
    expect(rpcArgs).not.toHaveProperty("score");
    expect(rpcArgs).not.toHaveProperty("user_id");
  });

  it("returns 500 when the Supabase client cannot be created", async () => {
    // Arrange
    createClientMock.mockRejectedValue(new Error("missing env"));
    const POST = await loadPost();

    // Act
    const response = await POST(makeRequest({ attempt_id: VALID_ATTEMPT_ID }));
    const body = (await response.json()) as unknown;

    // Assert
    expect(response.status).toBe(500);
    expect(body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Rewards could not be granted right now." },
    });
  });
});
