import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Newton's Second Law — horizontal frictionless track.
 *
 * Model: F = m · a  →  a = F / m
 * Kinematics over a 2.0 s observation window from rest:
 *   v(2 s) = a · 2,  x(2 s) = 0.5 · a · 2²
 * Assumptions: rigid trolley, constant net horizontal force, frictionless
 * track, no air resistance, uniform mass. Virtual-only teaching idealisation.
 */

export const NEWTONS_SECOND_LAW_MODEL_ID = "physics.newtons-second-law";
export const NEWTONS_SECOND_LAW_VERSION = "1.0.0";

export const FORCE_RANGE = { min: 1, max: 50 } as const; // N
export const MASS_RANGE = { min: 1, max: 25 } as const; // kg
export const SIM_SPEED_RANGE = { min: 0.5, max: 2.0 } as const; // ×

export const OBSERVATION_TIME_S = 2.0;

export function calculateAcceleration(force: number, mass: number): number {
  if (!Number.isFinite(force) || !Number.isFinite(mass)) {
    throw new Error("Force and mass must be finite numbers.");
  }
  if (mass <= 0) {
    throw new Error("Mass must be greater than zero.");
  }
  return force / mass;
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const force = Number(input.parameters.appliedForce);
  const mass = Number(input.parameters.mass);
  const simSpeed = Number(input.parameters.simSpeed ?? 1);

  if (!Number.isFinite(force)) {
    errors.push("Applied force must be a number.");
  } else if (force < FORCE_RANGE.min || force > FORCE_RANGE.max) {
    errors.push(`Applied force must be between ${FORCE_RANGE.min} N and ${FORCE_RANGE.max} N.`);
  }

  if (!Number.isFinite(mass)) {
    errors.push("Mass must be a number.");
  } else if (mass <= 0) {
    errors.push("Mass must be greater than 0 kg.");
  } else if (mass < MASS_RANGE.min || mass > MASS_RANGE.max) {
    errors.push(`Mass must be between ${MASS_RANGE.min} kg and ${MASS_RANGE.max} kg.`);
  }

  if (!Number.isFinite(simSpeed)) {
    errors.push("Simulation speed must be a number.");
  } else if (simSpeed < SIM_SPEED_RANGE.min || simSpeed > SIM_SPEED_RANGE.max) {
    errors.push(
      `Simulation speed must be between ${SIM_SPEED_RANGE.min}× and ${SIM_SPEED_RANGE.max}×.`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const force = Number(input.parameters.appliedForce);
  const mass = Number(input.parameters.mass);
  const simSpeed = Number(input.parameters.simSpeed ?? 1);

  const acceleration = calculateAcceleration(force, mass);
  const velocityAt2s = acceleration * OBSERVATION_TIME_S;
  const distanceAt2s = 0.5 * acceleration * OBSERVATION_TIME_S ** 2;

  const warnings: string[] = [];
  if (acceleration > 20) {
    warnings.push(
      "Acceleration exceeds 20 m/s² (over 2g) in this frictionless model — real laboratory tracks would require much longer braking zones.",
    );
  }
  if (simSpeed !== 1) {
    warnings.push(
      `Playback speed is ${formatValue(simSpeed, 2)}× for visual inspection; physical acceleration (a = F/m) is unaffected.`,
    );
  }

  return {
    modelVersion: NEWTONS_SECOND_LAW_VERSION,
    explanation:
      `Acceleration equals net force divided by mass: ${formatValue(force, 1)} N ÷ ` +
      `${formatValue(mass, 1)} kg = ${formatValue(acceleration, 2)} m/s². ` +
      `From rest, the trolley reaches ${formatValue(velocityAt2s, 2)} m/s after 2.0 s.`,
    warnings,
    observations: [
      {
        id: "appliedForce",
        label: "Applied force",
        value: force,
        unit: "N",
        description: "Constant horizontal force pushing the trolley along the track.",
      },
      {
        id: "mass",
        label: "Trolley mass",
        value: mass,
        unit: "kg",
        description: "Total mass of the trolley and its stacked blocks.",
      },
      {
        id: "acceleration",
        label: "Acceleration",
        value: acceleration,
        unit: "m/s²",
        description: "Rate of change of velocity: a = F / m.",
      },
      {
        id: "velocityAt2s",
        label: "Speed at 2.0 s",
        value: velocityAt2s,
        unit: "m/s",
        description: "Velocity reached after 2.0 seconds of constant acceleration from rest.",
      },
      {
        id: "distanceAt2s",
        label: "Distance at 2.0 s",
        value: distanceAt2s,
        unit: "m",
        description: "Displacement along the frictionless track after 2.0 seconds.",
      },
    ],
  };
}

export const newtonsSecondLawModel: ExperimentModel = {
  id: NEWTONS_SECOND_LAW_MODEL_ID,
  version: NEWTONS_SECOND_LAW_VERSION,
  validate,
  run,
};

/** Force vs acceleration curve at a fixed mass — used by charts. */
export function forceAccelerationSeries(mass: number, samples = 25): { x: number; y: number }[] {
  const safeMass = Math.max(MASS_RANGE.min, mass);
  const step = (FORCE_RANGE.max - FORCE_RANGE.min) / (samples - 1);
  return Array.from({ length: samples }, (_, index) => {
    const force = FORCE_RANGE.min + step * index;
    return { x: force, y: force / safeMass };
  });
}
