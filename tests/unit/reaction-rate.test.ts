import { describe, expect, it } from "vitest";
import {
  calculateRateConstant,
  calculateReactionOutcome,
  DURATION_RANGE,
  REACTANT_CONC_RANGE,
  reactionProgressSeries,
  reactionRateModel,
  TEMPERATURE_RANGE,
} from "@/domain/experiments/chemistry/reaction-rate";

describe("Reaction Rate conceptual model", () => {
  it("increases rate constant with temperature and bounds product below initial concentration", () => {
    expect(calculateRateConstant(50)).toBeGreaterThan(calculateRateConstant(25));
    const lowTemp = calculateReactionOutcome(15, 1.0, 20);
    const highTemp = calculateReactionOutcome(60, 1.0, 20);
    expect(highTemp.initialRate).toBeGreaterThan(lowTemp.initialRate);
    expect(highTemp.productFormed).toBeGreaterThan(lowTemp.productFormed);
    expect(highTemp.productFormed).toBeLessThanOrEqual(1.0);
  });

  it("scales initial rate linearly with concentration at constant temperature", () => {
    const r1 = calculateReactionOutcome(30, 0.5, 20);
    const r2 = calculateReactionOutcome(30, 1.0, 20);
    expect(r2.initialRate).toBeCloseTo(r1.initialRate * 2, 8);
  });

  it("validates bounds and rejects invalid values", () => {
    expect(
      reactionRateModel.validate({
        parameters: {
          temperature: TEMPERATURE_RANGE.min,
          concentration: REACTANT_CONC_RANGE.min,
          duration: DURATION_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      reactionRateModel.validate({
        parameters: {
          temperature: TEMPERATURE_RANGE.max,
          concentration: REACTANT_CONC_RANGE.max,
          duration: DURATION_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = reactionRateModel.validate({
      parameters: { temperature: 5, concentration: 3, duration: 0 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(3);
  });

  it("distinguishes conceptual simulation from empirical measurements and increases product over time", () => {
    const result = reactionRateModel.run({
      parameters: { temperature: 40, concentration: 1.2, duration: 25 },
    });
    expect(result.modelVersion).toContain("conceptual");
    expect(result.warnings.join(" ")).toMatch(/conceptual kinetic model/i);

    const curve = reactionProgressSeries(35, 1.0, 12);
    expect(curve[0].y).toBe(0);
    for (let i = 1; i < curve.length; i += 1) {
      expect(curve[i].y).toBeGreaterThan(curve[i - 1].y);
    }
  });
});
