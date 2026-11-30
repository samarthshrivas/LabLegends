import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Reaction Rate — conceptual Arrhenius-style collision & first-order conversion model.
 *
 * Model:
 *   k(T) = k_ref · exp(-(E_a / R) · (1 / (T + 273.15) - 1 / T_ref))
 *   initialRate = k(T) · [A]₀
 *   productFormed(t) = [A]₀ · (1 - exp(-k(T) · t))
 *   remainingReactant(t) = [A]₀ · exp(-k(T) · t)
 *
 * Constants:
 *   E_a = 45 000 J/mol, R = 8.314 J/(mol·K), T_ref = 298.15 K (25 °C), k_ref = 0.035 s⁻¹
 *
 * Assumptions: bounded educational kinetic model illustrating how temperature
 * (kinetic energy / effective collision fraction) and concentration (collision
 * frequency) govern reaction rate. Particle motion in the UI is a conceptual
 * visualization, not actual molecular measurement.
 */

export const REACTION_RATE_MODEL_ID = "chemistry.reaction-rate";
export const REACTION_RATE_VERSION = "1.0.0-conceptual";

export const TEMPERATURE_RANGE = { min: 10, max: 80 } as const; // °C
export const REACTANT_CONC_RANGE = { min: 0.2, max: 2.0 } as const; // mol/L
export const DURATION_RANGE = { min: 5, max: 60 } as const; // s

const ACTIVATION_ENERGY_J = 45_000;
const GAS_CONSTANT = 8.314;
const REF_TEMP_K = 298.15;
const REF_RATE_CONSTANT = 0.035; // s⁻¹ at 25 °C

export function calculateRateConstant(temperatureC: number): number {
  if (!Number.isFinite(temperatureC)) {
    throw new Error("Temperature must be a finite number.");
  }
  const tempK = temperatureC + 273.15;
  if (tempK <= 0) {
    throw new Error("Temperature must be above absolute zero.");
  }
  return REF_RATE_CONSTANT * Math.exp((-ACTIVATION_ENERGY_J / GAS_CONSTANT) * (1 / tempK - 1 / REF_TEMP_K));
}

export function calculateReactionOutcome(
  temperatureC: number,
  concentration: number,
  durationSec: number,
): {
  rateConstant: number;
  initialRate: number;
  productFormed: number;
  remainingReactant: number;
  conversionPercent: number;
} {
  if (![temperatureC, concentration, durationSec].every(Number.isFinite)) {
    throw new Error("Temperature, concentration and duration must be finite numbers.");
  }
  if (concentration <= 0) throw new Error("Reactant concentration must be positive.");
  if (durationSec < 0) throw new Error("Duration cannot be negative.");

  const rateConstant = calculateRateConstant(temperatureC);
  const initialRate = rateConstant * concentration;
  const remainingReactant = concentration * Math.exp(-rateConstant * durationSec);
  const productFormed = concentration - remainingReactant;
  const conversionPercent = (productFormed / concentration) * 100;

  return {
    rateConstant,
    initialRate,
    productFormed,
    remainingReactant,
    conversionPercent,
  };
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const temperature = Number(input.parameters.temperature);
  const concentration = Number(input.parameters.concentration);
  const duration = Number(input.parameters.duration);

  if (!Number.isFinite(temperature)) {
    errors.push("Temperature must be a number.");
  } else if (temperature < TEMPERATURE_RANGE.min || temperature > TEMPERATURE_RANGE.max) {
    errors.push(
      `Temperature must be between ${TEMPERATURE_RANGE.min} °C and ${TEMPERATURE_RANGE.max} °C.`,
    );
  }

  if (!Number.isFinite(concentration)) {
    errors.push("Reactant concentration must be a number.");
  } else if (concentration < REACTANT_CONC_RANGE.min || concentration > REACTANT_CONC_RANGE.max) {
    errors.push(
      `Reactant concentration must be between ${REACTANT_CONC_RANGE.min} and ${REACTANT_CONC_RANGE.max} mol/L.`,
    );
  }

  if (!Number.isFinite(duration)) {
    errors.push("Simulation duration must be a number.");
  } else if (duration < DURATION_RANGE.min || duration > DURATION_RANGE.max) {
    errors.push(`Simulation duration must be between ${DURATION_RANGE.min} s and ${DURATION_RANGE.max} s.`);
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const temperature = Number(input.parameters.temperature);
  const concentration = Number(input.parameters.concentration);
  const duration = Number(input.parameters.duration);
  const outcome = calculateReactionOutcome(temperature, concentration, duration);

  const warnings: string[] = [
    "Conceptual kinetic model: simulated particle collisions illustrate rate trends, not real molecular measurements.",
  ];
  if (outcome.conversionPercent > 98) {
    warnings.push(
      "Over 98% of the reactant has already converted — extending duration further barely changes final product.",
    );
  }

  return {
    modelVersion: REACTION_RATE_VERSION,
    explanation:
      `At ${formatValue(temperature, 0)} °C (k = ${formatValue(outcome.rateConstant, 4)} s⁻¹) and ` +
      `${formatValue(concentration, 1)} mol/L reactant, the initial rate is ${formatValue(outcome.initialRate, 3)} mol/(L·s). ` +
      `After ${formatValue(duration, 0)} s, ${formatValue(outcome.productFormed, 3)} mol/L of product has formed (${formatValue(outcome.conversionPercent, 1)}% converted).`,
    warnings,
    observations: [
      {
        id: "initialRate",
        label: "Initial reaction rate",
        value: outcome.initialRate,
        unit: "mol/(L·s)",
        description: "Starting rate r₀ = k(T) · [A]₀ proportional to both temperature factor and concentration.",
      },
      {
        id: "productFormed",
        label: "Product formed",
        value: outcome.productFormed,
        unit: "mol/L",
        description: "Product concentration accumulated by the end of the simulation duration.",
      },
      {
        id: "remainingReactant",
        label: "Reactant remaining",
        value: outcome.remainingReactant,
        unit: "mol/L",
        description: "Unreacted starting material left in the vessel.",
      },
      {
        id: "conversionPercent",
        label: "Conversion",
        value: outcome.conversionPercent,
        unit: "%",
        description: "Percentage of initial reactant converted into product.",
      },
      {
        id: "rateConstant",
        label: "Rate constant (k)",
        value: outcome.rateConstant,
        unit: "s⁻¹",
        description: "Temperature-sensitive kinetic constant from the Arrhenius relationship.",
      },
    ],
  };
}

export const reactionRateModel: ExperimentModel = {
  id: REACTION_RATE_MODEL_ID,
  version: REACTION_RATE_VERSION,
  validate,
  run,
};

/** Product concentration vs time curve — used by charts. */
export function reactionProgressSeries(
  temperatureC: number,
  concentration: number,
  samples = 28,
): { x: number; y: number }[] {
  const step = DURATION_RANGE.max / (samples - 1);
  return Array.from({ length: samples }, (_, index) => {
    const t = step * index;
    return {
      x: t,
      y: calculateReactionOutcome(temperatureC, concentration, t).productFormed,
    };
  });
}
