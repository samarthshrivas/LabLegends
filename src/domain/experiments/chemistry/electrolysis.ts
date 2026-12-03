import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Electrolysis of Aqueous Copper(II) Sulfate (CuSO₄(aq)) — Faraday's Law.
 *
 * Selected virtual electrolyte: CuSO₄(aq)
 *   Cathode (−) reduction: Cu²⁺(aq) + 2e⁻ → Cu(s)   (M = 63.546 g/mol, n = 2)
 *   Anode (+) oxidation (inert electrode): 2H₂O(l) → O₂(g) + 4H⁺(aq) + 4e⁻
 *
 * Model:
 *   Threshold decomposition potential V_th = 1.20 V.
 *   Cell current: I = max(0, V - V_th) · (0.60 · C)   [A]
 *   Charge passed: Q = I · t                          [C]
 *   Mass deposited at cathode: m = (M · I · t) / (n · F)   [g]
 *   where F = 96 485 C/mol.
 *
 * Assumptions: 100% Faradaic efficiency for Cu deposition above 1.20 V,
 * linear effective conductance proportional to concentration C, constant
 * temperature, no competing hydrogen evolution or concentration depletion.
 * Virtual educational simulation only — not a practical lab procedure.
 */

export const ELECTROLYSIS_MODEL_ID = "chemistry.electrolysis";
export const ELECTROLYSIS_VERSION = "1.0.0";

export const FARADAY_CONSTANT = 96_485; // C/mol
export const COPPER_MOLAR_MASS = 63.546; // g/mol
export const COPPER_ELECTRONS = 2;
export const THRESHOLD_VOLTAGE = 1.2; // V
export const CONDUCTANCE_PER_MOLAR = 0.6; // A / (V · mol/L)

export const CELL_VOLTAGE_RANGE = { min: 0, max: 12 } as const; // V
export const ELECTROLYTE_CONC_RANGE = { min: 0.2, max: 2.0 } as const; // mol/L
export const ELECTROLYSIS_DURATION_RANGE = { min: 30, max: 600 } as const; // s

export function calculateCellCurrent(voltage: number, concentration: number): number {
  if (!Number.isFinite(voltage) || !Number.isFinite(concentration)) {
    throw new Error("Voltage and concentration must be finite numbers.");
  }
  if (voltage < 0 || concentration <= 0) {
    throw new Error("Voltage cannot be negative and concentration must be positive.");
  }
  if (voltage <= THRESHOLD_VOLTAGE) return 0;
  return (voltage - THRESHOLD_VOLTAGE) * CONDUCTANCE_PER_MOLAR * concentration;
}

export function calculateDepositedMass(currentAmps: number, durationSec: number): number {
  if (!Number.isFinite(currentAmps) || !Number.isFinite(durationSec)) {
    throw new Error("Current and duration must be finite numbers.");
  }
  if (currentAmps < 0 || durationSec < 0) {
    throw new Error("Current and duration cannot be negative.");
  }
  return (COPPER_MOLAR_MASS * currentAmps * durationSec) / (COPPER_ELECTRONS * FARADAY_CONSTANT);
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const voltage = Number(input.parameters.voltage);
  const concentration = Number(input.parameters.concentration);
  const duration = Number(input.parameters.duration);

  if (!Number.isFinite(voltage)) {
    errors.push("Applied voltage must be a number.");
  } else if (voltage < CELL_VOLTAGE_RANGE.min || voltage > CELL_VOLTAGE_RANGE.max) {
    errors.push(
      `Applied voltage must be between ${CELL_VOLTAGE_RANGE.min} V and ${CELL_VOLTAGE_RANGE.max} V.`,
    );
  }

  if (!Number.isFinite(concentration)) {
    errors.push("Electrolyte concentration must be a number.");
  } else if (
    concentration < ELECTROLYTE_CONC_RANGE.min ||
    concentration > ELECTROLYTE_CONC_RANGE.max
  ) {
    errors.push(
      `Electrolyte concentration must be between ${ELECTROLYTE_CONC_RANGE.min} and ${ELECTROLYTE_CONC_RANGE.max} mol/L.`,
    );
  }

  if (!Number.isFinite(duration)) {
    errors.push("Simulation duration must be a number.");
  } else if (
    duration < ELECTROLYSIS_DURATION_RANGE.min ||
    duration > ELECTROLYSIS_DURATION_RANGE.max
  ) {
    errors.push(
      `Simulation duration must be between ${ELECTROLYSIS_DURATION_RANGE.min} s and ${ELECTROLYSIS_DURATION_RANGE.max} s.`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const voltage = Number(input.parameters.voltage);
  const concentration = Number(input.parameters.concentration);
  const duration = Number(input.parameters.duration);

  const current = calculateCellCurrent(voltage, concentration);
  const charge = current * duration;
  const depositedMass = calculateDepositedMass(current, duration);
  const molesDepositedMmol = (depositedMass / COPPER_MOLAR_MASS) * 1000;

  const warnings: string[] = [
    "Virtual CuSO₄(aq) cell model only — not instructions for operating real electrical or chemical apparatus.",
  ];
  if (voltage <= THRESHOLD_VOLTAGE) {
    warnings.push(
      `Applied voltage (${formatValue(voltage, 1)} V) does not exceed the ${formatValue(THRESHOLD_VOLTAGE, 2)} V decomposition threshold, so no sustained deposition occurs.`,
    );
  }

  return {
    modelVersion: ELECTROLYSIS_VERSION,
    explanation:
      `At ${formatValue(voltage, 1)} V and ${formatValue(concentration, 1)} mol/L CuSO₄, the cell draws ` +
      `${formatValue(current, 2)} A. Over ${formatValue(duration, 0)} s, Q = ${formatValue(charge, 1)} C passes, ` +
      `depositing m = MIt/(nF) = ${formatValue(depositedMass, 3)} g (${formatValue(molesDepositedMmol, 2)} mmol) of copper at the cathode.`,
    warnings,
    observations: [
      {
        id: "current",
        label: "Cell current (I)",
        value: current,
        unit: "A",
        description: "Rate of charge flow driven by voltage above 1.20 V and electrolyte concentration.",
      },
      {
        id: "charge",
        label: "Total charge (Q)",
        value: charge,
        unit: "C",
        description: "Total electric charge passed: Q = I · t.",
      },
      {
        id: "depositedMass",
        label: "Copper deposited (m)",
        value: depositedMass,
        unit: "g",
        description: "Mass of solid copper plated on the cathode via Faraday's law: m = MIt / (nF).",
      },
      {
        id: "molesDeposited",
        label: "Moles of Cu plated",
        value: molesDepositedMmol,
        unit: "mmol",
        description: "Amount of copper reduced (Cu²⁺ + 2e⁻ → Cu).",
      },
    ],
  };
}

export const electrolysisModel: ExperimentModel = {
  id: ELECTROLYSIS_MODEL_ID,
  version: ELECTROLYSIS_VERSION,
  validate,
  run,
};

/** Deposited mass vs duration at current voltage & concentration — used by charts. */
export function electrolysisMassSeries(
  voltage: number,
  concentration: number,
  samples = 24,
): { x: number; y: number }[] {
  const current = calculateCellCurrent(voltage, concentration);
  const start = ELECTROLYSIS_DURATION_RANGE.min;
  const end = ELECTROLYSIS_DURATION_RANGE.max;
  const step = (end - start) / (samples - 1);
  return Array.from({ length: samples }, (_, index) => {
    const t = start + step * index;
    return { x: t, y: calculateDepositedMass(current, t) };
  });
}
