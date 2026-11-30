import { describe, expect, it } from "vitest";
import {
  ACID_CONCENTRATION_RANGE,
  BASE_CONCENTRATION_RANGE,
  calculateEquivalenceVolume,
  calculateTitrationPh,
  TITRANT_VOLUME_RANGE,
  titrationModel,
  titrationSeries,
} from "@/domain/experiments/chemistry/acid-base-titration";

describe("Acid-Base Titration model", () => {
  it("computes equivalence volume and exact pH = 7.00 at equivalence", () => {
    const eq = calculateEquivalenceVolume(0.1, 0.1);
    expect(eq).toBe(25);
    expect(calculateTitrationPh(0.1, 0.1, 25)).toBeCloseTo(7.0, 6);
    expect(calculateTitrationPh(0.2, 0.1, 50)).toBeCloseTo(7.0, 6);
  });

  it("shows acidic initial pH and basic excess pH", () => {
    expect(calculateTitrationPh(0.1, 0.1, 0)).toBeCloseTo(1.0, 6);
    expect(calculateTitrationPh(0.1, 0.1, 50)).toBeGreaterThan(12);
  });

  it("validates minimum, maximum and invalid inputs", () => {
    expect(
      titrationModel.validate({
        parameters: {
          acidConcentration: ACID_CONCENTRATION_RANGE.min,
          baseConcentration: BASE_CONCENTRATION_RANGE.min,
          titrantVolume: TITRANT_VOLUME_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      titrationModel.validate({
        parameters: {
          acidConcentration: ACID_CONCENTRATION_RANGE.max,
          baseConcentration: BASE_CONCENTRATION_RANGE.max,
          titrantVolume: TITRANT_VOLUME_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = titrationModel.validate({
      parameters: { acidConcentration: 0, baseConcentration: 1, titrantVolume: -5 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(3);
  });

  it("reports indicator transition and non-decreasing titration curve", () => {
    const atEq = titrationModel.run({
      parameters: { acidConcentration: 0.1, baseConcentration: 0.1, titrantVolume: 25 },
    });
    expect(atEq.warnings.join(" ")).toMatch(/equivalence point/i);
    expect(atEq.observations.find((o) => o.id === "ph")?.value).toBeCloseTo(7, 5);

    const curve = titrationSeries(0.1, 0.1);
    for (let i = 1; i < curve.length; i += 1) {
      expect(curve[i].y).toBeGreaterThanOrEqual(curve[i - 1].y);
    }
  });
});
