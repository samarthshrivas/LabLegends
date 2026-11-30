import { describe, expect, it } from "vitest";
import { MISSIONS, missionsBySubject } from "@/data/missions";
import { getExperimentModel, listExperimentModels } from "@/domain/experiments";
import { evaluateAttempt } from "@/domain/evaluation/rubric";
import { calculateXp, evaluateBadges } from "@/domain/rewards/rewards";
import type { ExperimentRun } from "@/types/domain";

function buildControlledRunsForMission(missionIndex: number): ExperimentRun[] {
  const mission = MISSIONS[missionIndex];
  const model = getExperimentModel(mission.experimentModelId);
  if (!model) throw new Error(`Missing model for ${mission.id}`);

  const defaults = Object.fromEntries(mission.parameters.map((p) => [p.id, p.defaultValue]));
  const variedParam = mission.parameters[0];
  const step1 = Math.min(variedParam.max, variedParam.defaultValue + variedParam.step * 2);
  const step2 =
    step1 === variedParam.defaultValue
      ? Math.max(variedParam.min, variedParam.defaultValue - variedParam.step * 2)
      : Math.min(variedParam.max, variedParam.defaultValue + variedParam.step * 4);
  const paramSets = [
    defaults,
    { ...defaults, [variedParam.id]: step1 },
    { ...defaults, [variedParam.id]: step2 },
  ];

  return paramSets.map((parameters, idx) => {
    const res = model.run({ parameters });
    return {
      id: `run_${mission.id}_${idx + 1}`,
      runNumber: idx + 1,
      parameters,
      observations: res.observations,
      warnings: res.warnings,
      createdAt: "2026-11-30T10:00:00.000Z",
    };
  });
}

describe("LabLegends 12-mission catalogue and integration", () => {
  it("contains exactly 12 missions (4 Physics, 4 Chemistry, 4 Biology)", () => {
    expect(MISSIONS).toHaveLength(12);
    expect(missionsBySubject("physics")).toHaveLength(4);
    expect(missionsBySubject("chemistry")).toHaveLength(4);
    expect(missionsBySubject("biology")).toHaveLength(4);
    expect(listExperimentModels()).toHaveLength(12);
  });

  it("registers a valid experiment model and passes default parameters for every mission", () => {
    for (const mission of MISSIONS) {
      const model = getExperimentModel(mission.experimentModelId);
      expect(model).toBeDefined();
      const defaults = Object.fromEntries(mission.parameters.map((p) => [p.id, p.defaultValue]));
      expect(model?.validate({ parameters: defaults }).isValid).toBe(true);
      const res = model?.run({ parameters: defaults });
      expect(res?.observations.length).toBeGreaterThanOrEqual(3);
      expect(res?.explanation.length).toBeGreaterThan(20);
      expect(mission.hints.length).toBeGreaterThanOrEqual(3);
      expect(mission.objectives.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("keeps biology missions explicitly marked as pending-subject-review", () => {
    for (const bioMission of missionsBySubject("biology")) {
      expect(bioMission.reviewStatus).toBe("pending-subject-review");
    }
  });

  it("supports controlled multi-run comparison, rubric evaluation, XP and badges across all 12 missions", () => {
    MISSIONS.forEach((mission, index) => {
      const runs = buildControlledRunsForMission(index);
      const firstNumericObs = runs[1].observations.find((o) => typeof o.value === "number");
      const citedNum = typeof firstNumericObs?.value === "number" ? firstNumericObs.value.toFixed(2) : "1.00";
      const concept = mission.concepts[0] ?? "relationship";

      const submission = {
        prediction: `If ${mission.parameters[0].label.toLowerCase()} increases from ${mission.parameters[0].defaultValue}, the ${firstNumericObs?.label.toLowerCase() ?? "rate"} will change noticeably.`,
        justification: `Because ${concept} connects these variables in a proportional or inverse relationship when other controls stay constant.`,
        conclusion: `The evidence shows ${firstNumericObs?.label ?? "the reading"} reached ${citedNum} across three controlled runs because only ${mission.parameters[0].label.toLowerCase()} changed, supporting my prediction.`,
        runs,
      };

      const evaluation = evaluateAttempt(submission, {
        rubric: mission.rubric,
        masteryThreshold: mission.masteryThreshold,
        concepts: mission.concepts,
        subject: mission.subject,
      });

      expect(evaluation.passed).toBe(true);
      expect(evaluation.total).toBeGreaterThanOrEqual(mission.masteryThreshold);

      const xp = calculateXp(mission.baseXp, evaluation, { runs });
      expect(xp.xp).toBeGreaterThan(0);

      const badges = evaluateBadges(
        {
          id: `att_${mission.id}`,
          missionId: mission.id,
          missionVersion: mission.version,
          status: "completed",
          prediction: submission.prediction,
          justification: submission.justification,
          conclusion: submission.conclusion,
          runs,
          hintsUsed: 0,
          revealedHintIds: [],
          evaluation,
          xpAwarded: xp.xp,
          startedAt: "2026-11-30T10:00:00.000Z",
          completedAt: "2026-11-30T10:05:00.000Z",
        },
        evaluation,
      );
      expect(badges).toContain("careful-observer");
      expect(badges).toContain("variable-controller");
      expect(badges).toContain("evidence-detective");
      expect(badges).toContain("mission-solver");
    });
  });

  it("supports reset to exact default parameters for every mission", () => {
    for (const mission of MISSIONS) {
      const model = getExperimentModel(mission.experimentModelId)!;
      const defaults = Object.fromEntries(mission.parameters.map((p) => [p.id, p.defaultValue]));
      const runA = model.run({ parameters: defaults });
      const runB = model.run({ parameters: { ...defaults } });
      expect(runA.observations).toEqual(runB.observations);
    }
  });
});
