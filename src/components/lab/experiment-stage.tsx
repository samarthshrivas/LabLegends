"use client";

import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { formatValue } from "@/lib/utils";
import { calculateCurrent, OHMS_LAW_MODEL_ID } from "@/domain/experiments/physics/ohms-law";
import { NEWTONS_SECOND_LAW_MODEL_ID } from "@/domain/experiments/physics/newtons-second-law";
import { PROJECTILE_MOTION_MODEL_ID } from "@/domain/experiments/physics/projectile-motion";
import { REFLECTION_MODEL_ID } from "@/domain/experiments/physics/reflection-of-light";
import {
  calculateDilutedConcentration,
  DILUTION_MODEL_ID,
} from "@/domain/experiments/chemistry/dilution";
import { TITRATION_MODEL_ID } from "@/domain/experiments/chemistry/acid-base-titration";
import { REACTION_RATE_MODEL_ID } from "@/domain/experiments/chemistry/reaction-rate";
import { ELECTROLYSIS_MODEL_ID } from "@/domain/experiments/chemistry/electrolysis";
import {
  limitingFactor,
  PHOTOSYNTHESIS_MODEL_ID,
  relativeRate,
} from "@/domain/experiments/biology/photosynthesis";
import { OSMOSIS_MODEL_ID } from "@/domain/experiments/biology/osmosis";
import { HEART_CIRCULATION_MODEL_ID } from "@/domain/experiments/biology/heart-circulation";
import { GENETICS_MODEL_ID } from "@/domain/experiments/biology/mendelian-genetics";
import {
  bumpParameter,
  InteractiveGroup,
  PlusBadge,
  StageDefs,
  StageGrid,
  StageToolbar,
  type StageProps,
} from "./stages/shared";
import {
  NewtonsLawStage,
  ProjectileMotionStage,
  ReflectionStage,
} from "./stages/physics-stages";
import {
  ElectrolysisStage,
  ReactionRateStage,
  TitrationStage,
} from "./stages/chemistry-stages";
import {
  GeneticsStage,
  HeartCirculationStage,
  OsmosisStage,
} from "./stages/biology-stages";

/* -------------------------------------------------------------------------- */
/* Ohm's Law — Closed DC Circuit, Thermal Load & Precision Bench Ammeter      */
/* -------------------------------------------------------------------------- */

