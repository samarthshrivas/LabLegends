import { describe, expect, it } from "vitest";
import {
  calculateReflectionAngle,
  INCIDENCE_RANGE,
  reflectionModel,
  reflectionSeries,
  WAVELENGTH_RANGE,
} from "@/domain/experiments/physics/reflection-of-light";

describe("Reflection of Light model", () => {
  it("enforces angle of reflection equals angle of incidence", () => {
    expect(calculateReflectionAngle(0)).toBe(0);
    expect(calculateReflectionAngle(35)).toBe(35);
    expect(calculateReflectionAngle(72.5)).toBe(72.5);
  });

  it("validates minimum, maximum and invalid angles and wavelengths", () => {
    expect(
      reflectionModel.validate({
        parameters: { incidenceAngle: INCIDENCE_RANGE.min, wavelength: WAVELENGTH_RANGE.min },
      }).isValid,
    ).toBe(true);
    expect(
      reflectionModel.validate({
        parameters: { incidenceAngle: INCIDENCE_RANGE.max, wavelength: WAVELENGTH_RANGE.max },
      }).isValid,
    ).toBe(true);

    const invalid = reflectionModel.validate({
      parameters: { incidenceAngle: 90, wavelength: 200 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(2);
    expect(() => calculateReflectionAngle(-1)).toThrow(/at least 0/);
  });

  it("reports equal angles and deflection independent of wavelength", () => {
    const blue = reflectionModel.run({ parameters: { incidenceAngle: 40, wavelength: 450 } });
    const red = reflectionModel.run({ parameters: { incidenceAngle: 40, wavelength: 650 } });
    expect(blue.observations.find((o) => o.id === "reflectionAngle")?.value).toBe(40);
    expect(red.observations.find((o) => o.id === "reflectionAngle")?.value).toBe(40);
    expect(blue.observations.find((o) => o.id === "deviationAngle")?.value).toBe(100);
  });

  it("produces an identity line series", () => {
    const series = reflectionSeries(10);
    for (const point of series) {
      expect(point.y).toBeCloseTo(point.x, 8);
    }
  });
});
