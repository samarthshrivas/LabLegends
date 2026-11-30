import type {
  ExperimentInput,
  ExperimentModel,
  ExperimentResult,
  ValidationResult,
} from "@/types/domain";
import { formatValue } from "@/lib/utils";

/**
 * Human Double Circulation — SIMPLIFIED EDUCATIONAL MODEL, not a clinical simulator.
 *
 * Model (fixed conceptual resting stroke volume SV = 0.070 L/beat, 60 s observation window):
 *   cycleDuration = 60 / heartRate   [s per beat]
 *   beatsIn60s    = heartRate        [beats]
 *   cardiacOutput = heartRate · 0.070 [L/min]
 *
 * Pathway:
 *   Pulmonary loop (deoxygenated → oxygenated):
 *     Right Atrium → Right Ventricle → Pulmonary Artery → Lungs → Pulmonary Vein → Left Atrium
 *   Systemic loop (oxygenated → deoxygenated):
 *     Left Atrium → Left Ventricle → Aorta → Body Tissues → Vena Cava → Right Atrium
 *
 * Assumptions: constant stroke volume regardless of preload/afterload, continuous
 * loop flow, no autonomic compensation, valve pathology or ECG waveform.
 * Pending subject-expert review.
 */

export const HEART_CIRCULATION_MODEL_ID = "biology.heart-circulation";
export const HEART_CIRCULATION_VERSION = "0.1.0-conceptual";

export const HEART_RATE_RANGE = { min: 40, max: 180 } as const; // BPM
export const CIRCULATION_SPEED_RANGE = { min: 0.5, max: 2.0 } as const; // ×
export const CONCEPTUAL_STROKE_VOLUME_L = 0.07; // 70 mL/beat

export interface CirculationMetrics {
  heartRate: number;
  cycleDuration: number;
  beatsPerSecond: number;
  beatsIn60s: number;
  cardiacOutput: number;
}

export function calculateCirculationMetrics(heartRate: number): CirculationMetrics {
  if (!Number.isFinite(heartRate)) {
    throw new Error("Heart rate must be a finite number.");
  }
  if (heartRate <= 0) {
    throw new Error("Heart rate must be greater than zero.");
  }
  return {
    heartRate,
    cycleDuration: 60 / heartRate,
    beatsPerSecond: heartRate / 60,
    beatsIn60s: Math.round(heartRate),
    cardiacOutput: heartRate * CONCEPTUAL_STROKE_VOLUME_L,
  };
}

function validate(input: ExperimentInput): ValidationResult {
  const errors: string[] = [];
  const heartRate = Number(input.parameters.heartRate);
  const simSpeed = Number(input.parameters.simSpeed ?? 1);

  if (!Number.isFinite(heartRate)) {
    errors.push("Heart rate must be a number.");
  } else if (heartRate < HEART_RATE_RANGE.min || heartRate > HEART_RATE_RANGE.max) {
    errors.push(
      `Heart rate must be between ${HEART_RATE_RANGE.min} BPM and ${HEART_RATE_RANGE.max} BPM.`,
    );
  }

  if (!Number.isFinite(simSpeed)) {
    errors.push("Simulation speed must be a number.");
  } else if (simSpeed < CIRCULATION_SPEED_RANGE.min || simSpeed > CIRCULATION_SPEED_RANGE.max) {
    errors.push(
      `Simulation speed must be between ${CIRCULATION_SPEED_RANGE.min}× and ${CIRCULATION_SPEED_RANGE.max}×.`,
    );
  }

  return { isValid: errors.length === 0, errors };
}

function run(input: ExperimentInput): ExperimentResult {
  const heartRate = Number(input.parameters.heartRate);
  const simSpeed = Number(input.parameters.simSpeed ?? 1);
  const metrics = calculateCirculationMetrics(heartRate);

  const warnings: string[] = [
    "Simplified educational circulatory model (assumes fixed 70 mL/beat stroke volume); not a clinical simulator.",
  ];
  if (heartRate > 150) {
    warnings.push(
      "At very high heart rates (>150 BPM), real ventricles have less time to fill, so stroke volume drops — this simplified model holds stroke volume fixed.",
    );
  }
  if (simSpeed !== 1) {
    warnings.push(
      `Animation playback is set to ${formatValue(simSpeed, 2)}×; biological BPM and conceptual output values reflect the chosen heart rate.`,
    );
  }

  return {
    modelVersion: HEART_CIRCULATION_VERSION,
    explanation:
      `At ${formatValue(heartRate, 0)} BPM, each cardiac cycle takes ${formatValue(metrics.cycleDuration, 2)} s ` +
      `(${formatValue(metrics.beatsIn60s, 0)} beats/min). With a simplified 70 mL stroke volume, conceptual cardiac output is ` +
      `${formatValue(metrics.cardiacOutput, 2)} L/min cycling through both the pulmonary (right heart → lungs → left heart) and systemic (left heart → body → right heart) loops.`,
    warnings,
    observations: [
      {
        id: "heartRate",
        label: "Heart rate",
        value: heartRate,
        unit: "BPM",
        description: "Contractions per minute driving blood through both loops.",
      },
      {
        id: "cycleDuration",
        label: "Beat period",
        value: metrics.cycleDuration,
        unit: "s",
        description: "Time for one full heartbeat cycle (60 ÷ BPM).",
      },
      {
        id: "beatsIn60s",
        label: "Heartbeats per minute",
        value: metrics.beatsIn60s,
        unit: "beats",
        description: "Total contractions counted over a 60-second window.",
      },
      {
        id: "cardiacOutput",
        label: "Conceptual cardiac output",
        value: metrics.cardiacOutput,
        unit: "L/min",
        description: "Model flow (BPM × 0.070 L/beat) assuming constant stroke volume.",
      },
      {
        id: "circulationLoop",
        label: "Double circulation",
        value: "Right heart → Lungs (O₂ uptake) → Left heart → Body (O₂ delivery)",
        description: "Pulmonary and systemic circuits stay separated across the four chambers.",
      },
    ],
  };
}

export const heartCirculationModel: ExperimentModel = {
  id: HEART_CIRCULATION_MODEL_ID,
  version: HEART_CIRCULATION_VERSION,
  validate,
  run,
};

/** Conceptual cardiac output vs heart rate — used by charts. */
export function cardiacOutputSeries(samples = 15): { x: number; y: number }[] {
  const step = (HEART_RATE_RANGE.max - HEART_RATE_RANGE.min) / (samples - 1);
  return Array.from({ length: samples }, (_, index) => {
    const bpm = HEART_RATE_RANGE.min + step * index;
    return { x: bpm, y: calculateCirculationMetrics(bpm).cardiacOutput };
  });
}
