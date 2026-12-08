import { describe, expect, it } from "vitest";

import { evaluateAttempt } from "@/domain/evaluation/rubric";
import { calculateXp } from "@/domain/rewards/rewards";
import { MISSIONS } from "@/data/missions";
import {
  mapGrantErrorToStatus,
  toGrantOutcome,
  validateGrantRequest,
  validateGrantResult,
  type GrantErrorStatus,
} from "@/lib/rewards/grant-response";
import type { Attempt, Evaluation, ExperimentRun } from "@/types/domain";

const VALID_ATTEMPT_ID = "11111111-1111-4111-8111-111111111111";

function makeEvaluation(overrides: Partial<Evaluation> = {}): Evaluation {
  return {
    criteria: [
      {
        id: "prediction",
        label: "Prediction",
        weight: 20,
        score: 3,
        maxScore: 4,
        strength: "Clear prediction.",
        nextStep: "Add a number.",
      },
      {
        id: "evidence",
        label: "Evidence",
        weight: 20,
        score: 4,
        maxScore: 4,
        strength: "Cited evidence.",
        nextStep: "Keep citing values.",
      },
    ],
    total: 75,
    masteryThreshold: 70,
    passed: true,
    headline: "Strong scientific reasoning",
    summary: "You met the mastery threshold.",
    strengths: ["Clear prediction."],
    nextSteps: ["Add a number."],
    rubricVersion: "1.0.0",
    createdAt: "2026-11-29T00:00:00.000Z",
    ...overrides,
  };
}

function makeRuns(count: number): ExperimentRun[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `run-${index + 1}`,
    runNumber: index + 1,
    parameters: { voltage: 12, resistance: 12 / (index + 1) },
    observations: [
      {
        id: "current",
        label: "Current",
        value: index + 1,
        unit: "A",
        description: "Measured current.",
      },
    ],
    warnings: [],
    createdAt: "2026-11-29T00:00:00.000Z",
  }));
}

describe("validateGrantRequest", () => {
  it("accepts a valid attempt UUID", () => {
    // Arrange
    const payload = { attempt_id: VALID_ATTEMPT_ID };

    // Act
    const result = validateGrantRequest(payload);

    // Assert
    expect(result).toEqual({
      success: true,
      data: { attempt_id: VALID_ATTEMPT_ID },
    });
  });

  it("rejects an invalid UUID attempt_id", () => {
    // Arrange
    const payload = { attempt_id: "not-a-uuid" };

    // Act
    const result = validateGrantRequest(payload);

    // Assert
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.issues.length).toBeGreaterThan(0);
    }
  });

  it("rejects a missing attempt_id", () => {
    // Arrange
    const payload = {};

    // Act
    const result = validateGrantRequest(payload);

    // Assert
    expect(result.success).toBe(false);
  });

  it("rejects extra client-supplied xp, score, and user_id fields", () => {
    // Arrange
    const payload = {
      attempt_id: VALID_ATTEMPT_ID,
      xp: 999,
      score: 100,
      user_id: "22222222-2222-4222-8222-222222222222",
    };

    // Act
    const result = validateGrantRequest(payload);

    // Assert
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.issues.some((issue) => /unrecognized/i.test(issue))).toBe(true);
    }
  });

  it("rejects non-object payloads", () => {
    // Arrange
    const payloads: unknown[] = [null, "attempt", 42, ["attempt"]];

    // Act
    const results = payloads.map((payload) => validateGrantRequest(payload));

    // Assert
    for (const result of results) {
      expect(result.success).toBe(false);
    }
  });
});

describe("validateGrantResult", () => {
  it("accepts a valid grant result", () => {
    // Arrange
    const payload = { xp: 120, badges: ["mission-solver"], alreadyGranted: false };

    // Act
    const result = validateGrantResult(payload);

    // Assert
    expect(result).toEqual({ success: true, data: payload });
  });

  it("accepts an idempotent replay result with alreadyGranted true", () => {
    // Arrange
    const payload = {
      xp: 120,
      badges: ["hypothesis-builder", "mission-solver"],
      alreadyGranted: true,
    };

    // Act
    const result = validateGrantResult(payload);

    // Assert
    expect(result).toEqual({ success: true, data: payload });
  });

  it("rejects malformed grant results", () => {
    // Arrange
    const payloads: unknown[] = [
      null,
      {},
      { xp: -1, badges: [], alreadyGranted: false },
      { xp: 10, badges: [1], alreadyGranted: false },
      { xp: 10, badges: [], alreadyGranted: "yes" },
      { xp: "10", badges: [], alreadyGranted: false },
    ];

    // Act
    const results = payloads.map((payload) => validateGrantResult(payload));

    // Assert
    for (const result of results) {
      expect(result.success).toBe(false);
    }
  });
});

