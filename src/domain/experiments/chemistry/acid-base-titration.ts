import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Ideal Strong Acid / Strong Base Titration (monoprotic HCl analyte + NaOH titrant at 25 °C).
 *
 * Fixed analyte volume: Vₐ = 25.0 mL.
 * Charge-balance model including water auto-ionization (Kw = 1.0 × 10⁻¹⁴):
 *   Δ = (Cₐ·Vₐ - C_b·V_b) / (Vₐ + V_b)
 *   If Δ ≥ 0: [H⁺] = 0.5 · (Δ + √(Δ² + 4·Kw)),  pH = -log₁₀([H⁺])
 *   If Δ < 0: [OH⁻] = 0.5 · (|Δ| + √(Δ² + 4·Kw)), pH = 14 + log₁₀([OH⁻])
 * Equivalence volume: V_eq = (Cₐ · Vₐ) / C_b
 *
 * Assumptions: complete dissociation of strong acid/base, unit activity
 * coefficients, 25 °C (Kw = 10⁻¹⁴), additive volumes, no atmospheric CO₂.
 * Virtual simulation only — not a practical chemical-handling procedure.
 */

export const TITRATION_MODEL_ID = "chemistry.acid-base-titration";
export const TITRATION_VERSION = "1.0.0";

export const ANALYTE_VOLUME_ML = 25;
export const KW_25C = 1e-14;

export const ACID_CONCENTRATION_RANGE = { min: 0.05, max: 0.5 } as const; // mol/L
export const BASE_CONCENTRATION_RANGE = { min: 0.05, max: 0.5 } as const; // mol/L
export const TITRANT_VOLUME_RANGE = { min: 0, max: 60 } as const; // mL

export function calculateEquivalenceVolume(
  acidConcentration: number,
  baseConcentration: number,
  analyteVolumeMl = ANALYTE_VOLUME_ML,
): number {
  if (![acidConcentration, baseConcentration, analyteVolumeMl].every(Number.isFinite)) {
    throw new Error("Concentrations and analyte volume must be finite numbers.");
  }
  if (acidConcentration <= 0 || baseConcentration <= 0 || analyteVolumeMl <= 0) {
    throw new Error("Concentrations and analyte volume must be positive.");
  }
  return (acidConcentration * analyteVolumeMl) / baseConcentration;
}

export function calculateTitrationPh(
  acidConcentration: number,
  baseConcentration: number,
  titrantVolumeMl: number,
  analyteVolumeMl = ANALYTE_VOLUME_ML,
): number {
  if (![acidConcentration, baseConcentration, titrantVolumeMl, analyteVolumeMl].every(Number.isFinite)) {
    throw new Error("Titration inputs must be finite numbers.");
  }
  if (acidConcentration <= 0 || baseConcentration <= 0 || analyteVolumeMl <= 0) {
    throw new Error("Acid concentration, base concentration and analyte volume must be positive.");
  }
  if (titrantVolumeMl < 0) {
    throw new Error("Titrant volume cannot be negative.");
  }

  const totalVolumeMl = analyteVolumeMl + titrantVolumeMl;
  const delta = (acidConcentration * analyteVolumeMl - baseConcentration * titrantVolumeMl) / totalVolumeMl;

  if (delta >= 0) {
    const hPlus = 0.5 * (delta + Math.sqrt(delta * delta + 4 * KW_25C));
    return -Math.log10(hPlus);
  }
  const absDelta = Math.abs(delta);
  const ohMinus = 0.5 * (absDelta + Math.sqrt(absDelta * absDelta + 4 * KW_25C));
  const pOh = -Math.log10(ohMinus);
  return 14 - pOh;
}

