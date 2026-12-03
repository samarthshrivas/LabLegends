"use client";

import { LineChart, type ChartPoint } from "@/components/ui/line-chart";
import { dilutionSeries, DILUTION_MODEL_ID } from "@/domain/experiments/chemistry/dilution";
import {
  calculateTitrationPh,
  TITRATION_MODEL_ID,
  titrationSeries,
} from "@/domain/experiments/chemistry/acid-base-titration";
import {
  calculateReactionOutcome,
  REACTION_RATE_MODEL_ID,
  reactionProgressSeries,
} from "@/domain/experiments/chemistry/reaction-rate";
import {
  calculateCellCurrent,
  calculateDepositedMass,
  ELECTROLYSIS_MODEL_ID,
  electrolysisMassSeries,
} from "@/domain/experiments/chemistry/electrolysis";
import { lightResponseSeries, PHOTOSYNTHESIS_MODEL_ID } from "@/domain/experiments/biology/photosynthesis";
import {
  classifyOsmosis,
  OSMOSIS_MODEL_ID,
  osmosisVolumeSeries,
} from "@/domain/experiments/biology/osmosis";
import {
  calculateCirculationMetrics,
  cardiacOutputSeries,
  HEART_CIRCULATION_MODEL_ID,
} from "@/domain/experiments/biology/heart-circulation";
import {
  GENETICS_MODEL_ID,
  geneticsConvergenceSeries,
  simulateBreedingCross,
  type GenotypeCode,
} from "@/domain/experiments/biology/mendelian-genetics";
import { currentSeries, OHMS_LAW_MODEL_ID } from "@/domain/experiments/physics/ohms-law";
import {
  calculateAcceleration,
  forceAccelerationSeries,
  NEWTONS_SECOND_LAW_MODEL_ID,
} from "@/domain/experiments/physics/newtons-second-law";
import {
  calculateProjectileMetrics,
  PROJECTILE_MOTION_MODEL_ID,
  trajectorySeries,
} from "@/domain/experiments/physics/projectile-motion";
import {
  calculateReflectionAngle,
  REFLECTION_MODEL_ID,
  reflectionSeries,
} from "@/domain/experiments/physics/reflection-of-light";
import { clamp } from "@/lib/utils";
import type { ExperimentRun, Subject } from "@/types/domain";

function obsNumber(run: ExperimentRun, id: string): number | undefined {
  const found = run.observations.find((item) => item.id === id);
  return typeof found?.value === "number" ? found.value : undefined;
}

function runMarkers(
  runs: ExperimentRun[],
  mapPoint: (run: ExperimentRun) => ChartPoint | null,
): ChartPoint[] {
  return runs.map(mapPoint).filter((pt): pt is ChartPoint => pt !== null);
}

