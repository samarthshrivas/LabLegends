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
  StageGrid,
  StageTip,
  type StageProps,
} from "./shared";

/* -------------------------------------------------------------------------- */
/* Acid-Base Titration — Burette, Conical Flask & Indicator                   */
/* -------------------------------------------------------------------------- */

function titrationFlaskColor(ph: number): { fill: string; opacity: number } {
  if (ph < 8.2) return { fill: "#93c5fd", opacity: 0.24 };
  if (ph < 9.6) return { fill: "#f472b6", opacity: 0.48 };
  return { fill: "#db2777", opacity: 0.68 };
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
  const buretteTop = 40 + (1 - buretteFillRatio) * 68;
  const flaskLiquidTop = Math.max(162, 188 - (titrantVol / 60) * 24);

  return (
    <div className="space-y-3">
      <svg
        viewBox="0 0 520 250"
        role="img"
        aria-label={`Virtual titration bench with ${formatValue(titrantVol, 1)} millilitres of base added. Live pH is ${formatValue(ph, 2)}, indicator state is ${indicator}. Equivalence volume is ${formatValue(eqVol, 1)} millilitres.`}
        className="h-auto w-full"
      >
        <StageGrid />

        <text x="260" y="19" textAnchor="middle" fontSize="11" fill="var(--ink-faint)" className="numeric">
          VIRTUAL TITRATION · V_eq = {formatValue(eqVol, 1)} mL · pH = {formatValue(ph, 2)}
        </text>

        {/* Lab stand */}
        <line x1="176" y1="34" x2="176" y2="218" stroke="var(--line-strong)" strokeWidth="4" strokeLinecap="round" />
        <line x1="150" y1="218" x2="338" y2="218" stroke="var(--line-strong)" strokeWidth="4" strokeLinecap="round" />
        <line x1="176" y1="58" x2="246" y2="58" stroke="var(--line-strong)" strokeWidth="3" />

        {/* Graduated Burette */}
        <InteractiveGroup
          label={`Add 2 millilitres of base titrant from burette. Currently ${formatValue(titrantVol, 1)} millilitres.`}
          onActivate={() => bumpParameter("titrantVolume", 2, parameters, specs, onParameterChange)}
        >
          <rect x="248" y="34" width="24" height="84" rx="4" fill="var(--panel-soft)" stroke="var(--line-strong)" strokeWidth="1.8" />
          <rect
            x="250"
            y={buretteTop}
            width="20"
            height={116 - buretteTop}
            rx="2"
            fill="var(--primary)"
            opacity="0.35"
          />
          <polygon points="256,118 264,118 261,132 259,132" fill="var(--line-strong)" />
          {/* Stopcock */}
          <rect x="245" y="114" width="30" height="5" rx="2" fill="var(--gold)" />
          {[46, 62, 78, 94].map((y) => (
            <line key={y} x1="250" y1={y} x2="257" y2={y} stroke="var(--ink-faint)" strokeWidth="1" />
          ))}
          <PlusBadge x={288} y={64} />
        </InteractiveGroup>

        {/* Animated droplet when titrant > 0 */}
        {!reduced && titrantVol > 0 ? (
          <circle cx="260" cy="136" r="3" fill="var(--primary)" opacity="0.8" className="stage-drop" />
        ) : null}

        {/* Conical Flask (Erlenmeyer) */}
        <defs>
          <clipPath id="titration-flask-clip">
            <path d="M 244 140 L 276 140 L 306 202 Q 310 214 296 214 L 224 214 Q 210 214 214 202 Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#titration-flask-clip)">
          <rect
            x="208"
            y={flaskLiquidTop}
            width="104"
            height={216 - flaskLiquidTop}
            fill={color.fill}
            opacity={color.opacity}
          />
          {!reduced ? (
            <path
              className="stage-wave"
              d={`M 205 ${flaskLiquidTop} q 18 -4 36 0 t 36 0 t 36 0`}
              fill="none"
              stroke={color.fill}
              strokeWidth="2"
            />
          ) : null}
        </g>
        <path
          d="M 244 140 L 276 140 L 306 202 Q 310 214 296 214 L 224 214 Q 210 214 214 202 Z"
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Digital pH Meter Card */}
        <rect x="348" y="64" width="152" height="106" rx="12" fill="var(--panel-soft)" stroke="var(--line-strong)" />
        <text x="364" y="84" fontSize="10" fill="var(--ink-faint)">
          LIVE pH METER
        </text>
        <text x="364" y="114" fontSize="24" fontWeight="700" fill={ph >= 8.2 ? "var(--chemistry)" : "var(--primary)"} className="numeric">
          {formatValue(ph, 2)}
        </text>
        <text x="364" y="135" fontSize="10" fill="var(--ink-soft)">
          {ph < 8.2 ? "Colourless (acidic)" : ph < 10 ? "Pale pink (endpoint)" : "Magenta (basic)"}
        </text>
        <text x="364" y="154" fontSize="10" fill="var(--ink-faint)" className="numeric">
          Added: {formatValue(titrantVol, 1)} mL
        </text>

        {/* Left label */}
        <text x="26" y="132" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
          Cₐ = {formatValue(acidConc, 2)} mol/L
        </text>
        <text x="26" y="150" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
          C_b = {formatValue(baseConc, 2)} mol/L
        </text>
        <text x="26" y="168" fontSize="10" fill="var(--ink-faint)">
          25.0 mL analyte
        </text>

        <StageTip text="Tip: click + on the burette to add 2 mL titrant, or use the fine controls below." />
      </svg>

      <div className="flex flex-wrap items-center gap-2 px-1">
        <button
          type="button"
          onClick={() => bumpParameter("titrantVolume", -1, parameters, specs, onParameterChange)}
          className="rounded-full border border-line bg-panel-soft px-3 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −1 mL
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("titrantVolume", 1, parameters, specs, onParameterChange)}
          className="rounded-full border border-line bg-panel-soft px-3 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +1 mL
        </button>
        {eqVol <= 60 ? (
          <button
            type="button"
            onClick={() => onParameterChange?.("titrantVolume", Number(eqVol.toFixed(1)))}
            className="rounded-full border border-chemistry/40 bg-chemistry/10 px-3 py-1 text-xs font-medium text-chemistry hover:bg-chemistry/20"
          >
            Jump to equivalence ({formatValue(eqVol, 1)} mL)
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reaction Rate — Collision Vessel & Product Formation                       */
/* -------------------------------------------------------------------------- */

const PARTICLE_SEEDS = [
  { x: 175, y: 92, dx: 24, dy: -16 },
  { x: 215, y: 120, dx: -20, dy: 22 },
  { x: 255, y: 88, dx: 18, dy: 26 },
  { x: 295, y: 132, dx: -26, dy: -18 },
  { x: 332, y: 98, dx: -16, dy: 24 },
  { x: 192, y: 158, dx: 26, dy: -22 },
  { x: 238, y: 164, dx: 14, dy: -28 },
  { x: 282, y: 172, dx: -22, dy: -20 },
  { x: 324, y: 156, dx: -18, dy: 18 },
  { x: 260, y: 128, dx: 22, dy: 16 },
  { x: 210, y: 82, dx: 20, dy: 24 },
  { x: 310, y: 78, dx: -20, dy: 22 },
  { x: 184, y: 126, dx: 28, dy: 12 },
  { x: 340, y: 128, dx: -26, dy: -12 },
  { x: 230, y: 190, dx: 18, dy: -24 },
  { x: 292, y: 192, dx: -16, dy: -26 },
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

  return (
    <svg
      viewBox="0 0 520 250"
      role="img"
      aria-label={`Conceptual reaction vessel at ${temperature} degrees Celsius, ${formatValue(concentration, 1)} moles per litre, ${duration} seconds. ${formatValue(outcome.conversionPercent, 1)} percent converted to product.`}
      className="h-auto w-full"
    >
      <StageGrid />

      <text x="260" y="19" textAnchor="middle" fontSize="11" fill="var(--ink-faint)" className="numeric">
        CONCEPTUAL COLLISION VESSEL · INITIAL RATE {formatValue(outcome.initialRate, 3)} mol/(L·s)
      </text>

      {/* Reaction vessel */}
      <rect x="152" y="48" width="216" height="162" rx="16" fill="var(--panel-soft)" stroke="var(--line-strong)" strokeWidth="2.2" />

      {/* Thermal heater base */}
      <rect
        x="164"
        y="214"
        width="192"
        height="10"
        rx="5"
        fill={heatRatio > 0.5 ? "var(--negative)" : "var(--gold)"}
        opacity={0.25 + heatRatio * 0.65}
      />

      {/* Simulated reactant & product particles */}
      {PARTICLE_SEEDS.slice(0, activeCount).map((seed, idx) => {
        const isProduct = idx < productCount;
        return (
          <g key={idx}>
            {isProduct ? (
              <polygon
                points={`${seed.x},${seed.y - 6} ${seed.x + 6},${seed.y} ${seed.x},${seed.y + 6} ${seed.x - 6},${seed.y}`}
                fill="var(--positive)"
                opacity="0.9"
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
              <circle cx={seed.x} cy={seed.y} r="5" fill="var(--chemistry)" opacity="0.88">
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
        <circle cx="260" cy="128" r="14" fill="none" stroke="var(--gold)" strokeWidth="1.5" className="stage-pulse" />
      ) : null}

      {/* Temperature hotspot */}
      <InteractiveGroup
        label={`Increase temperature by 10 degrees Celsius. Currently ${temperature} degrees Celsius.`}
        onActivate={() => bumpParameter("temperature", 10, parameters, specs, onParameterChange)}
      >
        <rect x="18" y="64" width="114" height="52" rx="10" fill="var(--panel-soft)" stroke="var(--line-strong)" />
        <text x="30" y="84" fontSize="10" fill="var(--ink-faint)">
          TEMPERATURE
        </text>
        <text x="30" y="104" fontSize="15" fontWeight="600" fill="var(--gold)" className="numeric">
          {temperature} °C
        </text>
        <PlusBadge x={132} y={70} />
      </InteractiveGroup>

      {/* Concentration hotspot */}
      <InteractiveGroup
        label={`Increase reactant concentration by 0.2 moles per litre. Currently ${formatValue(concentration, 1)} mol/L.`}
        onActivate={() => bumpParameter("concentration", 0.2, parameters, specs, onParameterChange)}
      >
        <rect x="18" y="132" width="114" height="52" rx="10" fill="var(--panel-soft)" stroke="var(--line-strong)" />
        <text x="30" y="152" fontSize="10" fill="var(--ink-faint)">
          REACTANT [A]₀
        </text>
        <text x="30" y="172" fontSize="15" fontWeight="600" fill="var(--chemistry)" className="numeric">
          {formatValue(concentration, 1)} M
        </text>
        <PlusBadge x={132} y={138} />
      </InteractiveGroup>

      {/* Product counter panel */}
      <rect x="384" y="64" width="120" height="120" rx="12" fill="var(--panel-soft)" stroke="var(--line-strong)" />
      <text x="396" y="84" fontSize="10" fill="var(--ink-faint)">
        PRODUCT FORMED
      </text>
      <text x="396" y="108" fontSize="17" fontWeight="700" fill="var(--positive)" className="numeric">
        {formatValue(outcome.productFormed, 2)} M
      </text>
      <text x="396" y="128" fontSize="11" fill="var(--ink-soft)" className="numeric">
        {formatValue(outcome.conversionPercent, 0)}% converted
      </text>
      <circle cx="402" cy="148" r="4" fill="var(--chemistry)" />
      <text x="412" y="152" fontSize="10" fill="var(--ink-faint)">
        Reactant ({activeCount - productCount})
      </text>
      <polygon points="402,162 406,166 402,170 398,166" fill="var(--positive)" />
      <text x="412" y="170" fontSize="10" fill="var(--ink-faint)">
        Product ({productCount})
      </text>

      <StageTip text="Tip: click + on Temperature or Concentration, then run to compare reaction kinetics." />
    </svg>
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
  const depositThickness = Math.min(10, mass * 12);
  const ionDur = Math.max(1.1, Math.min(4.5, 4.0 / Math.max(current, 0.35)));

  return (
    <svg
      viewBox="0 0 520 250"
      role="img"
      aria-label={`Virtual copper sulfate electrolysis cell at ${formatValue(voltage, 1)} volts, ${formatValue(concentration, 1)} molar, for ${duration} seconds. Cell current ${formatValue(current, 2)} amps, deposited copper ${formatValue(mass, 3)} grams.`}
      className="h-auto w-full"
    >
      <StageGrid />

      <text x="260" y="19" textAnchor="middle" fontSize="11" fill="var(--ink-faint)" className="numeric">
        {active
          ? `VIRTUAL CuSO₄ CELL · I = ${formatValue(current, 2)} A · Cu DEPOSITED = ${formatValue(mass, 3)} g`
          : `BELOW ${formatValue(THRESHOLD_VOLTAGE, 2)} V THRESHOLD · NO DEPOSITION (I = 0.00 A)`}
      </text>

      {/* DC Battery & Wires */}
      <InteractiveGroup
        label={`Increase applied voltage by 1 volt. Currently ${formatValue(voltage, 1)} volts.`}
        onActivate={() => bumpParameter("voltage", 1, parameters, specs, onParameterChange)}
      >
        <rect x="214" y="30" width="92" height="30" rx="8" fill="var(--panel-strong)" stroke="var(--gold)" strokeWidth="1.8" />
        <text x="260" y="49" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--gold)" className="numeric">
          DC {formatValue(voltage, 1)} V
        </text>
        <PlusBadge x={316} y={45} />
      </InteractiveGroup>

      <path d="M 214 45 L 184 45 L 184 90" fill="none" stroke="var(--accent)" strokeWidth="2.2" />
      <path d="M 306 45 L 336 45 L 336 90" fill="none" stroke="var(--primary)" strokeWidth="2.2" />

      {/* Electrolyte container */}
      <rect x="132" y="88" width="256" height="124" rx="14" fill="var(--panel-soft)" stroke="var(--line-strong)" strokeWidth="2.2" />
      <rect
        x="136"
        y="112"
        width="248"
        height="96"
        rx="10"
        fill="#38bdf8"
        opacity={0.12 + (concentration / 2.0) * 0.25}
      />

      {/* Anode (+) left */}
      <rect x="174" y="90" width="20" height="98" rx="4" fill="var(--panel-strong)" stroke="var(--accent)" strokeWidth="2" />
      <text x="184" y="82" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--accent)">
        ANODE (+)
      </text>

      {/* Cathode (−) right + Copper plating layer */}
      <rect x="326" y="90" width="20" height="98" rx="4" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="2" />
      {depositThickness > 0 ? (
        <rect
          x={326 - depositThickness}
          y="116"
          width={depositThickness + 2}
          height="70"
          rx="2"
          fill="#d97706"
          opacity="0.85"
        />
      ) : null}
      <text x="336" y="82" textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--primary)">
        CATHODE (−)
      </text>

      {/* Ion migration & O₂ bubbles */}
      {[0, 1, 2].map((idx) => (
        <g key={`cu-${idx}`}>
          <circle cx={230 + idx * 14} cy={132 + idx * 20} r="7" fill="#0ea5e9" opacity="0.85">
            {active && !reduced ? (
              <animate
                attributeName="cx"
                values={`${218};${314}`}
                begin={`${(ionDur / 3) * idx}s`}
                dur={`${ionDur}s`}
                repeatCount="indefinite"
              />
            ) : null}
          </circle>
          <text x={230 + idx * 14} y={135 + idx * 20} textAnchor="middle" fontSize="7" fontWeight="700" fill="#ffffff">
            {active && !reduced ? "" : "Cu²⁺"}
          </text>
        </g>
      ))}

      {[0, 1].map((idx) => (
        <circle key={`so4-${idx}`} cx={275 - idx * 20} cy={146 + idx * 28} r="6.5" fill="var(--accent)" opacity="0.75">
          {active && !reduced ? (
            <animate
              attributeName="cx"
              values={`${306};${204}`}
              begin={`${(ionDur / 2) * idx}s`}
              dur={`${ionDur}s`}
              repeatCount="indefinite"
            />
          ) : null}
        </circle>
      ))}

      {/* O₂ bubbles at anode when active */}
      {active && !reduced
        ? [0, 1, 2].map((idx) => (
            <circle
              key={`o2-${idx}`}
              cx={198 + (idx % 2) * 6}
              cy={168}
              r="3"
              fill="var(--ink)"
              opacity="0.65"
            >
              <animate
                attributeName="cy"
                values="176;116"
                begin={`${idx * 0.5}s`}
                dur="1.6s"
                repeatCount="indefinite"
              />
            </circle>
          ))
        : null}

      {/* Duration hotspot */}
      <InteractiveGroup
        label={`Increase simulation duration by 60 seconds. Currently ${duration} seconds.`}
        onActivate={() => bumpParameter("duration", 60, parameters, specs, onParameterChange)}
      >
        <rect x="402" y="106" width="102" height="58" rx="10" fill="var(--panel-soft)" stroke="var(--line-strong)" />
        <text x="412" y="126" fontSize="10" fill="var(--ink-faint)">
          DURATION
        </text>
        <text x="412" y="148" fontSize="15" fontWeight="600" fill="var(--primary)" className="numeric">
          {duration} s
        </text>
        <PlusBadge x={502} y={110} />
      </InteractiveGroup>

      {/* Half-reaction legend */}
      <text x="20" y="124" fontSize="9.5" fill="var(--ink-soft)">
        Anode (+): O₂(g)
      </text>
      <text x="20" y="142" fontSize="9.5" fill="var(--ink-soft)">
        Cathode (−): Cu²⁺→Cu
      </text>
      <text x="20" y="160" fontSize="9.5" fill="var(--ink-faint)" className="numeric">
        [CuSO₄] = {formatValue(concentration, 1)} M
      </text>

      <StageTip text="Tip: click + on DC voltage or Duration, then run to compare Faraday mass m = MIt/(nF)." />
    </svg>
  );
}