describe("toGrantOutcome", () => {
  it("returns the same XP and badges for an idempotent replay", () => {
    // Arrange
    const result = {
      xp: 134,
      badges: ["hypothesis-builder", "careful-observer"],
      alreadyGranted: true,
    };

    // Act
    const outcome = toGrantOutcome(result);

    // Assert
    expect(outcome).toEqual({
      xp: 134,
      badges: ["hypothesis-builder", "careful-observer"],
      alreadyGranted: true,
    });
  });

  it("copies badges so callers cannot mutate the parsed result", () => {
    // Arrange
    const result = { xp: 80, badges: ["mission-solver"], alreadyGranted: false };

    // Act
    const outcome = toGrantOutcome(result);
    (outcome.badges as string[]).push("mutated");

    // Assert
    expect(result.badges).toEqual(["mission-solver"]);
    expect(outcome.badges).toEqual(["mission-solver", "mutated"]);
  });
});

describe("mapGrantErrorToStatus", () => {
  const cases: ReadonlyArray<{ code: string | null | undefined; status: GrantErrorStatus }> = [
    { code: "22P02", status: 400 },
    { code: "PGRST100", status: 400 },
    { code: "22023", status: 422 },
    { code: "28000", status: 401 },
    { code: "PGRST301", status: 401 },
    { code: "401", status: 401 },
    { code: "42501", status: 403 },
    { code: "P0002", status: 404 },
    { code: "PGRST116", status: 404 },
    { code: "23505", status: 409 },
    { code: "40001", status: 409 },
    { code: "23502", status: 422 },
    { code: "23503", status: 422 },
    { code: "23514", status: 422 },
    { code: "P0001", status: 422 },
    { code: "XX000", status: 500 },
    { code: "42P01", status: 500 },
    { code: "42703", status: 500 },
    { code: "08000", status: 500 },
    { code: "08006", status: 500 },
    { code: "SOMETHING_ELSE", status: 500 },
    { code: "", status: 500 },
    { code: "   ", status: 500 },
    { code: null, status: 500 },
    { code: undefined, status: 500 },
  ];

  it("maps every known error code and unknown/missing codes to the expected status", () => {
    // Arrange
    const inputs = cases.map((entry) => ({ error: { code: entry.code }, expected: entry.status }));

    // Act
    const actual = inputs.map((input) => mapGrantErrorToStatus(input.error));

    // Assert
    expect(actual).toEqual(inputs.map((input) => input.expected));
  });

  it("defaults to 500 when the error object is missing", () => {
    // Arrange
    const errors = [null, undefined];

    // Act
    const statuses = errors.map((error) => mapGrantErrorToStatus(error));

    // Assert
    expect(statuses).toEqual([500, 500]);
  });

  it("covers all required HTTP status classes", () => {
    // Arrange
    const requiredStatuses: GrantErrorStatus[] = [400, 401, 403, 404, 409, 422, 500];

    // Act
    const mappedStatuses = new Set(cases.map((entry) => entry.status));

    // Assert
    for (const status of requiredStatuses) {
      expect(mappedStatuses.has(status)).toBe(true);
    }
  });
});

describe("reward grant invariants", () => {
  it("applies no speed bonus to XP", () => {
    // Arrange
    const evaluation = makeEvaluation({ total: 80 });
    const attempt: Pick<Attempt, "runs"> = { runs: makeRuns(1) };

    // Act
    const result = calculateXp(100, evaluation, attempt);

    // Assert
    expect(JSON.stringify(result)).not.toMatch(/speed|time|duration/i);
    expect(result.breakdown.map((item) => item.label)).not.toContain("Speed bonus");
  });

  it("never reduces XP when a student retries with more evidence", () => {
    // Arrange
    const evaluation = makeEvaluation({ total: 72 });
    const firstAttempt: Pick<Attempt, "runs"> = { runs: makeRuns(1) };
    const retryAttempt: Pick<Attempt, "runs"> = { runs: makeRuns(3) };

    // Act
    const firstGrant = calculateXp(100, evaluation, firstAttempt);
    const retryGrant = calculateXp(100, evaluation, retryAttempt);

    // Assert
    expect(retryGrant.xp).toBeGreaterThanOrEqual(firstGrant.xp);
    expect(firstGrant.xp).toBeGreaterThan(0);
  });

  it("keeps XP deterministic for the same evaluation and attempt evidence", () => {
    // Arrange
    const mission = MISSIONS[0];
    const runs = makeRuns(3);
    const evaluation = evaluateAttempt(
      {
        prediction: "If resistance falls, current rises because V = IR.",
        justification: "Current is inversely proportional to resistance at constant voltage.",
        conclusion: "The evidence shows current rose from 1 A to 3 A because voltage was constant.",
        runs,
      },
      {
        rubric: mission.rubric,
        masteryThreshold: mission.masteryThreshold,
        concepts: mission.concepts,
        subject: mission.subject,
      },
    );

    // Act
    const first = calculateXp(mission.baseXp, evaluation, { runs });
    const second = calculateXp(mission.baseXp, evaluation, { runs });

    // Assert
    expect(second).toEqual(first);
    expect(evaluation.passed).toBe(true);
  });
});
