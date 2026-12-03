"use client";

import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { formatValue } from "@/lib/utils";
import {
  calculateEquivalenceVolume,
  calculateTitrationPh,
  indicatorDescription,
} from "@/domain/experiments/chemistry/acid-base-titration";
import { calculateReactionOutcome } from "@/domain/experiments/chemistry/reaction-rate";
import {
  calculateCellCurrent,
  calculateDepositedMass,
  THRESHOLD_VOLTAGE,
} from "@/domain/experiments/chemistry/electrolysis";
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
/* Acid-Base Titration — Burette, Conical Flask & Indicator                   */
/* -------------------------------------------------------------------------- */

function titrationFlaskColor(ph: number): { fill: string; opacity: number } {
  if (ph < 8.2) return { fill: "var(--stage-indicator-acid)", opacity: 0.28 };
  if (ph < 9.6) return { fill: "var(--stage-indicator-endpoint)", opacity: 0.52 };
  return { fill: "var(--stage-indicator-base)", opacity: 0.72 };
}

export function TitrationStage({
  parameters,
  specs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const acidConc = parameters.acidConcentration ?? 0.1;
  const baseConc = parameters.baseConcentration ?? 0.1;
  const titrantVol = parameters.titrantVolume ?? 0;

  const ph = calculateTitrationPh(acidConc, baseConc, titrantVol);
  const eqVol = calculateEquivalenceVolume(acidConc, baseConc);
  const indicator = indicatorDescription(ph);
  const color = titrationFlaskColor(ph);

  const buretteFillRatio = Math.max(0.05, 1 - titrantVol / 60);
  const buretteTop = 44 + (1 - buretteFillRatio) * 76;
  const flaskLiquidTop = Math.max(176, 206 - (titrantVol / 60) * 28);
  const phMarkerX = 376 + (Math.min(14, Math.max(0, ph)) / 14) * 144;

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Virtual titration bench with ${formatValue(titrantVol, 1)} millilitres of base added. Live pH is ${formatValue(ph, 2)}, indicator state is ${indicator}. Equivalence volume is ${formatValue(eqVol, 1)} millilitres.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          VIRTUAL TITRATION · Veq = {formatValue(eqVol, 1)} mL · pH = {formatValue(ph, 2)}
        </text>

        {/* Left analyte parameters card */}
        <rect x="20" y="128" width="142" height="74" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
        <text x="32" y="146" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          SOLUTIONS
        </text>
        <text x="32" y="166" fontSize="11.5" fontWeight="600" fill="var(--ink)" className="numeric">
          Cₐ = {formatValue(acidConc, 2)} mol/L
        </text>
        <text x="32" y="183" fontSize="11.5" fontWeight="600" fill="var(--ink)" className="numeric">
          Cb = {formatValue(baseConc, 2)} mol/L
        </text>
        <text x="32" y="197" fontSize="9.5" fill="var(--ink-faint)">
          25.0 mL analyte
        </text>

        {/* Lab stand */}
        <line x1="194" y1="38" x2="194" y2="236" stroke="var(--line-strong)" strokeWidth="4" strokeLinecap="round" />
        <line x1="168" y1="236" x2="352" y2="236" stroke="var(--line-strong)" strokeWidth="4" strokeLinecap="round" />
        <line x1="194" y1="64" x2="262" y2="64" stroke="var(--line-strong)" strokeWidth="3" />
        <rect x="256" y="58" width="12" height="12" rx="2" fill="var(--panel-strong)" stroke="var(--line-strong)" />

        {/* Graduated Burette */}
        <InteractiveGroup
          label={`Add 2 millilitres of base titrant from burette. Currently ${formatValue(titrantVol, 1)} millilitres.`}
          onActivate={() => bumpParameter("titrantVolume", 2, parameters, specs, onParameterChange)}
        >
          <rect x="268" y="40" width="24" height="90" rx="4" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.6" />
          <rect
            x="270"
            y={buretteTop}
            width="20"
            height={128 - buretteTop}
            rx="2"
            fill="var(--primary)"
            opacity="0.38"
          />
          <rect x="268" y="40" width="24" height="90" rx="4" fill="url(#glass-shine)" />
          <polygon points="276,130 284,130 281,144 279,144" fill="var(--line-strong)" />
          <rect x="264" y="126" width="32" height="5" rx="2" fill="var(--gold)" />
          {[52, 68, 84, 100, 116].map((y) => (
            <line key={y} x1="270" y1={y} x2="278" y2={y} stroke="var(--ink-faint)" strokeWidth="1" />
          ))}
          <PlusBadge x={310} y={70} />
        </InteractiveGroup>

        {/* Animated droplet when titrant > 0 */}
        {!reduced && titrantVol > 0 ? (
          <circle cx="280" cy="148" r="3" fill="var(--primary)" opacity="0.85" className="stage-drop" />
        ) : null}

        {/* Conical Flask (Erlenmeyer) */}
        <defs>
          <clipPath id="titration-flask-clip">
            <path d="M 264 156 L 296 156 L 328 220 Q 332 232 318 232 L 242 232 Q 228 232 232 220 Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#titration-flask-clip)">
          <rect
            x="226"
            y={flaskLiquidTop}
            width="108"
            height={234 - flaskLiquidTop}
            fill={color.fill}
            opacity={color.opacity}
          />
          {!reduced ? (
            <path
              className="stage-wave"
              d={`M 222 ${flaskLiquidTop} q 18 -4 36 0 t 36 0 t 36 0`}
              fill="none"
              stroke={color.fill}
              strokeWidth="2"
            />
          ) : null}
          <rect x="226" y="156" width="108" height="78" fill="url(#glass-shine)" />
        </g>
        <path
          d="M 264 156 L 296 156 L 328 220 Q 332 232 318 232 L 242 232 Q 228 232 232 220 Z"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Digital Benchtop pH Meter Card */}
        <rect x="364" y="64" width="174" height="138" rx="10" fill="var(--panel)" stroke="var(--line-strong)" />
        <text x="378" y="84" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          LIVE pH METER
        </text>
        <text
          x="378"
          y="116"
          fontSize="26"
          fontWeight="700"
          fill={ph >= 8.2 ? "var(--stage-indicator-base)" : "var(--primary)"}
          className="numeric"
        >
          {formatValue(ph, 2)}
        </text>
        <text x="378" y="137" fontSize="10.5" fontWeight="500" fill="var(--ink-soft)">
          {ph < 8.2 ? "Colourless (acidic)" : ph < 10 ? "Pale pink (endpoint)" : "Magenta (basic)"}
        </text>
        <text x="378" y="156" fontSize="10.5" fill="var(--ink-faint)" className="numeric">
          Vb added: {formatValue(titrantVol, 1)} mL
        </text>

        {/* pH 0–14 scale bar */}
        <rect x="376" y="172" width="144" height="7" rx="3.5" fill="var(--panel-strong)" stroke="var(--line)" />
        <rect x="376" y="172" width="84" height="7" rx="3.5" fill="var(--stage-indicator-acid)" opacity="0.45" />
        <rect x="460" y="172" width="60" height="7" rx="3.5" fill="var(--stage-indicator-base)" opacity="0.55" />
        <circle cx={phMarkerX} cy="175.5" r="5" fill="var(--ink)" stroke="var(--panel)" strokeWidth="1.5" />
        <text x="376" y="193" fontSize="9" fill="var(--ink-faint)" className="numeric">0</text>
        <text x="448" y="193" textAnchor="middle" fontSize="9" fill="var(--ink-faint)" className="numeric">7</text>
        <text x="520" y="193" textAnchor="end" fontSize="9" fill="var(--ink-faint)" className="numeric">14</text>
      </svg>

      <StageToolbar tip="Click + on the burette to add 2 mL titrant, or use fine step controls.">
        <button
          type="button"
          onClick={() => bumpParameter("titrantVolume", -1, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −1 mL
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("titrantVolume", 1, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +1 mL
        </button>
        {eqVol <= 60 ? (
          <button
            type="button"
            onClick={() => onParameterChange?.("titrantVolume", Number(eqVol.toFixed(1)))}
            className="rounded-md border border-chemistry/35 bg-chemistry/10 px-2.5 py-1 text-xs font-medium text-chemistry hover:bg-chemistry/20"
          >
            Jump to equivalence ({formatValue(eqVol, 1)} mL)
          </button>
        ) : null}
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reaction Rate — Collision Vessel & Product Formation                       */
/* -------------------------------------------------------------------------- */

const PARTICLE_SEEDS = [
  { x: 205, y: 92, dx: 24, dy: -16 },
  { x: 245, y: 120, dx: -20, dy: 22 },
  { x: 285, y: 88, dx: 18, dy: 26 },
  { x: 325, y: 132, dx: -26, dy: -18 },
  { x: 356, y: 98, dx: -16, dy: 24 },
  { x: 222, y: 158, dx: 26, dy: -22 },
  { x: 268, y: 164, dx: 14, dy: -28 },
  { x: 312, y: 172, dx: -22, dy: -20 },
  { x: 348, y: 156, dx: -18, dy: 18 },
  { x: 290, y: 128, dx: 22, dy: 16 },
  { x: 240, y: 82, dx: 20, dy: 24 },
  { x: 336, y: 78, dx: -20, dy: 22 },
  { x: 214, y: 126, dx: 28, dy: 12 },
  { x: 360, y: 128, dx: -26, dy: -12 },
  { x: 260, y: 190, dx: 18, dy: -24 },
  { x: 318, y: 192, dx: -16, dy: -26 },
];

export function ReactionRateStage({
  parameters,
  specs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const temperature = parameters.temperature ?? 25;
  const concentration = parameters.concentration ?? 1.0;
  const duration = parameters.duration ?? 20;

  const outcome = calculateReactionOutcome(temperature, concentration, duration);
  const activeCount = Math.max(4, Math.min(16, Math.round((concentration / 2.0) * 16)));
  const productCount = Math.round((outcome.conversionPercent / 100) * activeCount);
  const heatRatio = (temperature - 10) / 70;
  const particleDur = Math.max(0.7, 3.0 - heatRatio * 2.1);
  const thermFillH = 18 + heatRatio * 52;

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Conceptual reaction vessel at ${temperature} degrees Celsius, ${formatValue(concentration, 1)} moles per litre, ${duration} seconds. ${formatValue(outcome.conversionPercent, 1)} percent converted to product.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          CONCEPTUAL COLLISION VESSEL · INITIAL RATE {formatValue(outcome.initialRate, 3)} mol/(L·s)
        </text>

        {/* Temperature interactive card + thermometer bar */}
        <InteractiveGroup
          label={`Increase temperature by 10 degrees Celsius. Currently ${temperature} degrees Celsius.`}
          onActivate={() => bumpParameter("temperature", 10, parameters, specs, onParameterChange)}
        >
          <rect x="20" y="54" width="142" height="62" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <rect x="30" y="64" width="8" height="42" rx="4" fill="var(--panel-strong)" stroke="var(--line)" />
          <rect
            x="31.5"
            y={104 - thermFillH * 0.52}
            width="5"
            height={thermFillH * 0.52}
            rx="2.5"
            fill={heatRatio > 0.5 ? "var(--negative)" : "var(--gold)"}
          />
          <text x="48" y="75" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            TEMPERATURE
          </text>
          <text x="48" y="99" fontSize="16" fontWeight="700" fill="var(--gold)" className="numeric">
            {temperature} °C
          </text>
          <PlusBadge x={148} y={68} tone="gold" />
        </InteractiveGroup>

        {/* Concentration interactive card */}
        <InteractiveGroup
          label={`Increase reactant concentration by 0.2 moles per litre. Currently ${formatValue(concentration, 1)} mol/L.`}
          onActivate={() => bumpParameter("concentration", 0.2, parameters, specs, onParameterChange)}
        >
          <rect x="20" y="132" width="142" height="62" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="32" y="153" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            REACTANT [A]₀
          </text>
          <text x="32" y="177" fontSize="16" fontWeight="700" fill="var(--chemistry)" className="numeric">
            {formatValue(concentration, 1)} mol/L
          </text>
          <PlusBadge x={148} y={146} tone="chemistry" />
        </InteractiveGroup>

        {/* Reaction vessel + glass reflection */}
        <rect x="180" y="48" width="204" height="172" rx="12" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="2" />
        <rect x="180" y="48" width="204" height="172" rx="12" fill="url(#glass-shine)" />

        {/* Thermal heater base */}
        <rect
          x="194"
          y="224"
          width="176"
          height="11"
          rx="5"
          fill={heatRatio > 0.5 ? "var(--negative)" : "var(--gold)"}
          opacity={0.28 + heatRatio * 0.65}
        />
        <text x="282" y="250" textAnchor="middle" fontSize="9.5" fill="var(--ink-faint)" className="numeric">
          HOTPLATE · t = {duration} s
        </text>

        {/* Simulated reactant & product particles */}
        {PARTICLE_SEEDS.slice(0, activeCount).map((seed, idx) => {
          const isProduct = idx < productCount;
          return (
            <g key={idx}>
              {isProduct ? (
                <polygon
                  points={`${seed.x},${seed.y - 6} ${seed.x + 6},${seed.y} ${seed.x},${seed.y + 6} ${seed.x - 6},${seed.y}`}
                  fill="var(--positive)"
                  opacity="0.92"
                >
                  {!reduced ? (
                    <animateTransform
                      attributeName="transform"
                      type="translate"
                      values={`0 0; ${seed.dx} ${seed.dy}; 0 0`}
                      dur={`${particleDur + (idx % 3) * 0.25}s`}
                      repeatCount="indefinite"
                    />
                  ) : null}
                </polygon>
              ) : (
                <circle cx={seed.x} cy={seed.y} r="5" fill="var(--chemistry)" opacity="0.9">
                  {!reduced ? (
                    <animateTransform
                      attributeName="transform"
                      type="translate"
                      values={`0 0; ${seed.dx} ${seed.dy}; 0 0`}
                      dur={`${particleDur + (idx % 3) * 0.2}s`}
                      repeatCount="indefinite"
                    />
                  ) : null}
                </circle>
              )}
            </g>
          );
        })}

        {/* Collision highlight ring */}
        {!reduced && outcome.initialRate > 0.04 ? (
          <circle cx="282" cy="134" r="14" fill="none" stroke="var(--gold)" strokeWidth="1.5" className="stage-pulse" />
        ) : null}

        {/* Product readout panel */}
        <rect x="402" y="54" width="138" height="140" rx="10" fill="var(--panel)" stroke="var(--line-strong)" />
        <text x="414" y="75" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          PRODUCT FORMED
        </text>
        <text x="414" y="101" fontSize="18" fontWeight="700" fill="var(--positive)" className="numeric">
          {formatValue(outcome.productFormed, 2)} M
        </text>
        <text x="414" y="121" fontSize="11" fill="var(--ink-soft)" className="numeric">
          {formatValue(outcome.conversionPercent, 0)}% converted
        </text>
        <line x1="414" y1="134" x2="526" y2="134" stroke="var(--line)" />
        <circle cx="422" cy="152" r="4" fill="var(--chemistry)" />
        <text x="433" y="156" fontSize="10" fill="var(--ink-soft)">
          Reactant ({activeCount - productCount})
        </text>
        <polygon points="422,168 426,172 422,176 418,172" fill="var(--positive)" />
        <text x="433" y="176" fontSize="10" fill="var(--ink-soft)">
          Product ({productCount})
        </text>
      </svg>

      <StageToolbar tip="Click + on Temperature or [A]₀ (or step below) to compare collision kinetics.">
        <button
          type="button"
          onClick={() => bumpParameter("temperature", -10, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −10 °C
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("temperature", 10, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +10 °C
        </button>
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Electrolysis — Aqueous CuSO₄ Cell & Faraday Deposition                     */
/* -------------------------------------------------------------------------- */

export function ElectrolysisStage({
  parameters,
  specs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const voltage = parameters.voltage ?? 6.0;
  const concentration = parameters.concentration ?? 1.0;
  const duration = parameters.duration ?? 300;

  const current = calculateCellCurrent(voltage, concentration);
  const mass = calculateDepositedMass(current, duration);
  const active = current > 0;
  const depositThickness = Math.min(11, mass * 12);
  const ionDur = Math.max(1.2, Math.min(4.5, 4.0 / Math.max(current, 0.35)));

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Virtual copper sulfate electrolysis cell at ${formatValue(voltage, 1)} volts, ${formatValue(concentration, 1)} molar, for ${duration} seconds. Cell current ${formatValue(current, 2)} amps, deposited copper ${formatValue(mass, 3)} grams.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          {active
            ? `CuSO₄(aq) CELL · I = ${formatValue(current, 2)} A · Cu DEPOSITED = ${formatValue(mass, 3)} g`
            : `BELOW ${formatValue(THRESHOLD_VOLTAGE, 2)} V THRESHOLD · NO DEPOSITION (I = 0.00 A)`}
        </text>

        {/* Benchtop DC Power Supply (non-overlapping badge inside card) */}
        <InteractiveGroup
          label={`Increase applied voltage by 1 volt. Currently ${formatValue(voltage, 1)} volts.`}
          onActivate={() => bumpParameter("voltage", 1, parameters, specs, onParameterChange)}
        >
          <rect x="206" y="38" width="148" height="34" rx="8" fill="var(--panel)" stroke="var(--gold)" strokeWidth="1.5" />
          <text x="220" y="59" fontSize="12" fontWeight="700" fill="var(--gold)" className="numeric">
            DC {formatValue(voltage, 1)} V
          </text>
          <PlusBadge x={338} y={55} tone="gold" />
        </InteractiveGroup>

        {/* Lead wires to electrodes */}
        <path d="M 206 55 L 184 55 L 184 102" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" />
        <path d="M 354 55 L 376 55 L 376 102" fill="none" stroke="var(--primary)" strokeWidth="2.25" strokeLinecap="round" />

        {/* Half-reaction legend (left) */}
        <rect x="20" y="106" width="112" height="106" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
        <text x="30" y="126" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          HALF-REACTIONS
        </text>
        <text x="30" y="146" fontSize="10" fontWeight="600" fill="var(--accent)">
          Anode (+):
        </text>
        <text x="30" y="160" fontSize="10" fill="var(--ink-soft)" className="numeric">
          2H₂O → O₂ + 4H⁺
        </text>
        <text x="30" y="180" fontSize="10" fontWeight="600" fill="var(--primary)">
          Cathode (−):
        </text>
        <text x="30" y="194" fontSize="10" fill="var(--ink-soft)" className="numeric">
          Cu²⁺ + 2e⁻ → Cu
        </text>

        {/* Electrolyte Cell Container */}
        <rect x="148" y="96" width="264" height="140" rx="10" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="2" />
        <rect
          x="152"
          y="124"
          width="256"
          height="108"
          rx="8"
          fill="var(--stage-electrolyte)"
          opacity={0.14 + (concentration / 2.0) * 0.24}
        />
        <rect x="148" y="96" width="264" height="140" rx="10" fill="url(#glass-shine)" />

        {/* Anode (+) left */}
        <rect x="174" y="102" width="20" height="114" rx="4" fill="var(--panel-strong)" stroke="var(--accent)" strokeWidth="1.8" />
        <text x="184" y="90" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--accent)">
          ANODE (+)
        </text>

        {/* Cathode (−) right + Copper plating layer */}
        <rect x="366" y="102" width="20" height="114" rx="4" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="1.8" />
        {depositThickness > 0 ? (
          <rect
            x={366 - depositThickness}
            y="130"
            width={depositThickness + 2}
            height="84"
            rx="2"
            fill="var(--stage-copper)"
            opacity="0.92"
          />
        ) : null}
        <text x="376" y="90" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--primary)">
          CATHODE (−)
        </text>

        {/* Migrating Cu²⁺ ions on non-intersecting swimlanes */}
        {[0, 1, 2].map((idx) => {
          const laneY = 135 + idx * 43;
          return (
            <g key={`cu-${idx}`} transform={`translate(${228 + idx * 36}, ${laneY})`}>
              {active && !reduced ? (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={`220 ${laneY}; 342 ${laneY}`}
                  begin={`${(ionDur / 3) * idx}s`}
                  dur={`${ionDur}s`}
                  repeatCount="indefinite"
                />
              ) : null}
              <circle cx="0" cy="0" r="10" fill="var(--stage-electrolyte)" opacity="0.92" />
              <text x="0" y="3" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="var(--primary-ink)">
                Cu²⁺
              </text>
            </g>
          );
        })}

        {/* Migrating SO₄²⁻ ions on separate intermediate swimlanes */}
        {[0, 1].map((idx) => {
          const laneY = 156.5 + idx * 43;
          return (
            <g key={`so4-${idx}`} transform={`translate(${324 - idx * 36}, ${laneY})`}>
              {active && !reduced ? (
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values={`340 ${laneY}; 220 ${laneY}`}
                  begin={`${(ionDur / 2) * idx}s`}
                  dur={`${ionDur}s`}
                  repeatCount="indefinite"
                />
              ) : null}
              <circle cx="0" cy="0" r="9" fill="var(--accent)" opacity="0.88" />
              <text x="0" y="3" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="var(--accent-ink)">
                SO₄²⁻
              </text>
            </g>
          );
        })}

        {/* O₂ bubbles at anode when active */}
        {active && !reduced
          ? [0, 1, 2].map((idx) => (
              <circle
                key={`o2-${idx}`}
                cx={200 + (idx % 2) * 6}
                cy={190}
                r="3"
                fill="var(--ink)"
                opacity="0.55"
              >
                <animate
                  attributeName="cy"
                  values="196;128"
                  begin={`${idx * 0.5}s`}
                  dur="1.6s"
                  repeatCount="indefinite"
                />
              </circle>
            ))
          : null}

        {/* Duration + Concentration right panel (plus badge cleanly inside) */}
        <InteractiveGroup
          label={`Increase simulation duration by 60 seconds. Currently ${duration} seconds.`}
          onActivate={() => bumpParameter("duration", 60, parameters, specs, onParameterChange)}
        >
          <rect x="428" y="106" width="114" height="106" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="440" y="126" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            DURATION
          </text>
          <text x="440" y="149" fontSize="16" fontWeight="700" fill="var(--primary)" className="numeric">
            {duration} s
          </text>
          <PlusBadge x={526} y={134} />
          <line x1="440" y1="164" x2="530" y2="164" stroke="var(--line)" />
          <text x="440" y="182" fontSize="9.5" fill="var(--ink-faint)">
            [CuSO₄]
          </text>
          <text x="440" y="198" fontSize="12" fontWeight="600" fill="var(--ink-soft)" className="numeric">
            {formatValue(concentration, 1)} mol/L
          </text>
        </InteractiveGroup>
      </svg>

      <StageToolbar tip="Click + on DC voltage or Duration to compare Faraday deposition m = MIt / (nF).">
        <button
          type="button"
          onClick={() => bumpParameter("voltage", -1, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −1 V
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("voltage", 1, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +1 V
        </button>
      </StageToolbar>
    </div>
  );
}
