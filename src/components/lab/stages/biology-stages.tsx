"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { clamp, formatValue } from "@/lib/utils";
import { classifyOsmosis } from "@/domain/experiments/biology/osmosis";
import { calculateCirculationMetrics } from "@/domain/experiments/biology/heart-circulation";
import {
  calculatePunnettSquare,
  GENOTYPE_LABEL,
  simulateBreedingCross,
  type GenotypeCode,
} from "@/domain/experiments/biology/mendelian-genetics";
import {
  bumpParameter,
  InteractiveGroup,
  PlusBadge,
  StageDefs,
  StageGrid,
  StageToolbar,
  type StageProps,
} from "./shared";

/* -------------------------------------------------------------------------- */
/* Osmosis — Plant Cell Wall, Membrane, Vacuole & Water Molecules             */
/* -------------------------------------------------------------------------- */

export function OsmosisStage({
  parameters,
  specs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const external = parameters.externalConcentration ?? 0.15;
  const internal = parameters.internalConcentration ?? 0.35;
  const outcome = classifyOsmosis(external, internal);

  const inset =
    outcome.cellState === "turgid"
      ? 5
      : outcome.cellState === "flaccid"
        ? 13
        : 13 + Math.min(24, Math.abs(outcome.gradient) * 34);

  const wallX = 178;
  const wallY = 58;
  const wallW = 204;
  const wallH = 142;

  const memX = wallX + inset;
  const memY = wallY + inset;
  const memW = wallW - inset * 2;
  const memH = wallH - inset * 2;
  const pinch = outcome.cellState === "plasmolysed" ? Math.min(14, (inset - 10) * 0.65) : 0;

  const memPath = `M ${memX + 14} ${memY} Q ${memX + memW / 2} ${memY + pinch} ${memX + memW - 14} ${memY} Q ${memX + memW - pinch} ${memY + memH / 2} ${memX + memW - 14} ${memY + memH} Q ${memX + memW / 2} ${memY + memH - pinch} ${memX + 14} ${memY + memH} Q ${memX + pinch} ${memY + memH / 2} ${memX + 14} ${memY} Z`;

  const extParticles = Math.max(2, Math.round(external * 14));
  const intParticles = Math.max(2, Math.round(internal * 12));

  const applyPreset = (kind: "hypotonic" | "isotonic" | "hypertonic") => {
    if (kind === "hypotonic") {
      onParameterChange?.("externalConcentration", Number(Math.max(0, internal - 0.25).toFixed(2)));
    } else if (kind === "isotonic") {
      onParameterChange?.("externalConcentration", Number(internal.toFixed(2)));
    } else {
      onParameterChange?.("externalConcentration", Number(Math.min(1, internal + 0.3).toFixed(2)));
    }
  };

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Conceptual plant cell osmosis simulator. Solution type is ${outcome.solutionType}, cell state is ${outcome.cellState}, relative protoplast volume is ${formatValue(outcome.relativeProtoplastVolume, 0)} percent.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          CONCEPTUAL OSMOSIS MODEL · {outcome.solutionType.toUpperCase()} · {outcome.cellState.toUpperCase()}
        </text>

        {/* External bath beaker */}
        <rect x="142" y="42" width="276" height="174" rx="14" fill="var(--primary)" fillOpacity="0.06" stroke="var(--line-strong)" strokeWidth="1.6" />

        {/* Rigid cellulose plant cell wall */}
        <rect
          x={wallX}
          y={wallY}
          width={wallW}
          height={wallH}
          rx="22"
          fill="var(--panel)"
          stroke="var(--biology)"
          strokeWidth="5"
        />

        {/* Plasma membrane (curves inward during plasmolysis) */}
        <path
          d={memPath}
          fill="var(--biology)"
          fillOpacity="0.16"
          stroke="var(--gold)"
          strokeWidth="2"
          strokeDasharray={outcome.cellState === "plasmolysed" ? "4 3" : undefined}
        />

        {/* Chloroplasts lining periphery */}
        {[
          [memX + 24, memY + 20],
          [memX + memW - 24, memY + 20],
          [memX + 24, memY + memH - 20],
          [memX + memW - 24, memY + memH - 20],
        ].map(([cx, cy], idx) => (
          <ellipse key={idx} cx={cx} cy={cy} rx="8" ry="4.5" fill="var(--biology)" opacity="0.65" />
        ))}

        {/* Central vacuole */}
        <ellipse
          cx={280}
          cy={129}
          rx={Math.max(24, memW * 0.34)}
          ry={Math.max(18, memH * 0.31)}
          fill="var(--primary)"
          fillOpacity="0.2"
          stroke="var(--primary)"
          strokeWidth="1.5"
        />
        <text x="280" y="133" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--ink)" className="numeric">
          {formatValue(outcome.relativeProtoplastVolume, 0)}% vol
        </text>

        {/* External solute particles */}
        {Array.from({ length: extParticles }, (_, idx) => {
          const leftSide = idx % 2 === 0;
          const x = leftSide ? 156 + (idx % 3) * 7 : 392 + (idx % 3) * 7;
          const y = 66 + Math.floor(idx / 2) * 20;
          return <circle key={`ext-${idx}`} cx={x} cy={Math.min(198, y)} r="3.2" fill="var(--accent)" opacity="0.82" />;
        })}

        {/* Internal solute particles */}
        {Array.from({ length: intParticles }, (_, idx) => {
          const x = 228 + (idx % 5) * 24;
          const y = 96 + Math.floor(idx / 5) * 62;
          return <circle key={`int-${idx}`} cx={x} cy={y} r="3" fill="var(--gold)" opacity="0.8" />;
        })}

        {/* Animated water molecules indicating net osmotic flow */}
        {[-1, 1].map((side) => {
          const startX = outcome.solutionType === "hypotonic" ? 280 + side * 124 : 280 + side * 66;
          const endX = outcome.solutionType === "hypotonic" ? 280 + side * 68 : 280 + side * 124;
          const y = 108 + (side > 0 ? 36 : 0);
          return (
            <circle key={side} cx={startX} cy={y} r="4.5" fill="var(--primary)">
              {!reduced && outcome.solutionType !== "isotonic" ? (
                <animate attributeName="cx" values={`${startX};${endX}`} dur="1.8s" repeatCount="indefinite" />
              ) : null}
            </circle>
          );
        })}

        {/* External concentration card */}
        <InteractiveGroup
          label={`Increase external concentration by 0.10 moles per litre. Currently ${formatValue(external, 2)} mol/L.`}
          onActivate={() => bumpParameter("externalConcentration", 0.1, parameters, specs, onParameterChange)}
        >
          <rect x="18" y="62" width="110" height="62" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="28" y="82" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            Cₑₓₜ (BATH)
          </text>
          <text x="28" y="106" fontSize="14.5" fontWeight="700" fill="var(--accent)" className="numeric">
            {formatValue(external, 2)} M
          </text>
          <PlusBadge x={114} y={76} tone="accent" />
        </InteractiveGroup>

        {/* Internal concentration card */}
        <InteractiveGroup
          label={`Increase internal concentration by 0.05 moles per litre. Currently ${formatValue(internal, 2)} mol/L.`}
          onActivate={() => bumpParameter("internalConcentration", 0.05, parameters, specs, onParameterChange)}
        >
          <rect x="432" y="62" width="110" height="62" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="442" y="82" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            Cᵢₙₜ (CELL)
          </text>
          <text x="442" y="106" fontSize="14.5" fontWeight="700" fill="var(--biology)" className="numeric">
            {formatValue(internal, 2)} M
          </text>
          <PlusBadge x={528} y={76} tone="biology" />
        </InteractiveGroup>

        <text x="280" y="246" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--biology)">
          {outcome.netWaterDirection}
        </text>
      </svg>

      <StageToolbar tip="Choose a tonicity preset or click + on concentrations, then run.">
        {(["hypotonic", "isotonic", "hypertonic"] as const).map((kind) => {
          const active = outcome.solutionType === kind;
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={active}
              onClick={() => applyPreset(kind)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                active
                  ? "border-biology/45 bg-biology/15 text-biology"
                  : "border-line bg-panel-soft text-ink-soft hover:border-line-strong hover:text-ink"
              }`}
            >
              {kind}
            </button>
          );
        })}
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Heart & Blood Circulation — 4 Chambers, Pulmonary & Systemic Pathways      */
/* -------------------------------------------------------------------------- */

type ChamberKey = "ra" | "rv" | "la" | "lv" | "lungs" | "body";

const CHAMBER_INFO: Record<
  ChamberKey,
  { title: string; oxygen: string; detail: string }
> = {
  ra: {
    title: "Right Atrium (RA)",
    oxygen: "Deoxygenated (O₂-poor)",
    detail: "Receives deoxygenated blood returning from the body via the vena cava and passes it into the right ventricle.",
  },
  rv: {
    title: "Right Ventricle (RV)",
    oxygen: "Deoxygenated (O₂-poor)",
    detail: "Pumps deoxygenated blood into the pulmonary artery toward the lungs (pulmonary circulation).",
  },
  la: {
    title: "Left Atrium (LA)",
    oxygen: "Oxygenated (O₂-rich)",
    detail: "Receives freshly oxygenated blood from the lungs via the pulmonary veins and passes it into the left ventricle.",
  },
  lv: {
    title: "Left Ventricle (LV)",
    oxygen: "Oxygenated (O₂-rich)",
    detail: "Thick-walled chamber that pumps oxygenated blood through the aorta to the whole body (systemic circulation).",
  },
  lungs: {
    title: "Lungs (Pulmonary Capillary Bed)",
    oxygen: "Gas exchange: O₂ uptake, CO₂ release",
    detail: "Pulmonary circulation refreshes blood with oxygen before returning it to the left atrium.",
  },
  body: {
    title: "Body Tissues (Systemic Capillary Bed)",
    oxygen: "O₂ delivered to cells",
    detail: "Systemic circulation delivers oxygen and nutrients to tissues, returning deoxygenated blood to the right atrium.",
  },
};

export function HeartCirculationStage({
  parameters,
  specs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const [selectedChamber, setSelectedChamber] = useState<ChamberKey>("lv");
  const heartRate = parameters.heartRate ?? 70;
  const simSpeed = parameters.simSpeed ?? 1.0;

  const metrics = calculateCirculationMetrics(heartRate);
  const loopDur = Math.max(0.8, Math.min(5.0, 3.6 / (heartRate / 70) / simSpeed));
  const beatDur = clamp(metrics.cycleDuration / simSpeed, 0.25, 2.0);
  const info = CHAMBER_INFO[selectedChamber];

  const pulmonaryDeoxPath = "M 214 166 C 145 166 140 60 230 60";
  const pulmonaryOxPath = "M 330 60 C 420 60 415 112 346 112";
  const systemicOxPath = "M 346 166 C 420 166 420 228 330 228";
  const systemicDeoxPath = "M 230 228 C 140 228 140 112 214 112";

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Simplified educational human double-circulation schematic at ${heartRate} beats per minute. Pulmonary loop connects right ventricle to lungs and left atrium; systemic loop connects left ventricle to body and right atrium.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="22" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          EDUCATIONAL DOUBLE-CIRCULATION · {heartRate} BPM ({formatValue(metrics.cardiacOutput, 2)} L/min)
        </text>

        {/* Curved vascular pathways: Deoxygenated vs Oxygenated */}
        <path d={pulmonaryDeoxPath} fill="none" stroke="var(--stage-blood-deox)" strokeWidth="4" strokeDasharray="6 4" />
        <path d={systemicDeoxPath} fill="none" stroke="var(--stage-blood-deox)" strokeWidth="4" strokeDasharray="6 4" />
        <path d={pulmonaryOxPath} fill="none" stroke="var(--stage-blood-ox)" strokeWidth="4" />
        <path d={systemicOxPath} fill="none" stroke="var(--stage-blood-ox)" strokeWidth="4" />

        {/* Pathway labels */}
        <text x="128" y="144" textAnchor="end" fontSize="10" fontWeight="600" fill="var(--stage-blood-deox)">
          O₂-poor
        </text>
        <text x="412" y="144" textAnchor="start" fontSize="10" fontWeight="600" fill="var(--stage-blood-ox)">
          O₂-rich
        </text>

        {/* Animated blood cells */}
        {!reduced ? (
          <>
            <circle r="4.5" fill="var(--stage-blood-deox)">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={pulmonaryDeoxPath} />
            </circle>
            <circle r="4.5" fill="var(--stage-blood-ox)">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={pulmonaryOxPath} />
            </circle>
            <circle r="4.5" fill="var(--stage-blood-ox)">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={systemicOxPath} />
            </circle>
            <circle r="4.5" fill="var(--stage-blood-deox)">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={systemicDeoxPath} />
            </circle>
          </>
        ) : null}

        {/* Lungs capillary bed */}
        <InteractiveGroup label="Inspect Lungs (pulmonary gas exchange)" onActivate={() => setSelectedChamber("lungs")}>
          <rect
            x="230"
            y="40"
            width="100"
            height="36"
            rx="14"
            fill="var(--panel)"
            stroke={selectedChamber === "lungs" ? "var(--gold)" : "var(--primary)"}
            strokeWidth={selectedChamber === "lungs" ? 2.5 : 1.75}
          />
          <text x="280" y="62" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
            LUNGS
          </text>
        </InteractiveGroup>

        {/* Body tissues capillary bed */}
        <InteractiveGroup label="Inspect Body Tissues (systemic oxygen delivery)" onActivate={() => setSelectedChamber("body")}>
          <rect
            x="230"
            y="212"
            width="100"
            height="34"
            rx="14"
            fill="var(--panel)"
            stroke={selectedChamber === "body" ? "var(--gold)" : "var(--biology)"}
            strokeWidth={selectedChamber === "body" ? 2.5 : 1.75}
          />
          <text x="280" y="233" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
            BODY TISSUES
          </text>
        </InteractiveGroup>

        {/* Anatomical 4-chamber heart silhouette */}
        <g style={{ transformOrigin: "280px 142px" }}>
          {!reduced ? (
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="1 1; 1.025 1.025; 1 1"
              dur={`${beatDur}s`}
              repeatCount="indefinite"
            />
          ) : null}

          {/* Right Atrium */}
          <InteractiveGroup label="Inspect Right Atrium" onActivate={() => setSelectedChamber("ra")}>
            <path
              d="M 218 96 Q 214 136 226 136 L 274 136 L 274 96 Q 246 88 218 96 Z"
              fill="var(--stage-blood-deox)"
              fillOpacity="0.2"
              stroke={selectedChamber === "ra" ? "var(--gold)" : "var(--stage-blood-deox)"}
              strokeWidth={selectedChamber === "ra" ? 2.5 : 1.75}
            />
            <text x="246" y="120" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              RA
            </text>
          </InteractiveGroup>

          {/* Right Ventricle */}
          <InteractiveGroup label="Inspect Right Ventricle" onActivate={() => setSelectedChamber("rv")}>
            <path
              d="M 222 142 L 274 142 L 274 192 Q 232 186 222 142 Z"
              fill="var(--stage-blood-deox)"
              fillOpacity="0.28"
              stroke={selectedChamber === "rv" ? "var(--gold)" : "var(--stage-blood-deox)"}
              strokeWidth={selectedChamber === "rv" ? 2.5 : 1.75}
            />
            <text x="249" y="169" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              RV
            </text>
          </InteractiveGroup>

          {/* Left Atrium */}
          <InteractiveGroup label="Inspect Left Atrium" onActivate={() => setSelectedChamber("la")}>
            <path
              d="M 284 96 Q 314 88 342 96 Q 346 136 334 136 L 284 136 Z"
              fill="var(--stage-blood-ox)"
              fillOpacity="0.2"
              stroke={selectedChamber === "la" ? "var(--gold)" : "var(--stage-blood-ox)"}
              strokeWidth={selectedChamber === "la" ? 2.5 : 1.75}
            />
            <text x="313" y="120" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              LA
            </text>
          </InteractiveGroup>

          {/* Left Ventricle (thicker muscular wall) */}
          <InteractiveGroup label="Inspect Left Ventricle" onActivate={() => setSelectedChamber("lv")}>
            <path
              d="M 284 142 L 338 142 Q 332 190 284 196 Z"
              fill="var(--stage-blood-ox)"
              fillOpacity="0.3"
              stroke={selectedChamber === "lv" ? "var(--gold)" : "var(--stage-blood-ox)"}
              strokeWidth={selectedChamber === "lv" ? 3 : 2.5}
            />
            <text x="309" y="169" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              LV
            </text>
          </InteractiveGroup>

          {/* Atrioventricular valve markers */}
          <polyline points="240,136 248,142 256,136" fill="none" stroke="var(--ink-soft)" strokeWidth="1.5" />
          <polyline points="302,136 310,142 318,136" fill="none" stroke="var(--ink-soft)" strokeWidth="1.5" />
        </g>

        {/* Heart rate hotspot card (non-overlapping badge inside bounds) */}
        <InteractiveGroup
          label={`Increase heart rate by 10 beats per minute. Currently ${heartRate} BPM.`}
          onActivate={() => bumpParameter("heartRate", 10, parameters, specs, onParameterChange)}
        >
          <rect x="424" y="38" width="118" height="60" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="436" y="57" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            HEART RATE
          </text>
          <text x="436" y="81" fontSize="15" fontWeight="700" fill="var(--biology)" className="numeric">
            {heartRate} BPM
          </text>
          <PlusBadge x={526} y={53} tone="biology" />
        </InteractiveGroup>
      </svg>

      <StageToolbar tip="Click any chamber (RA, RV, LA, LV, Lungs, Body) to inspect its pathway role.">
        <button
          type="button"
          onClick={() => bumpParameter("heartRate", -10, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −10 BPM
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("heartRate", 10, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +10 BPM
        </button>
      </StageToolbar>

      <div className="rounded-lg border border-line bg-panel-soft px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-ink">{info.title}</span>
          <span className="rounded-md border border-line bg-panel px-2 py-0.5 text-[0.6875rem] text-ink-soft">
            {info.oxygen}
          </span>
        </div>
        <p className="mt-1 leading-relaxed text-ink-soft">{info.detail}</p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Mendelian Genetics — Parent Peas, Punnett Square & Offspring Garden        */
/* -------------------------------------------------------------------------- */

function PeaFlower({
  cx,
  cy,
  purple,
  radius = 11,
}: {
  cx: number;
  cy: number;
  purple: boolean;
  radius?: number;
}) {
  const petalFill = purple ? "var(--accent)" : "var(--stage-flower-white)";
  const petalStroke = purple ? "var(--accent)" : "var(--stage-flower-white-stroke)";
  const rPetal = radius * 0.48;
  const offset = radius * 0.42;
  const angles = [0, 72, 144, 216, 288];

  return (
    <g>
      {angles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <circle
            key={deg}
            cx={cx + Math.cos(rad) * offset}
            cy={cy + Math.sin(rad) * offset}
            r={rPetal}
            fill={petalFill}
            stroke={petalStroke}
            strokeWidth="1"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={radius * 0.32} fill="var(--gold)" />
    </g>
  );
}

export function GeneticsStage({
  parameters,
  onParameterChange,
}: StageProps) {
  const p1 = clamp(Math.round(parameters.parent1Genotype ?? 1), 0, 2) as GenotypeCode;
  const p2 = clamp(Math.round(parameters.parent2Genotype ?? 1), 0, 2) as GenotypeCode;
  const sampleSize = Math.round(parameters.sampleSize ?? 16);
  const trialNumber = Math.round(parameters.trialNumber ?? 1);

  const punnett = calculatePunnettSquare(p1, p2);
  const sample = simulateBreedingCross(p1, p2, sampleSize, trialNumber);

  const g1 = p1 === 2 ? ["P", "P"] : p1 === 1 ? ["P", "p"] : ["p", "p"];
  const g2 = p2 === 2 ? ["P", "P"] : p2 === 1 ? ["P", "p"] : ["p", "p"];
  const previewOffspring = sample.offspringGenotypes.slice(0, 16);

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Conceptual Mendelian pea-plant cross ${GENOTYPE_LABEL[p1]} by ${GENOTYPE_LABEL[p2]}. Punnett square predicts ${formatValue(punnett.dominantPct, 0)} percent purple and ${formatValue(punnett.recessivePct, 0)} percent white offspring. Trial ${trialNumber} produced ${sample.purpleCount} purple and ${sample.whiteCount} white out of ${sampleSize}.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          MENDELIAN SINGLE-LOCUS MODEL · {GENOTYPE_LABEL[p1]} × {GENOTYPE_LABEL[p2]} · TRIAL #{trialNumber}
        </text>

        {/* Parent 1 & Parent 2 Pea Flowers (generous width so text never crowds borders) */}
        {[
          { label: "Parent 1", genotype: p1, y: 88, key: "parent1Genotype" },
          { label: "Parent 2", genotype: p2, y: 174, key: "parent2Genotype" },
        ].map((parent) => {
          const isPurple = parent.genotype > 0;
          const next = ((parent.genotype + 1) % 3) as GenotypeCode;
          return (
            <InteractiveGroup
              key={parent.key}
              label={`Cycle ${parent.label} genotype. Currently ${GENOTYPE_LABEL[parent.genotype]}.`}
              onActivate={() => onParameterChange?.(parent.key, next)}
            >
              <rect x="16" y={parent.y - 34} width="144" height="68" rx="10" fill="var(--panel)" stroke="var(--line-strong)" />
              <PeaFlower cx={42} cy={parent.y} purple={isPurple} radius={11} />
              <text x="64" y={parent.y - 8} fontSize="10" fill="var(--ink-faint)">
                {parent.label}
              </text>
              <text x="64" y={parent.y + 11} fontSize="13.5" fontWeight="700" fill="var(--ink)" className="numeric">
                {GENOTYPE_LABEL[parent.genotype]} ({isPurple ? "Purple" : "White"})
              </text>
              <PlusBadge x={144} y={parent.y - 18} tone="accent" />
            </InteractiveGroup>
          );
        })}

        {/* 2x2 Punnett Square (centered cleanly between x=182 and x=344) */}
        <text x="266" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink-faint)">
          PUNNETT SQUARE
        </text>
        <text x="239" y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g2[0]}
        </text>
        <text x="295" y="68" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g2[1]}
        </text>
        <text x="196" y="108" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g1[0]}
        </text>
        <text x="196" y="164" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g1[1]}
        </text>

        {punnett.cells.map((cell, idx) => {
          const row = Math.floor(idx / 2);
          const col = idx % 2;
          const x = 212 + col * 56;
          const y = 78 + row * 56;
          const isPurple = cell !== "pp";
          return (
            <g key={`${row}-${col}`}>
              <rect
                x={x}
                y={y}
                width="52"
                height="52"
                rx="8"
                fill={isPurple ? "var(--accent-soft)" : "var(--panel)"}
                stroke={isPurple ? "var(--accent)" : "var(--line-strong)"}
                strokeWidth="1.5"
              />
              <text x={x + 26} y={y + 25} textAnchor="middle" fontSize="13.5" fontWeight="700" fill="var(--ink)" className="numeric">
                {cell}
              </text>
              <text x={x + 26} y={y + 41} textAnchor="middle" fontSize="8.5" fill="var(--ink-faint)">
                {isPurple ? "Purple" : "White"}
              </text>
            </g>
          );
        })}

        <text x="266" y="214" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--biology)" className="numeric">
          Theory: {formatValue(punnett.dominantPct, 0)}% Purple · {formatValue(punnett.recessivePct, 0)}% White
        </text>

        {/* Offspring sample garden (x=364..544 — generous clearance from Punnett square) */}
        <rect x="364" y="42" width="178" height="176" rx="10" fill="var(--panel)" stroke="var(--line-strong)" />
        <text x="378" y="62" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          OFFSPRING SAMPLE (N={sampleSize})
        </text>
        {previewOffspring.map((geno, idx) => {
          const col = idx % 4;
          const row = Math.floor(idx / 4);
          const cx = 392 + col * 40;
          const cy = 90 + row * 28;
          const isPurple = geno !== "pp";
          return <PeaFlower key={idx} cx={cx} cy={cy} purple={isPurple} radius={8} />;
        })}
        <text x="378" y="206" fontSize="10.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          {sample.purpleCount} Purple · {sample.whiteCount} White
        </text>
      </svg>

      <StageToolbar tip="Pick parent genotypes or run another breeding trial, then run the model.">
        {(
          [
            { key: "parent1Genotype", label: "P₁", value: p1 },
            { key: "parent2Genotype", label: "P₂", value: p2 },
          ] as const
        ).map((parent) => (
          <div key={parent.key} className="flex items-center gap-1">
            <span className="text-[0.6875rem] font-semibold text-ink-faint">{parent.label}:</span>
            {([2, 1, 0] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={parent.value === code}
                onClick={() => onParameterChange?.(parent.key, code)}
                className={`numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
                  parent.value === code
                    ? "border-accent/45 bg-accent-soft text-accent"
                    : "border-line bg-panel-soft text-ink-soft hover:border-line-strong hover:text-ink"
                }`}
              >
                {GENOTYPE_LABEL[code]}
              </button>
            ))}
          </div>
        ))}

        <button
          type="button"
          onClick={() => onParameterChange?.("trialNumber", trialNumber >= 20 ? 1 : trialNumber + 1)}
          className="rounded-md border border-biology/35 bg-biology/10 px-2.5 py-1 text-xs font-medium text-biology hover:bg-biology/20"
        >
          Next trial (#{trialNumber >= 20 ? 1 : trialNumber + 1})
        </button>
      </StageToolbar>
    </div>
  );
}
