import { describe, expect, it } from "vitest";
import {
  calculateCellCurrent,
  calculateDepositedMass,
  CELL_VOLTAGE_RANGE,
  COPPER_ELECTRONS,
  COPPER_MOLAR_MASS,
  ELECTROLYSIS_DURATION_RANGE,
  electrolysisMassSeries,
  electrolysisModel,
  ELECTROLYTE_CONC_RANGE,
  FARADAY_CONSTANT,
} from "@/domain/experiments/chemistry/electrolysis";

describe("Electrolysis model", () => {
  it("enforces threshold voltage and calculates Faraday mass m = MIt/(nF)", () => {
    expect(calculateCellCurrent(1.0, 1.0)).toBe(0);
    expect(calculateCellCurrent(1.2, 1.0)).toBe(0);
    const current = calculateCellCurrent(6.0, 1.0);
    expect(current).toBeCloseTo(2.88, 6);

    const expectedMass = (COPPER_MOLAR_MASS * current * 300) / (COPPER_ELECTRONS * FARADAY_CONSTANT);
    expect(calculateDepositedMass(current, 300)).toBeCloseTo(expectedMass, 10);
  });

  it("doubles deposited mass when duration doubles at fixed voltage and concentration", () => {
    const r1 = electrolysisModel.run({
      parameters: { voltage: 6, concentration: 1, duration: 150 },
    });
    const r2 = electrolysisModel.run({
      parameters: { voltage: 6, concentration: 1, duration: 300 },
    });
    const m1 = Number(r1.observations.find((o) => o.id === "depositedMass")?.value);
    const m2 = Number(r2.observations.find((o) => o.id === "depositedMass")?.value);
    expect(m2).toBeCloseTo(m1 * 2, 8);
  });

  it("validates min, max and invalid inputs", () => {
    expect(
      electrolysisModel.validate({
        parameters: {
          voltage: CELL_VOLTAGE_RANGE.min,
          concentration: ELECTROLYTE_CONC_RANGE.min,
          duration: ELECTROLYSIS_DURATION_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      electrolysisModel.validate({
        parameters: {
          voltage: CELL_VOLTAGE_RANGE.max,
          concentration: ELECTROLYTE_CONC_RANGE.max,
          duration: ELECTROLYSIS_DURATION_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = electrolysisModel.validate({
      parameters: { voltage: -1, concentration: 0, duration: 10 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(3);
  });

  it("increases deposited mass monotonically over duration above threshold", () => {
    const series = electrolysisMassSeries(6, 1, 10);
    for (let i = 1; i < series.length; i += 1) {
      expect(series[i].y).toBeGreaterThan(series[i - 1].y);
    }
  });
});
