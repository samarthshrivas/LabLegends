import { describe, expect, it } from "vitest";
import {
  ANGLE_RANGE,
  calculateProjectileMetrics,
  GRAVITY_RANGE,
  projectileMotionModel,
  trajectorySeries,
  VELOCITY_RANGE,
} from "@/domain/experiments/physics/projectile-motion";

describe("Projectile Motion model", () => {
  it("computes ideal projectile range, height and flight time", () => {
    const at45 = calculateProjectileMetrics(20, 45, 10);
    expect(at45.range).toBeCloseTo(40, 8);
    expect(at45.maxHeight).toBeCloseTo(10, 8);
    expect(at45.flightTime).toBeCloseTo(2 * Math.SQRT2, 8);

    // Complementary angles (30° and 60°) yield equal ideal range
    const at30 = calculateProjectileMetrics(30, 30, 9.8);
    const at60 = calculateProjectileMetrics(30, 60, 9.8);
    expect(at30.range).toBeCloseTo(at60.range, 6);
    expect(at60.maxHeight).toBeGreaterThan(at30.maxHeight);
  });

  it("validates min, max and invalid bounds", () => {
    expect(
      projectileMotionModel.validate({
        parameters: {
          initialVelocity: VELOCITY_RANGE.min,
          launchAngle: ANGLE_RANGE.min,
          gravity: GRAVITY_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      projectileMotionModel.validate({
        parameters: {
          initialVelocity: VELOCITY_RANGE.max,
          launchAngle: ANGLE_RANGE.max,
          gravity: GRAVITY_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = projectileMotionModel.validate({
      parameters: { initialVelocity: 0, launchAngle: 90, gravity: 0.5 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(3);
  });

  it("explicitly states air resistance is excluded", () => {
    const result = projectileMotionModel.run({
      parameters: { initialVelocity: 25, launchAngle: 45, gravity: 9.8 },
    });
    expect(result.warnings.join(" ")).toMatch(/air resistance.*excluded/i);
  });

  it("starts and lands at y = 0 in trajectorySeries", () => {
    const pts = trajectorySeries(25, 45, 9.8, 25);
    expect(pts).toHaveLength(25);
    expect(pts[0].x).toBe(0);
    expect(pts[0].y).toBe(0);
    expect(pts[pts.length - 1].y).toBeCloseTo(0, 6);
  });
});