function OhmsLawStage({ parameters, specs = [], onParameterChange }: StageProps) {
  const reduced = usePrefersReducedMotion();
  const voltage = parameters.voltage ?? 12;
  const resistance = parameters.resistance ?? 10;
  const current = calculateCurrent(voltage, resistance);
  const duration = Math.max(0.85, Math.min(5.5, 4.6 / Math.max(current, 0.2)));
  const filamentGlow = Math.min(1, current / 2.4);

  const needleRatio = Math.min(1, current / 6);
  const needleDeg = -64 + needleRatio * 128;
  const rad = ((needleDeg - 90) * Math.PI) / 180;
  const needleX = 342 + Math.cos(rad) * 23;
  const needleY = 198 + Math.sin(rad) * 23;

  const wirePath =
    "M 76 198 L 76 74 L 136 74 M 162 74 L 484 74 L 484 198 L 380 198 M 304 198 L 76 198";
  const particlePath = "M 76 198 L 76 74 L 484 74 L 484 198 L 76 198";

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Interactive closed circuit with ${formatValue(voltage, 1)} volts, ${resistance} ohms and ${formatValue(current, 3)} amps.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          OHM&apos;S LAW · I = V ÷ R = {formatValue(current, 3)} A
        </text>

        {/* Closed circuit wiring */}
        <path
          d={wirePath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {!reduced ? (
          <path
            d={particlePath}
            fill="none"
            stroke="var(--gold)"
            strokeWidth="1.75"
            strokeOpacity="0.45"
            className="stage-flow"
          />
        ) : null}

        {/* Corner terminal binding posts */}
        {[
          [76, 74],
          [484, 74],
          [484, 198],
          [76, 198],
        ].map(([cx, cy]) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r="4"
            fill="var(--stage-hotspot-bg)"
            stroke="var(--primary)"
            strokeWidth="1.75"
          />
        ))}

        {/* DC Supply (clean break in wire between x=136 and x=162) */}
        <InteractiveGroup
          label={`Increase voltage by 2 volts. Currently ${formatValue(voltage, 1)} volts.`}
          onActivate={() => bumpParameter("voltage", 2, parameters, specs, onParameterChange)}
        >
          <rect x="116" y="42" width="76" height="68" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <line x1="142" y1="56" x2="142" y2="92" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="156" y1="64" x2="156" y2="84" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
          <text x="128" y="56" fontSize="10" fontWeight="700" fill="var(--primary)" className="numeric">
            +
          </text>
          <PlusBadge x={178} y={56} />
        </InteractiveGroup>
        <text x="154" y="128" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--primary)" className="numeric">
          {formatValue(voltage, 1)} V
        </text>

        {/* Precision Resistor Housing + Load Heat Glow */}
        <InteractiveGroup
          label={`Increase resistance by 5 ohms. Currently ${resistance} ohms.`}
          onActivate={() => bumpParameter("resistance", 5, parameters, specs, onParameterChange)}
        >
          <rect x="252" y="46" width="144" height="56" rx="8" fill="var(--panel)" stroke="var(--accent)" strokeWidth="1.5" />
          <rect
            x="256"
            y="50"
            width="136"
            height="48"
            rx="6"
            fill="var(--gold)"
            opacity={0.04 + filamentGlow * 0.16}
          />
          <path
            d="M 262 74 L 274 74 L 282 59 L 294 89 L 306 59 L 318 89 L 330 59 L 342 89 L 354 59 L 364 74 L 382 74"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <PlusBadge x={382} y={58} tone="accent" />
        </InteractiveGroup>
        <text x="324" y="122" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--accent)" className="numeric">
          R = {resistance} Ω
        </text>

        {/* Bottom-left Load Indicator Lamp */}
        <circle cx="176" cy="198" r="18" fill="var(--gold)" opacity={0.08 + filamentGlow * 0.34} />
        <circle
          cx="176"
          cy="198"
          r="12"
          fill="var(--panel)"
          stroke="var(--gold)"
          strokeOpacity={0.4 + filamentGlow * 0.6}
          strokeWidth="2"
        />
        <circle cx="176" cy="198" r="4.5" fill="var(--gold)" opacity={0.28 + filamentGlow * 0.72} />
        <text x="176" y="230" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          BUS LOAD
        </text>

        {/* Bench Ammeter (bottom-right branch, x=304..380) */}
        <circle cx="342" cy="198" r="38" fill="var(--panel)" stroke="var(--line-strong)" strokeWidth="2" />
        <path
          d="M 314 188 A 30 30 0 0 1 370 188"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="342"
          y1="200"
          x2={needleX}
          y2={needleY}
          stroke="var(--gold)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="342" cy="200" r="3.5" fill="var(--gold)" />
        <text x="342" y="224" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="var(--ink)" className="numeric">
          {formatValue(current, 2)} A
        </text>
        <text x="342" y="252" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          AMMETER
        </text>

        {/* Animated charge packets */}
        {!reduced ? (
          <>
            {[0, 1, 2, 3].map((index) => (
              <circle key={index} r="3.75" fill="var(--gold)" opacity={1 - index * 0.16}>
                <animateMotion
                  begin={`${(duration / 4) * index}s`}
                  dur={`${duration}s`}
                  repeatCount="indefinite"
                  path={particlePath}
                />
              </circle>
            ))}
          </>
        ) : null}
      </svg>

      <StageToolbar tip="Click + on the supply or resistor (or use step controls), then run the model.">
        <button
          type="button"
          onClick={() => bumpParameter("voltage", -2, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −2 V
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("voltage", 2, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +2 V
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("resistance", -5, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −5 Ω
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("resistance", 5, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +5 Ω
        </button>
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Dilution — Calibrated 500 mL Beaker & Conserved Solute                     */
/* -------------------------------------------------------------------------- */

function DilutionStage({ parameters, specs = [], onParameterChange }: StageProps) {
  const reduced = usePrefersReducedMotion();
  const initialConcentration = parameters.initialConcentration ?? 1;
  const initialVolume = parameters.initialVolume ?? 50;
  const finalVolume = parameters.finalVolume ?? 250;

  const valid = finalVolume >= initialVolume && finalVolume > 0 && initialVolume > 0 && initialConcentration > 0;
  const concentration = valid ? calculateDilutedConcentration(initialConcentration, initialVolume, finalVolume) : 0;
  const soluteMillimoles = initialConcentration * initialVolume;

  const beakerBottom = 228;
  const beakerTop = 58;
  const beakerInnerH = beakerBottom - beakerTop;
  const fillRatio = Math.min(1, Math.max(0.04, finalVolume / 500));
  const liquidTop = beakerBottom - fillRatio * (beakerInnerH - 12);
  const liquidOpacity = Math.min(0.72, 0.14 + concentration * 0.34);

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Interactive beaker diluted from ${initialVolume} millilitres to ${finalVolume} millilitres. Final concentration ${formatValue(concentration, 3)} moles per litre.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          VIRTUAL VOLUMETRIC BENCH · C₁V₁ = C₂V₂
        </text>

        {/* Left stock & volume readout card */}
        <rect x="20" y="64" width="144" height="140" rx="10" fill="var(--panel)" stroke="var(--line-strong)" />
        <text x="32" y="84" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          STOCK & VOLUME
        </text>
        <text x="32" y="106" fontSize="11.5" fontWeight="600" fill="var(--ink)" className="numeric">
          C₁ = {formatValue(initialConcentration, 2)} mol/L
        </text>
        <text x="32" y="126" fontSize="11.5" fontWeight="600" fill="var(--ink)" className="numeric">
          V₁ = {formatValue(initialVolume, 0)} mL
        </text>
        <text x="32" y="146" fontSize="11.5" fontWeight="600" fill="var(--chemistry)" className="numeric">
          V₂ = {formatValue(finalVolume, 0)} mL
        </text>
        <line x1="32" y1="162" x2="152" y2="162" stroke="var(--line)" />
        <text x="32" y="180" fontSize="9.5" fill="var(--ink-faint)">
          Solute conserved
        </text>
        <text x="32" y="195" fontSize="10.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          n = {formatValue(soluteMillimoles, 1)} mmol
        </text>

        {/* Beaker clip path */}
        <defs>
          <clipPath id="beaker-liquid-clip">
            <path d="M 196 58 L 196 212 Q 196 230 214 230 L 326 230 Q 344 230 344 212 L 344 58 Z" />
          </clipPath>
        </defs>

        {/* Beaker glass body */}
        <path
          d="M 194 58 L 194 212 Q 194 232 214 232 L 326 232 Q 346 232 346 212 L 346 58"
          fill="var(--stage-glass-fill)"
          stroke="var(--line-strong)"
          strokeWidth="2"
        />

        {/* Interactive liquid + solvent add hotspot */}
        <InteractiveGroup
          label={`Add 25 millilitres of solvent. Currently ${finalVolume} millilitres.`}
          onActivate={() => bumpParameter("finalVolume", 25, parameters, specs, onParameterChange)}
        >
          <g clipPath="url(#beaker-liquid-clip)">
            <rect
              x="194"
              y={liquidTop}
              width="152"
              height={234 - liquidTop}
              fill="var(--chemistry)"
              opacity={liquidOpacity}
            />
            {!reduced ? (
              <path
                className="stage-wave"
                d={`M 188 ${liquidTop} q 19 -4 38 0 t 38 0 t 38 0 t 38 0 t 38 0`}
                fill="none"
                stroke="var(--chemistry)"
                strokeWidth="2"
              />
            ) : null}
            {/* Solute dots distributed through current liquid height */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
              const col = idx % 4;
              const row = Math.floor(idx / 4);
              const px = 218 + col * 34;
              const span = Math.max(18, 222 - liquidTop);
              const py = liquidTop + 12 + ((row + 0.5) / 2) * (span - 18);
              return (
                <circle
                  key={idx}
                  cx={px}
                  cy={Math.min(220, py)}
                  r="3.2"
                  fill="var(--ink)"
                  opacity="0.45"
                />
              );
            })}
            <rect x="194" y="58" width="152" height="174" fill="url(#glass-shine)" />
          </g>
          <line x1="196" y1={liquidTop} x2="344" y2={liquidTop} stroke="var(--chemistry)" strokeWidth="2" />
          <PlusBadge x={346} y={76} tone="chemistry" />
        </InteractiveGroup>

        {/* Beaker lip */}
        <line x1="184" y1="58" x2="356" y2="58" stroke="var(--line-strong)" strokeWidth="3" strokeLinecap="round" />

        {/* Calibrated 100–500 mL graduation marks matching fillRatio */}
        {[100, 200, 300, 400, 500].map((ml) => {
          const y = beakerBottom - (ml / 500) * (beakerInnerH - 12);
          return (
            <g key={ml}>
              <line x1="336" y1={y} x2="352" y2={y} stroke="var(--line-strong)" strokeWidth="1.5" />
              <text x="357" y={y + 3.5} fontSize="9.5" fill="var(--ink-faint)" className="numeric">
                {ml} mL
              </text>
            </g>
          );
        })}

        {/* Animated solvent droplets */}
        {!reduced ? (
          <g fill="var(--primary)" opacity="0.65">
            {[0, 1].map((index) => (
              <circle
                key={index}
                className="stage-drop"
                cx={252 + index * 36}
                cy={48}
                r="3"
                style={{ animationDelay: `${index * 0.75}s` }}
              />
            ))}
          </g>
        ) : null}

        {/* Right Final Concentration Card (no overlap with bottom tip!) */}
        <rect x="412" y="64" width="128" height="140" rx="10" fill="var(--panel)" stroke="var(--chemistry)" strokeOpacity="0.45" />
        <text x="424" y="84" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          FINAL CONC.
        </text>
        <text x="424" y="114" fontSize="21" fontWeight="700" fill="var(--chemistry)" className="numeric">
          {valid ? formatValue(concentration, 3) : "—"}
        </text>
        <text x="424" y="132" fontSize="11" fill="var(--ink-soft)" className="numeric">
          mol/L (C₂)
        </text>
        <line x1="424" y1="148" x2="528" y2="148" stroke="var(--line)" />
        <text x="424" y="168" fontSize="9.5" fill="var(--ink-faint)">
          Dilution factor
        </text>
        <text x="424" y="186" fontSize="13" fontWeight="600" fill="var(--ink)" className="numeric">
          {valid ? `${formatValue(finalVolume / initialVolume, 2)}×` : "Invalid V₂"}
        </text>
      </svg>

      <StageToolbar tip="Click + on the beaker (or step buttons) to change final volume V₂.">
        <button
          type="button"
          onClick={() => bumpParameter("finalVolume", -25, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −25 mL
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("finalVolume", 25, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +25 mL
        </button>
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Photosynthesis — Grow Lamp, Leaf Chamber & Limiting Factor Gauge           */
/* -------------------------------------------------------------------------- */

function PhotosynthesisStage({ parameters, specs = [], onParameterChange }: StageProps) {
  const reduced = usePrefersReducedMotion();
  const light = parameters.light ?? 400;
  const co2 = parameters.co2 ?? 400;

  const rate = relativeRate(light, co2);
  const limiter = limitingFactor(light, co2);
  const lightOpacity = 0.12 + (light / 2000) * 0.75;
  const bubbleCount = rate <= 0.5 ? 0 : Math.max(1, Math.round((rate / 100) * 8));

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Conceptual leaf photosynthesis chamber with light ${light} and CO2 ${co2} ppm. Modelled relative rate ${formatValue(rate, 1)} percent.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          CONCEPTUAL PHOTOSYNTHESIS CHAMBER · RELATIVE UNITS
        </text>

        {/* Overhead Grow Lamp & Beam Cone */}
        <InteractiveGroup
          label={`Increase light by 100 units. Currently ${light}.`}
          onActivate={() => bumpParameter("light", 100, parameters, specs, onParameterChange)}
        >
          <polygon
            points="100,66 144,66 252,190 124,190"
            fill="var(--gold)"
            opacity={lightOpacity * 0.25}
          />
          <rect x="20" y="46" width="142" height="58" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <circle cx="38" cy="75" r="8" fill="var(--gold)" opacity={0.25 + (light / 2000) * 0.75} />
          <text x="54" y="67" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            LIGHT (PPFD)
          </text>
          <text x="54" y="88" fontSize="14" fontWeight="700" fill="var(--gold)" className="numeric">
            {light}
          </text>
          <PlusBadge x={148} y={60} tone="gold" />
        </InteractiveGroup>

        {/* Leaf chamber & clipped botanical leaf */}
        <defs>
          <clipPath id="leaf-vein-clip">
            <path d="M 272 204 C 206 176 198 100 272 62 C 346 100 338 176 272 204 Z" />
          </clipPath>
        </defs>
        <rect x="184" y="46" width="194" height="176" rx="12" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.6" />

        <path
          d="M 272 204 C 206 176 198 100 272 62 C 346 100 338 176 272 204 Z"
          fill="var(--biology)"
          fillOpacity={0.14 + (rate / 100) * 0.24}
          stroke="var(--biology)"
          strokeWidth="2"
        />
        <g clipPath="url(#leaf-vein-clip)">
          <path d="M 272 204 L 272 64" stroke="var(--biology)" strokeWidth="2" />
          {[0, 1, 2, 3].map((index) => (
            <g key={index}>
              <path
                d={`M 272 ${96 + index * 24} Q 246 ${84 + index * 24} 224 ${76 + index * 24}`}
                fill="none"
                stroke="var(--biology)"
                strokeWidth="1.4"
                opacity="0.7"
              />
              <path
                d={`M 272 ${96 + index * 24} Q 298 ${84 + index * 24} 320 ${76 + index * 24}`}
                fill="none"
                stroke="var(--biology)"
                strokeWidth="1.4"
                opacity="0.7"
              />
            </g>
          ))}
        </g>

        {/* Rising O₂ bubbles proportional to rate */}
        {Array.from({ length: bubbleCount }, (_, index) => {
          const bx = 336 + (index % 2) * 18;
          const baseY = 192 - Math.floor(index / 2) * 26;
          return (
            <circle key={index} cx={bx} cy={baseY} r="4.5" fill="var(--primary)" opacity="0.65">
              {!reduced ? (
                <animate
                  attributeName="cy"
                  values={`${baseY};${baseY - 26};${baseY}`}
                  dur={`${2.6 + index * 0.25}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </circle>
          );
        })}

        {/* Right CO₂ control card */}
        <InteractiveGroup
          label={`Increase carbon dioxide by 100 ppm. Currently ${co2} ppm.`}
          onActivate={() => bumpParameter("co2", 100, parameters, specs, onParameterChange)}
        >
          <rect x="396" y="46" width="144" height="58" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="408" y="67" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            CO₂ SUPPLY
          </text>
          <text x="408" y="89" fontSize="14.5" fontWeight="700" fill="var(--accent)" className="numeric">
            {co2} ppm
          </text>
          <PlusBadge x={524} y={60} tone="accent" />
        </InteractiveGroup>

        {/* Right Output & Limiting Factor Card (clean separation, zero overlap) */}
        <rect x="396" y="120" width="144" height="102" rx="8" fill="var(--panel)" stroke="var(--biology)" strokeOpacity="0.45" />
        <text x="408" y="140" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          RELATIVE RATE
        </text>
        <text x="408" y="167" fontSize="20" fontWeight="700" fill="var(--biology)" className="numeric">
          {formatValue(rate, 1)}%
        </text>
        <rect x="408" y="178" width="120" height="7" rx="3.5" fill="var(--panel-strong)" />
        <rect
          x="408"
          y="178"
          width={Math.max(2, (rate / 100) * 120)}
          height="7"
          rx="3.5"
          fill="var(--biology)"
        />
        <text x="408" y="207" fontSize="9.5" fill="var(--ink-soft)">
          Limiter:{" "}
          <tspan fontWeight="600" fill="var(--ink)">
            {limiter === "light" ? "Light" : limiter === "carbon-dioxide" ? "CO₂" : "Co-limited"}
          </tspan>
        </text>

        <text x="281" y="246" textAnchor="middle" fontSize="10" fill="var(--ink-faint)">
          O₂ bubbles reflect conceptual modelled output (not empirical measurement)
        </text>
      </svg>

      <StageToolbar tip="Click + on Light or CO₂ (or step right) to test limiting factors and saturation.">
        <button
          type="button"
          onClick={() => bumpParameter("light", -100, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −100 Light
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("light", 100, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +100 Light
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("co2", -100, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −100 CO₂
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("co2", 100, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +100 CO₂
        </button>
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage Dispatcher                                                           */
/* -------------------------------------------------------------------------- */

export function ExperimentStage({
  subject,
  modelId,
  ...props
}: StageProps & { subject: "physics" | "chemistry" | "biology"; modelId?: string }) {
  switch (modelId) {
    case OHMS_LAW_MODEL_ID:
      return <OhmsLawStage {...props} />;
    case NEWTONS_SECOND_LAW_MODEL_ID:
      return <NewtonsLawStage {...props} />;
    case PROJECTILE_MOTION_MODEL_ID:
      return <ProjectileMotionStage {...props} />;
    case REFLECTION_MODEL_ID:
      return <ReflectionStage {...props} />;
    case DILUTION_MODEL_ID:
      return <DilutionStage {...props} />;
    case TITRATION_MODEL_ID:
      return <TitrationStage {...props} />;
    case REACTION_RATE_MODEL_ID:
      return <ReactionRateStage {...props} />;
    case ELECTROLYSIS_MODEL_ID:
      return <ElectrolysisStage {...props} />;
    case PHOTOSYNTHESIS_MODEL_ID:
      return <PhotosynthesisStage {...props} />;
    case OSMOSIS_MODEL_ID:
      return <OsmosisStage {...props} />;
    case HEART_CIRCULATION_MODEL_ID:
      return <HeartCirculationStage {...props} />;
    case GENETICS_MODEL_ID:
      return <GeneticsStage {...props} />;
    default:
      if (subject === "physics") return <OhmsLawStage {...props} />;
      if (subject === "chemistry") return <DilutionStage {...props} />;
      return <PhotosynthesisStage {...props} />;
  }
}
