import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { clamp, formatValue } from "@/lib/utils";

/**
 * Plant Cell Osmosis — EDUCATIONAL CONCEPTUAL MODEL, not empirical measurement.
 *
 * Model:
 *   ΔC = C_internal - C_external
 *   Isotonic band: |ΔC| ≤ 0.02 mol/L → Flaccid, relative protoplast volume = 100%
 *   Hypotonic (C_ext < C_int): water enters cell → Turgid, volume bounded 100%..120% by rigid cell wall
 *   Hypertonic (C_ext > C_int): water leaves cell → Plasmolysed, protoplast shrinks 100%..60%
 *
 * Assumptions: selectively permeable plasma membrane impermeable to solute,
 * uniform temperature, rigid outer cell wall preventing lysis, simplified linear
 * response for classroom conceptual reasoning. Pending subject-expert review.
 */

export const OSMOSIS_MODEL_ID = "biology.osmosis";
export const OSMOSIS_VERSION = "0.1.0-conceptual";

export const EXTERNAL_CONC_RANGE = { min: 0, max: 1.0 } as const; // mol/L
export const INTERNAL_CONC_RANGE = { min: 0.1, max: 0.8 } as const; // mol/L
export const ISOTONIC_TOLERANCE = 0.02;

export type SolutionType = "hypotonic" | "isotonic" | "hypertonic";
export type CellState = "turgid" | "flaccid" | "plasmolysed";

export const SOLUTION_TYPE_LABEL: Record<SolutionType, string> = {
  hypotonic: "Hypotonic (lower external solute)",
  isotonic: "Isotonic (balanced solute)",
  hypertonic: "Hypertonic (higher external solute)",
};

export const CELL_STATE_LABEL: Record<CellState, string> = {
  turgid: "Turgid (swollen against cell wall)",
  flaccid: "Flaccid (balanced, no turgor gain)",
  plasmolysed: "Plasmolysed (membrane pulled from wall)",
};

export interface OsmosisOutcome {
  solutionType: SolutionType;
  cellState: CellState;
  gradient: number;
  relativeProtoplastVolume: number;
  netWaterFlowIndex: number;
  netWaterDirection: string;
}

export function classifyOsmosis(
  externalConcentration: number,
  internalConcentration: number,
): OsmosisOutcome {
  if (!Number.isFinite(externalConcentration) || !Number.isFinite(internalConcentration)) {
    throw new Error("External and internal concentrations must be finite numbers.");
  }
  if (externalConcentration < 0 || internalConcentration < 0) {
    throw new Error("Concentrations cannot be negative.");
  }

  const gradient = internalConcentration - externalConcentration;
  const netWaterFlowIndex = clamp(gradient * 100, -100, 100);

  if (Math.abs(gradient) <= ISOTONIC_TOLERANCE) {
    return {
      solutionType: "isotonic",
      cellState: "flaccid",
      gradient,
      relativeProtoplastVolume: 100,
      netWaterFlowIndex: 0,
      netWaterDirection: "Dynamic equilibrium (equal flow in and out)",
    };
  }

  if (gradient > ISOTONIC_TOLERANCE) {
    return {
      solutionType: "hypotonic",
      cellState: "turgid",
      gradient,
      relativeProtoplastVolume: clamp(100 + gradient * 25, 100, 120),
      netWaterFlowIndex,
      netWaterDirection: "Net water movement into the cell",
    };
  }

  return {
    solutionType: "hypertonic",
    cellState: "plasmolysed",
    gradient,
    relativeProtoplastVolume: clamp(100 + gradient * 50, 60, 100),
    netWaterFlowIndex,
    netWaterDirection: "Net water movement out of the cell",
  };
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const external = Number(input.parameters.externalConcentration);
  const internal = Number(input.parameters.internalConcentration);

  if (!Number.isFinite(external)) {
    errors.push("External solution concentration must be a number.");
  } else if (external < EXTERNAL_CONC_RANGE.min || external > EXTERNAL_CONC_RANGE.max) {
    errors.push(
      `External concentration must be between ${EXTERNAL_CONC_RANGE.min} and ${EXTERNAL_CONC_RANGE.max} mol/L.`,
    );
  }

  if (!Number.isFinite(internal)) {
    errors.push("Internal solution concentration must be a number.");
  } else if (internal < INTERNAL_CONC_RANGE.min || internal > INTERNAL_CONC_RANGE.max) {
    errors.push(
      `Internal concentration must be between ${INTERNAL_CONC_RANGE.min} and ${INTERNAL_CONC_RANGE.max} mol/L.`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const external = Number(input.parameters.externalConcentration);
  const internal = Number(input.parameters.internalConcentration);
  const outcome = classifyOsmosis(external, internal);

  const warnings: string[] = [
    "Conceptual educational model only: protoplast volume uses relative units, not measured plant tissue data.",
  ];
  if (outcome.cellState === "plasmolysed") {
    warnings.push(
      "In a hypertonic bath, water leaves the vacuole and the cell membrane pulls away from the rigid cell wall (plasmolysis).",
    );
  }

  const directionSummary =
    outcome.solutionType === "hypotonic"
      ? `External concentration (${formatValue(external, 2)} mol/L) is lower than internal (${formatValue(internal, 2)} mol/L), so water moves by osmosis into the cell and builds turgor pressure.`
      : outcome.solutionType === "hypertonic"
        ? `External concentration (${formatValue(external, 2)} mol/L) is higher than internal (${formatValue(internal, 2)} mol/L), so water moves out of the cell and the protoplast shrinks.`
        : `External and internal concentrations are balanced (${formatValue(external, 2)} vs ${formatValue(internal, 2)} mol/L), so water crosses equally in both directions and the cell stays flaccid.`;

  return {
    modelVersion: OSMOSIS_VERSION,
    explanation: `${directionSummary} Relative protoplast volume: ${formatValue(outcome.relativeProtoplastVolume, 1)}%.`,
    warnings,
    observations: [
      {
        id: "solutionType",
        label: "Solution type",
        value: SOLUTION_TYPE_LABEL[outcome.solutionType],
        description: "External bath tonicity relative to the plant cell interior.",
      },
      {
        id: "cellState",
        label: "Plant cell state",
        value: CELL_STATE_LABEL[outcome.cellState],
        description: "Qualitative turgor state of the cell membrane inside the cell wall.",
      },
      {
        id: "relativeProtoplastVolume",
        label: "Relative protoplast volume",
        value: outcome.relativeProtoplastVolume,
        unit: "% of isotonic",
        description: "Conceptual protoplast size capped at 120% by the rigid cell wall.",
      },
      {
        id: "concentrationGradient",
        label: "Solute gradient (C_int − C_ext)",
        value: outcome.gradient,
        unit: "mol/L",
        description: "Positive values pull water inward; negative values draw water outward.",
      },
      {
        id: "netWaterDirection",
        label: "Water movement",
        value: outcome.netWaterDirection,
        description: "Net osmotic direction across the selectively permeable membrane.",
      },
    ],
  };
}

export const osmosisModel: ExperimentModel = {
  id: OSMOSIS_MODEL_ID,
  version: OSMOSIS_VERSION,
  validate,
  run,
};

/** Relative protoplast volume across external concentrations — used by charts. */
export function osmosisVolumeSeries(
  internalConcentration: number,
  samples = 26,
): { x: number; y: number }[] {
  const step = EXTERNAL_CONC_RANGE.max / (samples - 1);
  return Array.from({ length: samples }, (_, index) => {
    const ext = step * index;
    return {
      x: ext,
      y: classifyOsmosis(ext, internalConcentration).relativeProtoplastVolume,
    };
  });
}
