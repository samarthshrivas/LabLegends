import { describe, expect, it } from "vitest";
import {
  classifyOsmosis,
  EXTERNAL_CONC_RANGE,
  INTERNAL_CONC_RANGE,
  osmosisModel,
  osmosisVolumeSeries,
} from "@/domain/experiments/biology/osmosis";

describe("Osmosis conceptual model", () => {
  it("classifies hypotonic (turgid), isotonic (flaccid) and hypertonic (plasmolysed) states", () => {
    const hypo = classifyOsmosis(0.1, 0.4);
    expect(hypo.solutionType).toBe("hypotonic");
    expect(hypo.cellState).toBe("turgid");
    expect(hypo.relativeProtoplastVolume).toBeGreaterThan(100);

    const iso = classifyOsmosis(0.35, 0.35);
    expect(iso.solutionType).toBe("isotonic");
    expect(iso.cellState).toBe("flaccid");
    expect(iso.relativeProtoplastVolume).toBe(100);

    const hyper = classifyOsmosis(0.8, 0.35);
    expect(hyper.solutionType).toBe("hypertonic");
    expect(hyper.cellState).toBe("plasmolysed");
    expect(hyper.relativeProtoplastVolume).toBeLessThan(100);
  });

  it("validates bounds and rejects negative or out-of-range inputs", () => {
    expect(
      osmosisModel.validate({
        parameters: {
          externalConcentration: EXTERNAL_CONC_RANGE.min,
          internalConcentration: INTERNAL_CONC_RANGE.min,
        },
      }).isValid,
    ).toBe(true);
    expect(
      osmosisModel.validate({
        parameters: {
          externalConcentration: EXTERNAL_CONC_RANGE.max,
          internalConcentration: INTERNAL_CONC_RANGE.max,
        },
      }).isValid,
    ).toBe(true);

    const invalid = osmosisModel.validate({
      parameters: { externalConcentration: -0.2, internalConcentration: 1.5 },
    });
    expect(invalid.isValid).toBe(false);
    expect(invalid.errors).toHaveLength(2);
  });

  it("labels output as a conceptual model and decreases volume as external solute rises", () => {
    const result = osmosisModel.run({
      parameters: { externalConcentration: 0.7, internalConcentration: 0.35 },
    });
    expect(result.modelVersion).toContain("conceptual");
    expect(result.warnings.join(" ")).toMatch(/conceptual/i);

    const series = osmosisVolumeSeries(0.35, 11);
    for (let i = 1; i < series.length; i += 1) {
      expect(series[i].y).toBeLessThanOrEqual(series[i - 1].y);
    }
  });
});
