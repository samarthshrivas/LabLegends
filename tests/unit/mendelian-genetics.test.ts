import { describe, expect, it } from "vitest";
import {
  calculatePunnettSquare,
  geneticsConvergenceSeries,
  mendelianGeneticsModel,
  SAMPLE_SIZE_RANGE,
  simulateBreedingCross,
  TRIAL_RANGE,
} from "@/domain/experiments/biology/mendelian-genetics";

describe("Mendelian Genetics conceptual model", () => {
  it("computes exact Punnett ratios for PP × pp, Pp × Pp and Pp × pp", () => {
    const monoHybrid = calculatePunnettSquare(1, 1);
    expect(monoHybrid.probPP).toBe(25);
    expect(monoHybrid.probPp).toBe(50);
    expect(monoHybrid.probpp).toBe(25);
    expect(monoHybrid.dominantPct).toBe(75);
    expect(monoHybrid.recessivePct).toBe(25);

    const allDom = calculatePunnettSquare(2, 0);
    expect(allDom.dominantPct).toBe(100);
    expect(allDom.recessivePct).toBe(0);

    const testCross = calculatePunnettSquare(1, 0);
    expect(testCross.dominantPct).toBe(50);
    expect(testCross.recessivePct).toBe(50);
  });

  it("produces deterministic reproducible breeding trials for identical parameters", () => {
    const a = simulateBreedingCross(1, 1, 32, 3);
    const b = simulateBreedingCross(1, 1, 32, 3);
    expect(a).toEqual(b);
    expect(a.purpleCount + a.whiteCount).toBe(32);
  });

  it("validates genotype codes, sample size and trial bounds", () => {
    expect(
      mendelianGeneticsModel.validate({
        parameters: {
          parent1Genotype: 0,
          parent2Genotype: 2,
          sampleSize: SAMPLE_SIZE_RANGE.min,
          trialNumber: TRIAL_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      mendelianGeneticsModel.validate({
        parameters: {
          parent1Genotype: 1,
          parent2Genotype: 1,
          sampleSize: SAMPLE_SIZE_RANGE.max,
          trialNumber: TRIAL_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = mendelianGeneticsModel.validate({
      parameters: { parent1Genotype: 3, parent2Genotype: -1, sampleSize: 2, trialNumber: 0 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(4);
  });

  it("notes Mendelian assumptions and produces convergence series", () => {
    const result = mendelianGeneticsModel.run({
      parameters: { parent1Genotype: 1, parent2Genotype: 1, sampleSize: 16, trialNumber: 1 },
    });
    expect(result.modelVersion).toContain("conceptual");
    expect(result.warnings.join(" ")).toMatch(/complete dominance/i);
    expect(geneticsConvergenceSeries(1, 1, 1)).toHaveLength(10);
  });
});