export function ModelChart({
  subject,
  modelId,
  parameters,
  runs = [],
}: {
  subject: Subject;
  modelId?: string;
  parameters: Record<string, number>;
  runs?: ExperimentRun[];
}) {
  const resolvedId =
    modelId ??
    (subject === "physics"
      ? OHMS_LAW_MODEL_ID
      : subject === "chemistry"
        ? DILUTION_MODEL_ID
        : PHOTOSYNTHESIS_MODEL_ID);

  if (resolvedId === OHMS_LAW_MODEL_ID) {
    const voltage = parameters.voltage ?? 0;
    const resistance = parameters.resistance ?? 1;
    return (
      <LineChart
        data={currentSeries(voltage)}
        ariaLabel={`Current versus resistance at ${voltage} volts`}
        xLabel="Resistance"
        yLabel="Current"
        unitX="Ω"
        unitY="A"
        tone="physics"
        highlight={{ x: resistance, y: voltage / resistance }}
      />
    );
  }

  if (resolvedId === NEWTONS_SECOND_LAW_MODEL_ID) {
    const force = parameters.appliedForce ?? 10;
    const mass = parameters.mass ?? 5;
    const markers = runMarkers(runs, (run) => {
      const f = run.parameters.appliedForce;
      const a = obsNumber(run, "acceleration");
      return f !== undefined && a !== undefined ? { x: f, y: a } : null;
    });
    return (
      <LineChart
        data={forceAccelerationSeries(mass)}
        ariaLabel={`Acceleration versus applied force at ${mass} kilograms mass`}
        xLabel="Applied force"
        yLabel="Acceleration"
        unitX="N"
        unitY="m/s²"
        tone="physics"
        highlight={{ x: force, y: calculateAcceleration(force, mass) }}
        markers={markers}
      />
    );
  }

  if (resolvedId === PROJECTILE_MOTION_MODEL_ID) {
    const velocity = parameters.initialVelocity ?? 25;
    const angle = parameters.launchAngle ?? 45;
    const gravity = parameters.gravity ?? 9.8;
    const metrics = calculateProjectileMetrics(velocity, angle, gravity);
    const markers = runMarkers(runs, (run) => {
      const r = obsNumber(run, "range");
      const h = obsNumber(run, "maxHeight");
      return r !== undefined && h !== undefined ? { x: r / 2, y: h } : null;
    });
    return (
      <LineChart
        data={trajectorySeries(velocity, angle, gravity)}
        ariaLabel={`Projectile vertical height versus horizontal distance at ${angle} degrees and ${velocity} metres per second`}
        xLabel="Horizontal distance"
        yLabel="Height"
        unitX="m"
        unitY="m"
        tone="physics"
        highlight={{ x: metrics.range / 2, y: metrics.maxHeight }}
        markers={markers}
      />
    );
  }

  if (resolvedId === REFLECTION_MODEL_ID) {
    const incidence = parameters.incidenceAngle ?? 35;
    const markers = runMarkers(runs, (run) => {
      const inc = run.parameters.incidenceAngle;
      const ref = obsNumber(run, "reflectionAngle");
      return inc !== undefined && ref !== undefined ? { x: inc, y: ref } : null;
    });
    return (
      <LineChart
        data={reflectionSeries()}
        ariaLabel="Angle of reflection versus angle of incidence verifying equal angles"
        xLabel="Angle of incidence"
        yLabel="Angle of reflection"
        unitX="°"
        unitY="°"
        tone="physics"
        highlight={{ x: incidence, y: calculateReflectionAngle(incidence) }}
        markers={markers}
      />
    );
  }

  if (resolvedId === DILUTION_MODEL_ID) {
    const concentration = parameters.initialConcentration ?? 0;
    const initialVolume = parameters.initialVolume ?? 1;
    const finalVolume = parameters.finalVolume ?? initialVolume;
    return (
      <LineChart
        data={dilutionSeries(concentration, initialVolume)}
        ariaLabel={`Final concentration versus final volume starting from ${concentration} moles per litre`}
        xLabel="Final volume"
        yLabel="Final concentration"
        unitX="mL"
        unitY="mol/L"
        tone="chemistry"
        highlight={{ x: finalVolume, y: (concentration * initialVolume) / finalVolume }}
      />
    );
  }

  if (resolvedId === TITRATION_MODEL_ID) {
    const acidConc = parameters.acidConcentration ?? 0.1;
    const baseConc = parameters.baseConcentration ?? 0.1;
    const titrantVol = parameters.titrantVolume ?? 0;
    const markers = runMarkers(runs, (run) => {
      const vol = run.parameters.titrantVolume;
      const ph = obsNumber(run, "ph");
      return vol !== undefined && ph !== undefined ? { x: vol, y: ph } : null;
    });
    return (
      <LineChart
        data={titrationSeries(acidConc, baseConc)}
        ariaLabel={`Titration curve of pH versus base volume added for ${acidConc} molar acid and ${baseConc} molar base`}
        xLabel="Base titrant added"
        yLabel="Solution pH"
        unitX="mL"
        unitY="pH"
        tone="chemistry"
        highlight={{ x: titrantVol, y: calculateTitrationPh(acidConc, baseConc, titrantVol) }}
        markers={markers}
      />
    );
  }

  if (resolvedId === REACTION_RATE_MODEL_ID) {
    const temperature = parameters.temperature ?? 25;
    const concentration = parameters.concentration ?? 1.0;
    const duration = parameters.duration ?? 20;
    const markers = runMarkers(runs, (run) => {
      const t = run.parameters.duration;
      const p = obsNumber(run, "productFormed");
      return t !== undefined && p !== undefined ? { x: t, y: p } : null;
    });
    return (
      <LineChart
        data={reactionProgressSeries(temperature, concentration)}
        ariaLabel={`Product formed over time at ${temperature} degrees Celsius and ${concentration} molar reactant`}
        xLabel="Simulation duration"
        yLabel="Product formed"
        unitX="s"
        unitY="mol/L"
        tone="chemistry"
        highlight={{
          x: duration,
          y: calculateReactionOutcome(temperature, concentration, duration).productFormed,
        }}
        markers={markers}
      />
    );
  }

  if (resolvedId === ELECTROLYSIS_MODEL_ID) {
    const voltage = parameters.voltage ?? 6.0;
    const concentration = parameters.concentration ?? 1.0;
    const duration = parameters.duration ?? 300;
    const current = calculateCellCurrent(voltage, concentration);
    const markers = runMarkers(runs, (run) => {
      const t = run.parameters.duration;
      const m = obsNumber(run, "depositedMass");
      return t !== undefined && m !== undefined ? { x: t, y: m } : null;
    });
    return (
      <LineChart
        data={electrolysisMassSeries(voltage, concentration)}
        ariaLabel={`Copper deposited versus simulation duration at ${voltage} volts and ${concentration} molar electrolyte`}
        xLabel="Simulation duration"
        yLabel="Copper deposited"
        unitX="s"
        unitY="g"
        tone="chemistry"
        highlight={{ x: duration, y: calculateDepositedMass(current, duration) }}
        markers={markers}
      />
    );
  }

  if (resolvedId === OSMOSIS_MODEL_ID) {
    const external = parameters.externalConcentration ?? 0.15;
    const internal = parameters.internalConcentration ?? 0.35;
    const markers = runMarkers(runs, (run) => {
      const ext = run.parameters.externalConcentration;
      const vol = obsNumber(run, "relativeProtoplastVolume");
      return ext !== undefined && vol !== undefined ? { x: ext, y: vol } : null;
    });
    return (
      <LineChart
        data={osmosisVolumeSeries(internal)}
        ariaLabel={`Relative plant protoplast volume versus external concentration at ${internal} molar internal concentration`}
        xLabel="External concentration"
        yLabel="Protoplast volume"
        unitX="mol/L"
        unitY="%"
        tone="biology"
        highlight={{
          x: external,
          y: classifyOsmosis(external, internal).relativeProtoplastVolume,
        }}
        markers={markers}
      />
    );
  }

  if (resolvedId === HEART_CIRCULATION_MODEL_ID) {
    const heartRate = parameters.heartRate ?? 70;
    const markers = runMarkers(runs, (run) => {
      const hr = run.parameters.heartRate;
      const co = obsNumber(run, "cardiacOutput");
      return hr !== undefined && co !== undefined ? { x: hr, y: co } : null;
    });
    return (
      <LineChart
        data={cardiacOutputSeries()}
        ariaLabel="Conceptual cardiac output versus heart rate assuming 70 millilitre stroke volume"
        xLabel="Heart rate"
        yLabel="Cardiac output"
        unitX="BPM"
        unitY="L/min"
        tone="biology"
        highlight={{
          x: heartRate,
          y: calculateCirculationMetrics(heartRate).cardiacOutput,
        }}
        markers={markers}
      />
    );
  }

  if (resolvedId === GENETICS_MODEL_ID) {
    const p1 = clamp(Math.round(parameters.parent1Genotype ?? 1), 0, 2) as GenotypeCode;
    const p2 = clamp(Math.round(parameters.parent2Genotype ?? 1), 0, 2) as GenotypeCode;
    const sampleSize = Math.round(parameters.sampleSize ?? 16);
    const trialNumber = Math.round(parameters.trialNumber ?? 1);
    const sample = simulateBreedingCross(p1, p2, sampleSize, trialNumber);
    return (
      <LineChart
        data={geneticsConvergenceSeries(p1, p2, trialNumber)}
        ariaLabel="Observed purple flower percentage across offspring sample sizes"
        xLabel="Offspring sample size"
        yLabel="Purple offspring"
        unitX="plants"
        unitY="%"
        tone="biology"
        highlight={{ x: sampleSize, y: sample.observedDominantPct }}
      />
    );
  }

  const light = parameters.light ?? 0;
  const co2 = parameters.co2 ?? 0;
  return (
    <LineChart
      data={lightResponseSeries(co2)}
      ariaLabel={`Relative photosynthesis rate versus light at ${co2} parts per million carbon dioxide`}
      xLabel="Light intensity"
      yLabel="Relative rate"
      unitX="µmol m⁻² s⁻¹"
      unitY="% of max"
      tone="biology"
      highlight={{ x: light, y: (100 * light * co2) / ((light + 300) * (co2 + 400)) }}
    />
  );
}
