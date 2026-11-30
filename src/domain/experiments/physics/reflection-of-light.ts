import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Specular Reflection of Light — ideal plane mirror.
 *
 * Model: θᵣ = θᵢ (angle of reflection equals angle of incidence, measured from
 * the normal line perpendicular to the mirror surface).
 * Total ray deflection angle = 180° - 2·θᵢ.
 *
 * Assumptions: optically flat specular plane mirror, uniform isotropic medium,
 * geometric ray optics (diffraction, partial absorption and dispersion excluded).
 */

export const REFLECTION_MODEL_ID = "physics.reflection-of-light";
export const REFLECTION_VERSION = "1.0.0";

export const INCIDENCE_RANGE = { min: 0, max: 85 } as const; // degrees
export const WAVELENGTH_RANGE = { min: 400, max: 700 } as const; // nm

export function calculateReflectionAngle(incidenceAngle: number): number {
  if (!Number.isFinite(incidenceAngle)) {
    throw new Error("Angle of incidence must be a finite number.");
  }
  if (incidenceAngle < 0 || incidenceAngle >= 90) {
    throw new Error("Angle of incidence must be at least 0° and less than 90°.");
  }
  return incidenceAngle;
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const incidenceAngle = Number(input.parameters.incidenceAngle);
  const wavelength = Number(input.parameters.wavelength ?? 550);

  if (!Number.isFinite(incidenceAngle)) {
    errors.push("Angle of incidence must be a number.");
  } else if (incidenceAngle < INCIDENCE_RANGE.min || incidenceAngle > INCIDENCE_RANGE.max) {
    errors.push(
      `Angle of incidence must be between ${INCIDENCE_RANGE.min}° and ${INCIDENCE_RANGE.max}°.`,
    );
  }

  if (!Number.isFinite(wavelength)) {
    errors.push("Wavelength must be a number.");
  } else if (wavelength < WAVELENGTH_RANGE.min || wavelength > WAVELENGTH_RANGE.max) {
    errors.push(
      `Wavelength must be between ${WAVELENGTH_RANGE.min} nm and ${WAVELENGTH_RANGE.max} nm.`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const incidenceAngle = Number(input.parameters.incidenceAngle);
  const wavelength = Number(input.parameters.wavelength ?? 550);
  const reflectionAngle = calculateReflectionAngle(incidenceAngle);
  const grazingAngle = 90 - incidenceAngle;
  const deviationAngle = 180 - 2 * incidenceAngle;

  const warnings: string[] = [];
  if (incidenceAngle === 0) {
    warnings.push(
      "At normal incidence (0°), the ray strikes perpendicular to the mirror and reflects straight back along the normal.",
    );
  }
  if (incidenceAngle >= 80) {
    warnings.push(
      "At steep grazing angles (≥ 80°), small mirror surface imperfections in real optics cause noticeable beam spread.",
    );
  }

  return {
    modelVersion: REFLECTION_VERSION,
    explanation:
      `Measured from the normal line, an angle of incidence of ${formatValue(incidenceAngle, 0)}° produces ` +
      `an equal angle of reflection of ${formatValue(reflectionAngle, 0)}° (θᵢ = θᵣ). ` +
      `The ray is deflected by ${formatValue(deviationAngle, 0)}° regardless of visible wavelength (${formatValue(wavelength, 0)} nm).`,
    warnings,
    observations: [
      {
        id: "incidenceAngle",
        label: "Angle of incidence (θᵢ)",
        value: incidenceAngle,
        unit: "°",
        description: "Angle between the incoming ray and the normal perpendicular to the mirror.",
      },
      {
        id: "reflectionAngle",
        label: "Angle of reflection (θᵣ)",
        value: reflectionAngle,
        unit: "°",
        description: "Angle between the reflected ray and the normal: θᵣ = θᵢ.",
      },
      {
        id: "grazingAngle",
        label: "Angle to mirror surface",
        value: grazingAngle,
        unit: "°",
        description: "Complementary angle (90° − θᵢ) between the ray and the mirror plane.",
      },
      {
        id: "deviationAngle",
        label: "Total deflection",
        value: deviationAngle,
        unit: "°",
        description: "Total turn angle (180° − 2θᵢ) between incoming and outgoing directions.",
      },
      {
        id: "wavelength",
        label: "Light wavelength",
        value: wavelength,
        unit: "nm",
        description: "Visible beam wavelength; specular reflection angle is independent of wavelength.",
      },
    ],
  };
}

export const reflectionModel: ExperimentModel = {
  id: REFLECTION_MODEL_ID,
  version: REFLECTION_VERSION,
  validate,
  run,
};

/** Angle of reflection vs angle of incidence (θᵣ = θᵢ) — used by charts. */
export function reflectionSeries(samples = 18): { x: number; y: number }[] {
  const step = (INCIDENCE_RANGE.max - INCIDENCE_RANGE.min) / (samples - 1);
  return Array.from({ length: samples }, (_, index) => {
    const theta = INCIDENCE_RANGE.min + step * index;
    return { x: theta, y: calculateReflectionAngle(theta) };
  });
}