export function indicatorDescription(ph: number): string {
  if (ph < 8.2) return "Colourless (acidic / pre-endpoint)";
  if (ph < 10.0) return "Pale pink transition (endpoint zone)";
  return "Deep magenta (basic excess)";
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const acidConc = Number(input.parameters.acidConcentration);
  const baseConc = Number(input.parameters.baseConcentration);
  const titrantVol = Number(input.parameters.titrantVolume);

  if (!Number.isFinite(acidConc)) {
    errors.push("Acid concentration must be a number.");
  } else if (acidConc < ACID_CONCENTRATION_RANGE.min || acidConc > ACID_CONCENTRATION_RANGE.max) {
    errors.push(
      `Acid concentration must be between ${ACID_CONCENTRATION_RANGE.min} and ${ACID_CONCENTRATION_RANGE.max} mol/L.`,
    );
  }

  if (!Number.isFinite(baseConc)) {
    errors.push("Base concentration must be a number.");
  } else if (baseConc < BASE_CONCENTRATION_RANGE.min || baseConc > BASE_CONCENTRATION_RANGE.max) {
    errors.push(
      `Base concentration must be between ${BASE_CONCENTRATION_RANGE.min} and ${BASE_CONCENTRATION_RANGE.max} mol/L.`,
    );
  }

  if (!Number.isFinite(titrantVol)) {
    errors.push("Volume of titrant added must be a number.");
  } else if (titrantVol < TITRANT_VOLUME_RANGE.min || titrantVol > TITRANT_VOLUME_RANGE.max) {
    errors.push(
      `Volume of titrant added must be between ${TITRANT_VOLUME_RANGE.min} mL and ${TITRANT_VOLUME_RANGE.max} mL.`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const acidConc = Number(input.parameters.acidConcentration);
  const baseConc = Number(input.parameters.baseConcentration);
  const titrantVol = Number(input.parameters.titrantVolume);

  const ph = calculateTitrationPh(acidConc, baseConc, titrantVol);
  const eqVol = calculateEquivalenceVolume(acidConc, baseConc);
  const indicator = indicatorDescription(ph);

  const warnings: string[] = [
    "Ideal strong acid / strong base model at 25 °C (25.0 mL analyte). Virtual simulation only — not a laboratory handling procedure.",
  ];
  if (Math.abs(titrantVol - eqVol) <= 0.5) {
    warnings.push(
      `You are right at the equivalence point (${formatValue(eqVol, 1)} mL), where moles of added base equal initial moles of acid.`,
    );
  }
  if (eqVol > TITRANT_VOLUME_RANGE.max) {
    warnings.push(
      `With these concentrations, equivalence (${formatValue(eqVol, 1)} mL) lies beyond the 60 mL burette range.`,
    );
  }

  return {
    modelVersion: TITRATION_VERSION,
    explanation:
      `With ${formatValue(acidConc, 2)} mol/L acid in 25.0 mL and ${formatValue(baseConc, 2)} mol/L base, ` +
      `equivalence occurs at ${formatValue(eqVol, 1)} mL. After adding ${formatValue(titrantVol, 1)} mL of base, ` +
      `the solution pH is ${formatValue(ph, 2)} (${indicator.toLowerCase()}).`,
    warnings,
    observations: [
      {
        id: "ph",
        label: "Solution pH",
        value: ph,
        unit: "pH",
        description: "Acidity or basicity of the 25.0 mL analyte plus added base.",
      },
      {
        id: "equivalenceVolume",
        label: "Equivalence volume",
        value: eqVol,
        unit: "mL",
        description: "Base volume where moles of OH⁻ equal initial moles of H⁺: V_eq = (Cₐ·Vₐ)/C_b.",
      },
      {
        id: "titrantVolume",
        label: "Titrant added",
        value: titrantVol,
        unit: "mL",
        description: "Volume of strong base dispensed from the burette.",
      },
      {
        id: "indicatorState",
        label: "Indicator colour",
        value: indicator,
        description: "Phenolphthalein visual state (colourless below pH 8.2, pink/magenta above).",
      },
    ],
  };
}

export const titrationModel: ExperimentModel = {
  id: TITRATION_MODEL_ID,
  version: TITRATION_VERSION,
  validate,
  run,
};

/** Titration curve pH vs titrant volume — densely sampled near equivalence for a clean S-curve. */
export function titrationSeries(
  acidConcentration: number,
  baseConcentration: number,
  samples = 45,
): { x: number; y: number }[] {
  const eq = calculateEquivalenceVolume(acidConcentration, baseConcentration);
  const xs = new Set<number>();
  for (let i = 0; i < samples; i += 1) {
    xs.add((TITRANT_VOLUME_RANGE.max * i) / (samples - 1));
  }
  for (const offset of [-1.5, -0.5, -0.1, 0, 0.1, 0.5, 1.5]) {
    const v = eq + offset;
    if (v >= TITRANT_VOLUME_RANGE.min && v <= TITRANT_VOLUME_RANGE.max) {
      xs.add(v);
    }
  }
  return Array.from(xs)
    .sort((a, b) => a - b)
    .map((volume) => ({
      x: volume,
      y: calculateTitrationPh(acidConcentration, baseConcentration, volume),
    }));
}
