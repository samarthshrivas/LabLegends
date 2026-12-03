import { describe, expect, it } from "vitest";
import {
  calculateAcceleration,
  FORCE_RANGE,
  forceAccelerationSeries,
  MASS_RANGE,
  newtonsSecondLawModel,
  SIM_SPEED_RANGE,
} from "@/domain/experiments/physics/newtons-second-law";

describe("Newton's Second Law model", () => {
  it("calculates acceleration a = F / m for normal inputs", () => {
    expect(calculateAcceleration(10, 5)).toBe(2);
    expect(calculateAcceleration(25, 2.5)).toBe(10);
    expect(calculateAcceleration(50, 25)).toBe(2);
  });

  it("handles minimum and maximum boundary inputs", () => {
    expect(
      newtonsSecondLawModel.validate({
        parameters: {
          appliedForce: FORCE_RANGE.min,
          mass: MASS_RANGE.min,
          simSpeed: SIM_SPEED_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      newtonsSecondLawModel.validate({
        parameters: {
          appliedForce: FORCE_RANGE.max,
          mass: MASS_RANGE.max,
          simSpeed: SIM_SPEED_RANGE.max,
        },
      }).isValid,
    ).toBe(true);
  });

  it("rejects invalid and out-of-range inputs", () => {
    expect(() => calculateAcceleration(10, 0)).toThrow(/greater than zero/);
    expect(() => calculateAcceleration(Number.NaN, 5)).toThrow(/finite/);
    const invalid = newtonsSecondLawModel.validate({
      parameters: { appliedForce: 0, mass: 30, simSpeed: 4 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(3);
  });

  it("produces deterministic kinematics and preserves physical acceleration across simSpeed", () => {
    const normal = newtonsSecondLawModel.run({ parameters: { appliedForce: 20, mass: 4, simSpeed: 1 } });
    const fast = newtonsSecondLawModel.run({ parameters: { appliedForce: 20, mass: 4, simSpeed: 2 } });
    expect(normal.observations.find((o) => o.id === "acceleration")?.value).toBe(5);
    expect(normal.observations.find((o) => o.id === "velocityAt2s")?.value).toBe(10);
    expect(normal.observations.find((o) => o.id === "distanceAt2s")?.value).toBe(10);
    expect(fast.observations.find((o) => o.id === "acceleration")?.value).toBe(5);
  });

  it("produces linear force vs acceleration curves at fixed mass", () => {
    const series = forceAccelerationSeries(5, 10);
    expect(series).toHaveLength(10);
    for (let i = 1; i < series.length; i += 1) {
      expect(series[i].y).toBeGreaterThan(series[i - 1].y);
    }
  });
});
