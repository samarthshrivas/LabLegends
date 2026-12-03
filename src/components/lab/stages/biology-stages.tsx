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
  StageGrid,
  StageTip,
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

  // Membrane inset shrinks significantly in hypertonic (plasmolysis) and presses tightly against wall in hypotonic (turgid)
  const inset =
    outcome.cellState === "turgid"
      ? 5
      : outcome.cellState === "flaccid"
        ? 12
        : 12 + Math.min(22, Math.abs(outcome.gradient) * 32);

  const wallX = 165;
  const wallY = 58;
  const wallW = 190;
  const wallH = 132;

  const memX = wallX + inset;
  const memY = wallY + inset;
  const memW = wallW - inset * 2;
  const memH = wallH - inset * 2;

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
    <div className="space-y-3">
      <svg
        viewBox="0 0 520 250"
        role="img"
        aria-label={`Conceptual plant cell osmosis simulator. Solution type is ${outcome.solutionType}, cell state is ${outcome.cellState}, relative protoplast volume is ${formatValue(outcome.relativeProtoplastVolume, 0)} percent.`}
        className="h-auto w-full"
      >
        <StageGrid />

        <text x="260" y="19" textAnchor="middle" fontSize="11" fill="var(--ink-faint)" className="numeric">
          CONCEPTUAL OSMOSIS MODEL · {outcome.solutionType.toUpperCase()} · {outcome.cellState.toUpperCase()}
        </text>

        {/* External bath beaker */}
        <rect x="116" y="38" width="288" height="170" rx="16" fill="var(--primary)" fillOpacity="0.06" stroke="var(--line-strong)" strokeWidth="1.8" />

        {/* Rigid plant cell wall */}
        <rect
          x={wallX}
          y={wallY}
          width={wallW}
          height={wallH}
          rx="20"
          fill="var(--panel-soft)"
          stroke="var(--biology)"
          strokeWidth="5"
        />

        {/* Flexible plasma membrane + central vacuole */}
        <rect
          x={memX}
          y={memY}
          width={memW}
          height={memH}
          rx={Math.max(10, 18 - inset * 0.4)}
          fill="var(--biology)"
          fillOpacity="0.18"
          stroke="var(--gold)"
          strokeWidth="2"
          strokeDasharray={outcome.cellState === "plasmolysed" ? "4 3" : undefined}
        />
        <ellipse
          cx={260}
          cy={124}
          rx={Math.max(24, memW * 0.34)}
          ry={Math.max(18, memH * 0.32)}
          fill="var(--primary)"
          fillOpacity="0.22"
          stroke="var(--primary)"
          strokeWidth="1.5"
        />
        <text x="260" y="127" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)" className="numeric">
          {formatValue(outcome.relativeProtoplastVolume, 0)}% vol
        </text>

        {/* External solute particles */}
        {Array.from({ length: extParticles }, (_, idx) => {
          const leftSide = idx % 2 === 0;
          const x = leftSide ? 132 + (idx % 3) * 10 : 374 + (idx % 3) * 10;
          const y = 60 + Math.floor(idx / 2) * 20;
          return <circle key={`ext-${idx}`} cx={x} cy={Math.min(194, y)} r="3.5" fill="var(--accent)" opacity="0.8" />;
        })}

        {/* Internal vacuole/cytoplasm solute particles */}
        {Array.from({ length: intParticles }, (_, idx) => {
          const x = 212 + (idx % 5) * 24;
          const y = 92 + Math.floor(idx / 5) * 58;
          return <circle key={`int-${idx}`} cx={x} cy={y} r="3" fill="var(--gold)" opacity="0.78" />;
        })}

        {/* Animated water molecules indicating net osmotic flow */}
        {[-1, 1].map((side) => {
          const startX = outcome.solutionType === "hypotonic" ? 260 + side * 124 : 260 + side * 66;
          const endX = outcome.solutionType === "hypotonic" ? 260 + side * 68 : 260 + side * 124;
          const y = 104 + (side > 0 ? 34 : 0);
          return (
            <circle key={side} cx={startX} cy={y} r="4.5" fill="var(--primary)">
              {!reduced && outcome.solutionType !== "isotonic" ? (
                <animate attributeName="cx" values={`${startX};${endX}`} dur="1.8s" repeatCount="indefinite" />
              ) : null}
            </circle>
          );
        })}

        {/* Interactive external concentration hotspot */}
        <InteractiveGroup
          label={`Increase external concentration by 0.10 moles per litre. Currently ${formatValue(external, 2)} mol/L.`}
          onActivate={() => bumpParameter("externalConcentration", 0.1, parameters, specs, onParameterChange)}
        >
          <rect x="14" y="64" width="90" height="52" rx="10" fill="var(--panel-soft)" stroke="var(--line-strong)" />
          <text x="24" y="84" fontSize="9.5" fill="var(--ink-faint)">
            EXTERNAL
          </text>
          <text x="24" y="104" fontSize="13.5" fontWeight="600" fill="var(--accent)" className="numeric">
            {formatValue(external, 2)} M
          </text>
          <PlusBadge x={102} y={70} />
        </InteractiveGroup>

        {/* Interactive internal concentration hotspot */}
        <InteractiveGroup
          label={`Increase internal concentration by 0.05 moles per litre. Currently ${formatValue(internal, 2)} mol/L.`}
          onActivate={() => bumpParameter("internalConcentration", 0.05, parameters, specs, onParameterChange)}
        >
          <rect x="416" y="64" width="90" height="52" rx="10" fill="var(--panel-soft)" stroke="var(--line-strong)" />
          <text x="426" y="84" fontSize="9.5" fill="var(--ink-faint)">
            INTERNAL
          </text>
          <text x="426" y="104" fontSize="13.5" fontWeight="600" fill="var(--biology)" className="numeric">
            {formatValue(internal, 2)} M
          </text>
          <PlusBadge x={504} y={70} />
        </InteractiveGroup>

        <text x="260" y="226" textAnchor="middle" fontSize="10.5" fill="var(--biology)">
          {outcome.netWaterDirection}
        </text>
        <StageTip text="Tip: choose a solution type below or click + on concentrations, then run the model." />
      </svg>

      <div className="flex flex-wrap items-center gap-2 px-1" role="group" aria-label="Solution type presets">
        <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
          Solution type:
        </span>
        {(["hypotonic", "isotonic", "hypertonic"] as const).map((kind) => {
          const active = outcome.solutionType === kind;
          return (
            <button
              key={kind}
              type="button"
              aria-pressed={active}
              onClick={() => applyPreset(kind)}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors ${
                active
                  ? "border-biology/50 bg-biology/15 text-biology"
                  : "border-line bg-panel-soft text-ink-soft hover:border-line-strong hover:text-ink"
              }`}
            >
              {kind}
            </button>
          );
        })}
      </div>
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
  const loopDur = Math.max(0.8, Math.min(5.0, (3.6 / (heartRate / 70)) / simSpeed));
  const beatDur = clamp(metrics.cycleDuration / simSpeed, 0.2, 2.0);
  const info = CHAMBER_INFO[selectedChamber];

  const pulmonaryDeoxPath = "M 192 146 L 130 146 L 130 56 L 210 56";
  const pulmonaryOxPath = "M 310 56 L 390 56 L 390 102 L 328 102";
  const systemicOxPath = "M 328 146 L 390 146 L 390 212 L 310 212";
  const systemicDeoxPath = "M 210 212 L 130 212 L 130 102 L 192 102";

  return (
    <div className="space-y-3">
      <svg
        viewBox="0 0 520 250"
        role="img"
        aria-label={`Simplified educational human double-circulation schematic at ${heartRate} beats per minute. Pulmonary loop connects right ventricle to lungs and left atrium; systemic loop connects left ventricle to body and right atrium.`}
        className="h-auto w-full"
      >
        <StageGrid />

        <text x="260" y="18" textAnchor="middle" fontSize="10.5" fill="var(--ink-faint)" className="numeric">
          SIMPLIFIED EDUCATIONAL MODEL · {heartRate} BPM ({formatValue(metrics.cardiacOutput, 2)} L/min) · NOT CLINICAL
        </text>

        {/* Pathway tubes: Deoxygenated (dashed blue-cyan) vs Oxygenated (solid coral-red) */}
        <path d={pulmonaryDeoxPath} fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="6 4" />
        <path d={systemicDeoxPath} fill="none" stroke="#38bdf8" strokeWidth="4" strokeDasharray="6 4" />
        <path d={pulmonaryOxPath} fill="none" stroke="#fb7185" strokeWidth="4" />
        <path d={systemicOxPath} fill="none" stroke="#fb7185" strokeWidth="4" />

        {/* Pathway labels */}
        <text x="122" y="128" textAnchor="end" fontSize="9.5" fill="#38bdf8">
          O₂-poor
        </text>
        <text x="398" y="128" textAnchor="start" fontSize="9.5" fill="#fb7185">
          O₂-rich
        </text>

        {/* Animated blood cells */}
        {!reduced ? (
          <>
            <circle r="4.5" fill="#38bdf8">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={pulmonaryDeoxPath} />
            </circle>
            <circle r="4.5" fill="#fb7185">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={pulmonaryOxPath} />
            </circle>
            <circle r="4.5" fill="#fb7185">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={systemicOxPath} />
            </circle>
            <circle r="4.5" fill="#38bdf8">
              <animateMotion dur={`${loopDur}s`} repeatCount="indefinite" path={systemicDeoxPath} />
            </circle>
          </>
        ) : null}

        {/* Lungs box */}
        <InteractiveGroup label="Inspect Lungs (pulmonary gas exchange)" onActivate={() => setSelectedChamber("lungs")}>
          <rect
            x="210"
            y="36"
            width="100"
            height="34"
            rx="12"
            fill="var(--panel-soft)"
            stroke={selectedChamber === "lungs" ? "var(--gold)" : "var(--primary)"}
            strokeWidth={selectedChamber === "lungs" ? 2.5 : 1.8}
          />
          <text x="260" y="57" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
            LUNGS
          </text>
        </InteractiveGroup>

        {/* Body tissues box */}
        <InteractiveGroup label="Inspect Body Tissues (systemic oxygen delivery)" onActivate={() => setSelectedChamber("body")}>
          <rect
            x="210"
            y="194"
            width="100"
            height="32"
            rx="12"
            fill="var(--panel-soft)"
            stroke={selectedChamber === "body" ? "var(--gold)" : "var(--biology)"}
            strokeWidth={selectedChamber === "body" ? 2.5 : 1.8}
          />
          <text x="260" y="214" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)">
            BODY TISSUES
          </text>
        </InteractiveGroup>

        {/* Four Heart Chambers */}
        <g>
          {!reduced ? (
            <animateTransform
              attributeName="transform"
              type="scale"
              additive="sum"
              values="1 1; 1.02 1.02; 1 1"
              dur={`${beatDur}s`}
              repeatCount="indefinite"
            />
          ) : null}
          {/* Right Atrium */}
          <InteractiveGroup label="Inspect Right Atrium" onActivate={() => setSelectedChamber("ra")}>
            <rect
              x="192"
              y="84"
              width="64"
              height="40"
              rx="8"
              fill="#38bdf8"
              fillOpacity="0.18"
              stroke={selectedChamber === "ra" ? "var(--gold)" : "#38bdf8"}
              strokeWidth={selectedChamber === "ra" ? 2.5 : 1.8}
            />
            <text x="224" y="108" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              RA
            </text>
          </InteractiveGroup>

          {/* Right Ventricle */}
          <InteractiveGroup label="Inspect Right Ventricle" onActivate={() => setSelectedChamber("rv")}>
            <rect
              x="192"
              y="128"
              width="64"
              height="44"
              rx="8"
              fill="#38bdf8"
              fillOpacity="0.24"
              stroke={selectedChamber === "rv" ? "var(--gold)" : "#38bdf8"}
              strokeWidth={selectedChamber === "rv" ? 2.5 : 1.8}
            />
            <text x="224" y="154" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              RV
            </text>
          </InteractiveGroup>

          {/* Left Atrium */}
          <InteractiveGroup label="Inspect Left Atrium" onActivate={() => setSelectedChamber("la")}>
            <rect
              x="264"
              y="84"
              width="64"
              height="40"
              rx="8"
              fill="#fb7185"
              fillOpacity="0.18"
              stroke={selectedChamber === "la" ? "var(--gold)" : "#fb7185"}
              strokeWidth={selectedChamber === "la" ? 2.5 : 1.8}
            />
            <text x="296" y="108" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              LA
            </text>
          </InteractiveGroup>

          {/* Left Ventricle */}
          <InteractiveGroup label="Inspect Left Ventricle" onActivate={() => setSelectedChamber("lv")}>
            <rect
              x="264"
              y="128"
              width="64"
              height="44"
              rx="8"
              fill="#fb7185"
              fillOpacity="0.26"
              stroke={selectedChamber === "lv" ? "var(--gold)" : "#fb7185"}
              strokeWidth={selectedChamber === "lv" ? 2.5 : 1.8}
            />
            <text x="296" y="154" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">
              LV
            </text>
          </InteractiveGroup>
        </g>

        {/* Heart rate hotspot */}
        <InteractiveGroup
          label={`Increase heart rate by 10 beats per minute. Currently ${heartRate} BPM.`}
          onActivate={() => bumpParameter("heartRate", 10, parameters, specs, onParameterChange)}
        >
          <rect x="414" y="34" width="92" height="54" rx="10" fill="var(--panel-soft)" stroke="var(--line-strong)" />
          <text x="424" y="52" fontSize="9.5" fill="var(--ink-faint)">
            HEART RATE
          </text>
          <text x="424" y="74" fontSize="15" fontWeight="700" fill="var(--biology)" className="numeric">
            {heartRate} BPM
          </text>
          <PlusBadge x={502} y={40} />
        </InteractiveGroup>

        <StageTip text="Tip: click any chamber (RA, RV, LA, LV, Lungs, Body) to inspect its role." />
      </svg>

      <div className="rounded-xl border border-line bg-panel-soft px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-ink">{info.title}</span>
          <span className="rounded-full border border-line px-2 py-0.5 text-[0.6875rem] text-ink-soft">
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
    <div className="space-y-3">
      <svg
        viewBox="0 0 520 250"
        role="img"
        aria-label={`Conceptual Mendelian pea-plant cross ${GENOTYPE_LABEL[p1]} by ${GENOTYPE_LABEL[p2]}. Punnett square predicts ${formatValue(punnett.dominantPct, 0)} percent purple and ${formatValue(punnett.recessivePct, 0)} percent white offspring. Trial ${trialNumber} produced ${sample.purpleCount} purple and ${sample.whiteCount} white out of ${sampleSize}.`}
        className="h-auto w-full"
      >
        <StageGrid />

        <text x="260" y="19" textAnchor="middle" fontSize="10.5" fill="var(--ink-faint)" className="numeric">
          MENDELIAN SINGLE-LOCUS MODEL · {GENOTYPE_LABEL[p1]} × {GENOTYPE_LABEL[p2]} · TRIAL #{trialNumber}
        </text>

        {/* Parent 1 & Parent 2 Pea Flowers */}
        {[
          { label: "Parent 1", genotype: p1, y: 78, key: "parent1Genotype" },
          { label: "Parent 2", genotype: p2, y: 158, key: "parent2Genotype" },
        ].map((parent) => {
          const isPurple = parent.genotype > 0;
          const next = ((parent.genotype + 1) % 3) as GenotypeCode;
          return (
            <InteractiveGroup
              key={parent.key}
              label={`Cycle ${parent.label} genotype. Currently ${GENOTYPE_LABEL[parent.genotype]}.`}
              onActivate={() => onParameterChange?.(parent.key, next)}
            >
              <rect x="18" y={parent.y - 30} width="124" height="58" rx="12" fill="var(--panel-soft)" stroke="var(--line-strong)" />
              <circle cx="44" cy={parent.y} r="13" fill={isPurple ? "var(--accent)" : "var(--ink)"} opacity={isPurple ? 0.85 : 0.9} stroke="var(--line-strong)" />
              <circle cx="44" cy={parent.y} r="4.5" fill="var(--gold)" />
              <text x="68" y={parent.y - 6} fontSize="10" fill="var(--ink-faint)">
                {parent.label}
              </text>
              <text x="68" y={parent.y + 12} fontSize="14" fontWeight="700" fill="var(--ink)" className="numeric">
                {GENOTYPE_LABEL[parent.genotype]} ({isPurple ? "Purple" : "White"})
              </text>
              <PlusBadge x={140} y={parent.y - 24} />
            </InteractiveGroup>
          );
        })}

        {/* 2x2 Punnett Square */}
        <text x="248" y="46" textAnchor="middle" fontSize="10" fill="var(--ink-faint)">
          PUNNETT SQUARE
        </text>
        <text x="224" y="64" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g2[0]}
        </text>
        <text x="278" y="64" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g2[1]}
        </text>
        <text x="186" y="102" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g1[0]}
        </text>
        <text x="186" y="154" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {g1[1]}
        </text>

        {punnett.cells.map((cell, idx) => {
          const row = Math.floor(idx / 2);
          const col = idx % 2;
          const x = 200 + col * 54;
          const y = 74 + row * 52;
          const isPurple = cell !== "pp";
          return (
            <g key={`${row}-${col}`}>
              <rect
                x={x}
                y={y}
                width="50"
                height="48"
                rx="8"
                fill={isPurple ? "var(--accent-soft)" : "var(--panel-strong)"}
                stroke={isPurple ? "var(--accent)" : "var(--line-strong)"}
                strokeWidth="1.6"
              />
              <text x={x + 25} y={y + 24} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)" className="numeric">
                {cell}
              </text>
              <text x={x + 25} y={y + 39} textAnchor="middle" fontSize="8.5" fill="var(--ink-faint)">
                {isPurple ? "Purple" : "White"}
              </text>
            </g>
          );
        })}

        <text x="252" y="196" textAnchor="middle" fontSize="10.5" fill="var(--biology)" className="numeric">
          Theory: {formatValue(punnett.dominantPct, 0)}% Purple · {formatValue(punnett.recessivePct, 0)}% White
        </text>

        {/* Offspring sample garden */}
        <rect x="334" y="40" width="168" height="162" rx="12" fill="var(--panel-soft)" stroke="var(--line-strong)" />
        <text x="346" y="58" fontSize="10" fill="var(--ink-faint)">
          OFFSPRING SAMPLE (N={sampleSize})
        </text>
        {previewOffspring.map((geno, idx) => {
          const col = idx % 4;
          const row = Math.floor(idx / 4);
          const cx = 360 + col * 36;
          const cy = 80 + row * 26;
          const isPurple = geno !== "pp";
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r="8.5"
                fill={isPurple ? "var(--accent)" : "var(--ink)"}
                opacity={isPurple ? 0.85 : 0.9}
                stroke="var(--line-strong)"
              />
              <circle cx={cx} cy={cy} r="2.8" fill="var(--gold)" />
            </g>
          );
        })}
        <text x="346" y="192" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
          {sample.purpleCount} Purple · {sample.whiteCount} White
        </text>

        <StageTip text="Tip: pick parent genotypes below or click + to cycle PP / Pp / pp, then run." />
      </svg>

      <div className="flex flex-wrap items-center gap-3 px-1">
        {(
          [
            { key: "parent1Genotype", label: "Parent 1", value: p1 },
            { key: "parent2Genotype", label: "Parent 2", value: p2 },
          ] as const
        ).map((parent) => (
          <div key={parent.key} className="flex items-center gap-1.5">
            <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
              {parent.label}:
            </span>
            {([2, 1, 0] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={parent.value === code}
                onClick={() => onParameterChange?.(parent.key, code)}
                className={`numeric rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  parent.value === code
                    ? "border-accent/50 bg-accent-soft text-accent"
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
          className="rounded-full border border-biology/40 bg-biology/10 px-3 py-1 text-xs font-medium text-biology hover:bg-biology/20"
        >
          Next breeding trial (#{trialNumber >= 20 ? 1 : trialNumber + 1})
        </button>
      </div>
    </div>
  );
}
