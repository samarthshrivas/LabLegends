import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Ideal Projectile Motion — level launch (y₀ = 0), air resistance excluded.
 *
 * Model:
 *   vₓ = u · cos(θ)
 *   vᵧ(t) = u · sin(θ) - g · t
 *   x(t) = u · cos(θ) · t
 *   y(t) = u · sin(θ) · t - 0.5 · g · t²
 *
 * Derived quantities for level ground:
 *   flightTime = 2 · u · sin(θ) / g
 *   maxHeight  = (u · sin(θ))² / (2 · g)
 *   range      = u² · sin(2θ) / g
 *
 * Assumptions: point-mass projectile, uniform downward gravity, flat ground,
 * air resistance, wind and spin are explicitly excluded.
 */

export const PROJECTILE_MOTION_MODEL_ID = "physics.projectile-motion";
export const PROJECTILE_MOTION_VERSION = "1.0.0";

export const VELOCITY_RANGE = { min: 5, max: 50 } as const; // m/s
export const ANGLE_RANGE = { min: 5, max: 85 } as const; // degrees
export const GRAVITY_RANGE = { min: 1.6, max: 25 } as const; // m/s²

export interface ProjectileMetrics {
  vx: number;
  vy0: number;
  maxHeight: number;
  range: number;
  flightTime: number;
}

export function calculateProjectileMetrics(
  initialVelocity: number,
  launchAngleDeg: number,
  gravity: number,
): ProjectileMetrics {
  if (![initialVelocity, launchAngleDeg, gravity].every(Number.isFinite)) {
    throw new Error("Velocity, launch angle and gravity must be finite numbers.");
  }
  if (initialVelocity <= 0) {
    throw new Error("Initial velocity must be greater than zero.");
  }
  if (launchAngleDeg <= 0 || launchAngleDeg >= 90) {
    throw new Error("Launch angle must be between 0° and 90°.");
  }
  if (gravity <= 0) {
    throw new Error("Gravitational acceleration must be greater than zero.");
  }

  const radians = (launchAngleDeg * Math.PI) / 180;
  const vx = initialVelocity * Math.cos(radians);
  const vy0 = initialVelocity * Math.sin(radians);
  const flightTime = (2 * vy0) / gravity;
  const maxHeight = (vy0 * vy0) / (2 * gravity);
  const range = vx * flightTime;

  return { vx, vy0, maxHeight, range, flightTime };
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const velocity = Number(input.parameters.initialVelocity);
  const angle = Number(input.parameters.launchAngle);
  const gravity = Number(input.parameters.gravity);

  if (!Number.isFinite(velocity)) {
    errors.push("Initial velocity must be a number.");
  } else if (velocity < VELOCITY_RANGE.min || velocity > VELOCITY_RANGE.max) {
    errors.push(
      `Initial velocity must be between ${VELOCITY_RANGE.min} m/s and ${VELOCITY_RANGE.max} m/s.`,
    );
  }

  if (!Number.isFinite(angle)) {
    errors.push("Launch angle must be a number.");
  } else if (angle < ANGLE_RANGE.min || angle > ANGLE_RANGE.max) {
    errors.push(`Launch angle must be between ${ANGLE_RANGE.min}° and ${ANGLE_RANGE.max}°.`);
  }

  if (!Number.isFinite(gravity)) {
    errors.push("Gravitational acceleration must be a number.");
  } else if (gravity < GRAVITY_RANGE.min || gravity > GRAVITY_RANGE.max) {
    errors.push(
      `Gravitational acceleration must be between ${GRAVITY_RANGE.min} m/s² and ${GRAVITY_RANGE.max} m/s².`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const velocity = Number(input.parameters.initialVelocity);
  const angle = Number(input.parameters.launchAngle);
  const gravity = Number(input.parameters.gravity);
  const metrics = calculateProjectileMetrics(velocity, angle, gravity);

  const warnings: string[] = [
    "Ideal projectile motion: air resistance, wind and spin are excluded.",
  ];
  if (angle === 45) {
    warnings.push("At 45° on level ground without air drag, horizontal range is maximised for a given launch speed.");
  }
  if (gravity < 5) {
    warnings.push("Low gravity produces a much longer flight time and range than on Earth (9.8 m/s²).");
  }

  return {
    modelVersion: PROJECTILE_MOTION_VERSION,
    explanation:
      `Initial components are vₓ = ${formatValue(metrics.vx, 2)} m/s and vᵧ₀ = ${formatValue(metrics.vy0, 2)} m/s. ` +
      `Under g = ${formatValue(gravity, 1)} m/s², the projectile reaches ${formatValue(metrics.maxHeight, 2)} m high, ` +
      `stays aloft for ${formatValue(metrics.flightTime, 2)} s, and lands ${formatValue(metrics.range, 2)} m away.`,
    warnings,
    observations: [
      {
        id: "initialVelocity",
        label: "Initial velocity",
        value: velocity,
        unit: "m/s",
        description: "Launch speed leaving the barrel.",
      },
      {
        id: "launchAngle",
        label: "Launch angle",
        value: angle,
        unit: "°",
        description: "Angle above horizontal at launch.",
      },
      {
        id: "maxHeight",
        label: "Maximum height",
        value: metrics.maxHeight,
        unit: "m",
        description: "Peak vertical altitude where vertical velocity vᵧ reaches zero.",
      },
      {
        id: "range",
        label: "Horizontal range",
        value: metrics.range,
        unit: "m",
        description: "Horizontal distance travelled before returning to launch height.",
      },
      {
        id: "flightTime",
        label: "Total flight time",
        value: metrics.flightTime,
        unit: "s",
        description: "Time spent in the air from launch to landing.",
      },
    ],
  };
}

export const projectileMotionModel: ExperimentModel = {
  id: PROJECTILE_MOTION_MODEL_ID,
  version: PROJECTILE_MOTION_VERSION,
  validate,
  run,
};

/** Parabolic trajectory y(x) from launch to landing — used by charts and 2D arcs. */
export function trajectorySeries(
  initialVelocity: number,
  launchAngleDeg: number,
  gravity: number,
  samples = 32,
): { x: number; y: number }[] {
  const { vx, vy0, flightTime } = calculateProjectileMetrics(
    initialVelocity,
    launchAngleDeg,
    gravity,
  );
  return Array.from({ length: samples }, (_, index) => {
    const t = (flightTime * index) / (samples - 1);
    const x = vx * t;
    const y = Math.max(0, vy0 * t - 0.5 * gravity * t * t);
    return { x, y };
  });
}
