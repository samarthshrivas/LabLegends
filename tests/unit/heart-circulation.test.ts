import { describe, expect, it } from "vitest";
import {
  calculateCirculationMetrics,
  cardiacOutputSeries,
  CIRCULATION_SPEED_RANGE,
  HEART_RATE_RANGE,
  heartCirculationModel,
} from "@/domain/experiments/biology/heart-circulation";

describe("Heart and Blood Circulation conceptual model", () => {
  it("calculates beat period, beats per minute and conceptual cardiac output", () => {
    const resting = calculateCirculationMetrics(60);
    expect(resting.cycleDuration).toBeCloseTo(1.0, 8);
    expect(resting.beatsIn60s).toBe(60);
    expect(resting.cardiacOutput).toBeCloseTo(4.2, 8);

    const active = calculateCirculationMetrics(120);
    expect(active.cycleDuration).toBeCloseTo(0.5, 8);
    expect(active.cardiacOutput).toBeCloseTo(8.4, 8);
  });

  it("validates minimum, maximum and invalid BPM and speed values", () => {
    expect(
      heartCirculationModel.validate({
        parameters: {
          heartRate: HEART_RATE_RANGE.min,
          simSpeed: CIRCULATION_SPEED_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      heartCirculationModel.validate({
        parameters: {
          heartRate: HEART_RATE_RANGE.max,
          simSpeed: CIRCULATION_SPEED_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = heartCirculationModel.validate({
      parameters: { heartRate: 20, simSpeed: 3 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(2);
  });

  it("explicitly labels itself as a simplified educational non-clinical model", () => {
    const result = heartCirculationModel.run({ parameters: { heartRate: 70, simSpeed: 1 } });
    expect(result.modelVersion).toContain("conceptual");
    expect(result.warnings.join(" ")).toMatch(/not a clinical simulator/i);

    const series = cardiacOutputSeries(10);
    for (let i = 1; i < series.length; i += 1) {
      expect(series[i].y).toBeGreaterThan(series[i - 1].y);
    }
  });
});
