"use client";

import { useMemo, useState } from "react";
import { Atom, FlaskConical, Leaf, ShieldCheck } from "lucide-react";
import { Chip } from "@/components/ui/chip";
import {
  LIMITING_FACTOR_LABEL,
  limitingFactor,
  relativeRate,
} from "@/domain/experiments/biology/photosynthesis";
import {
  ANALYTE_VOLUME_ML,
  calculateEquivalenceVolume,
  calculateTitrationPh,
  indicatorDescription,
} from "@/domain/experiments/chemistry/acid-base-titration";
import { calculateReflectionAngle } from "@/domain/experiments/physics/reflection-of-light";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn, formatValue } from "@/lib/utils";

type ExhibitId = "optics" | "titration" | "photosynthesis";

const EXHIBITS: {
  id: ExhibitId;
  subject: string;
  title: string;
  formula: string;
  icon: typeof Atom;
}[] = [
  {
    id: "optics",
    subject: "Physics",
    title: "Optics bench",
    formula: "θᵣ = θᵢ",
    icon: Atom,
  },
  {
    id: "titration",
    subject: "Chemistry",
    title: "Titration curve",
    formula: "Veq = (Cₐ·Vₐ) ÷ Cb",
    icon: FlaskConical,
  },
  {
    id: "photosynthesis",
    subject: "Biology",
    title: "Greenhouse signal",
    formula: "Rate ∝ min factor saturation",
    icon: Leaf,
  },
];

const INCIDENCE_PRESETS = [20, 35, 50, 65] as const;
const WAVELENGTH_PRESETS = [
  { nm: 450, label: "450 nm", color: "var(--primary)" },
  { nm: 550, label: "550 nm", color: "var(--positive)" },
  { nm: 650, label: "650 nm", color: "var(--gold)" },
] as const;

const TITRANT_PRESETS = [0, 15, 25, 35] as const;
const ACID_CONC_PRESETS = [0.1, 0.14] as const;

const LIGHT_PRESETS = [150, 400, 1200] as const;
const CO2_PRESETS = [200, 400, 900] as const;

/** Builds an angle arc SVG path around (cx, cy) measured from vertical normal up. */
function angleArcPath(cx: number, cy: number, radius: number, startDegFromUp: number, endDegFromUp: number): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + radius * Math.cos(toRad(startDegFromUp));
  const y1 = cy + radius * Math.sin(toRad(startDegFromUp));
  const x2 = cx + radius * Math.cos(toRad(endDegFromUp));
  const y2 = cy + radius * Math.sin(toRad(endDegFromUp));
  const sweep = endDegFromUp > startDegFromUp ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function sectorPath(cx: number, cy: number, radius: number, startDegFromUp: number, endDegFromUp: number): string {
  const arc = angleArcPath(cx, cy, radius, startDegFromUp, endDegFromUp);
  return `M ${cx} ${cy} ${arc.replace("M ", "L ")} Z`;
}

/** Interactive multi-subject museum exhibit preview for the landing hero. */
export function HeroExhibit() {
  const reduced = usePrefersReducedMotion();
  const [activeTab, setActiveTab] = useState<ExhibitId>("optics");

  // Optics state
  const [incidenceAngle, setIncidenceAngle] = useState<number>(35);
  const [wavelength, setWavelength] = useState<number>(550);

  // Titration state (0.10 M NaOH base titrant vs 25 mL HCl analyte)
  const [titrantMl, setTitrantMl] = useState<number>(25);
  const [acidConc, setAcidConc] = useState<number>(0.1);

  // Photosynthesis state
  const [lightPpfd, setLightPpfd] = useState<number>(400);
  const [co2Ppm, setCo2Ppm] = useState<number>(400);

  const activeMeta = EXHIBITS.find((e) => e.id === activeTab) ?? EXHIBITS[0];

  // Derived optics values
  const reflectionAngle = calculateReflectionAngle(incidenceAngle);
  const deflection = 180 - 2 * incidenceAngle;
  const beamSpec = WAVELENGTH_PRESETS.find((w) => w.nm === wavelength) ?? WAVELENGTH_PRESETS[1];

  // Derived titration values
  const baseConc = 0.1;
  const currentPh = calculateTitrationPh(acidConc, baseConc, titrantMl, ANALYTE_VOLUME_ML);
  const eqVolume = calculateEquivalenceVolume(acidConc, baseConc, ANALYTE_VOLUME_ML);
  const indicatorLabel = indicatorDescription(currentPh);

  const titrationCurvePoints = useMemo(() => {
    const pts: string[] = [];
    for (let v = 0; v <= 45; v += 0.5) {
      const ph = calculateTitrationPh(acidConc, baseConc, v, ANALYTE_VOLUME_ML);
      const px = 276 + (v / 45) * 226;
      const py = 228 - (ph / 14) * 168;
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return pts.join(" ");
  }, [acidConc]);

  // Derived photosynthesis values
  const ratePct = relativeRate(lightPpfd, co2Ppm);
  const limiter = limitingFactor(lightPpfd, co2Ppm);
  const lightShare = Math.round((lightPpfd / (lightPpfd + 300)) * 100);
  const co2Share = Math.round((co2Ppm / (co2Ppm + 400)) * 100);

  // Optics coordinates
  const mirrorX = 270;
  const mirrorY = 222;
  const rayLen = 158;
  const emitterLen = 172;
  const radIn = ((incidenceAngle + 90) * Math.PI) / 180;
  const radOut = ((90 - reflectionAngle) * Math.PI) / 180;
  const inX = mirrorX + rayLen * Math.cos(radIn);
  const inY = mirrorY - rayLen * Math.sin(radIn);
  const emitterX = mirrorX + emitterLen * Math.cos(radIn);
  const emitterY = mirrorY - emitterLen * Math.sin(radIn);
  const outX = mirrorX + rayLen * Math.cos(radOut);
  const outY = mirrorY - rayLen * Math.sin(radOut);

  // Titration liquid tint
  const flaskFillColor =
    currentPh < 8.2
      ? "var(--stage-indicator-acid)"
      : currentPh < 10.0
        ? "var(--stage-indicator-endpoint)"
        : "var(--stage-indicator-base)";
  const flaskFillOpacity = currentPh < 8.2 ? 0.34 : currentPh < 10.0 ? 0.56 : 0.72;
  const flaskLiquidHeight = 24 + (titrantMl / 45) * 32;
  const markerX = 276 + (Math.min(45, titrantMl) / 45) * 226;
  const markerY = 228 - (currentPh / 14) * 168;
  const eqX = 276 + (Math.min(45, eqVolume) / 45) * 226;

  const readouts =
    activeTab === "optics"
      ? [
          { label: "Incidence θᵢ", value: `${incidenceAngle}`, unit: "°", tone: "text-primary" },
          { label: "Reflection θᵣ", value: `${reflectionAngle}`, unit: "°", tone: "text-positive" },
          { label: "Deflection", value: `${deflection}`, unit: "°", tone: "text-ink" },
        ]
      : activeTab === "titration"
        ? [
            { label: "Added NaOH", value: formatValue(titrantMl, 1), unit: "mL", tone: "text-primary" },
            { label: "Equivalence Veq", value: formatValue(eqVolume, 1), unit: "mL", tone: "text-gold" },
            { label: "Solution pH", value: formatValue(currentPh, 2), unit: "pH", tone: "text-ink" },
          ]
        : [
            { label: "Light PPFD", value: `${lightPpfd}`, unit: "µmol/m²/s", tone: "text-gold" },
            { label: "CO₂ supply", value: `${co2Ppm}`, unit: "ppm", tone: "text-primary" },
            { label: "Modelled rate", value: formatValue(ratePct, 1), unit: "% max", tone: "text-positive" },
          ];

  return (
    <div className="panel overflow-hidden">
      {/* Exhibit tab strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
        <div role="tablist" aria-label="Interactive discipline previews" className="flex flex-wrap items-center gap-1">
          {EXHIBITS.map((item) => {
            const Icon = item.icon;
            const selected = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                  selected
                    ? "bg-primary-soft text-primary"
                    : "text-ink-soft hover:bg-panel-soft hover:text-ink",
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-1.5">
          {activeTab === "photosynthesis" ? <Chip tone="gold">Conceptual</Chip> : null}
          <Chip tone="positive">Simulated</Chip>
        </div>
      </div>

      {/* Edge-to-edge architectural SVG apparatus canvas */}
      <div className="border-b border-line bg-[var(--stage-surface)]">
        {activeTab === "optics" ? (
          <svg
            viewBox="0 0 540 276"
            role="img"
            aria-label={`Plane mirror optics bench: incident angle ${incidenceAngle} degrees, reflection angle ${reflectionAngle} degrees, wavelength ${wavelength} nanometers.`}
            className="block h-auto w-full"
          >
            {/* Subtle instrument grid */}
            <g stroke="var(--stage-grid)" strokeWidth="1">
              {[46, 92, 138, 184, 230].map((y) => (
                <line key={`oh-${y}`} x1="0" y1={y} x2="540" y2={y} />
              ))}
              {[90, 180, 270, 360, 450].map((x) => (
                <line key={`ov-${x}`} x1={x} y1="0" x2={x} y2="276" />
              ))}
            </g>

            {/* Calibrated semicircular protractor */}
            <path
              d={`M ${mirrorX - 122} ${mirrorY} A 122 122 0 0 1 ${mirrorX + 122} ${mirrorY}`}
              fill="none"
              stroke="var(--line-strong)"
              strokeWidth="1.25"
            />
            <path
              d={`M ${mirrorX - 82} ${mirrorY} A 82 82 0 0 1 ${mirrorX + 82} ${mirrorY}`}
              fill="none"
              stroke="var(--line)"
              strokeDasharray="3 4"
            />
            {[-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map((deg) => {
              const r = ((deg - 90) * Math.PI) / 180;
              const x1 = mirrorX + Math.cos(r) * 116;
              const y1 = mirrorY + Math.sin(r) * 116;
              const x2 = mirrorX + Math.cos(r) * 124;
              const y2 = mirrorY + Math.sin(r) * 124;
              return (
                <g key={deg}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--line-strong)" strokeWidth="1.25" />
                  {deg === -60 || deg === -30 || deg === 30 || deg === 60 ? (
                    <text
                      x={mirrorX + Math.cos(r) * 138}
                      y={mirrorY + Math.sin(r) * 138 + 3}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="var(--ink-faint)"
                      className="numeric"
                    >
                      {Math.abs(deg)}°
                    </text>
                  ) : null}
                </g>
              );
            })}

            {/* Normal line */}
            <line
              x1={mirrorX}
              y1="40"
              x2={mirrorX}
              y2={mirrorY}
              stroke="var(--ink-faint)"
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <text x={mirrorX} y="30" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
              NORMAL (0°)
            </text>

            {/* Angle sectors */}
            <path d={sectorPath(mirrorX, mirrorY, 56, -incidenceAngle, 0)} fill={beamSpec.color} fillOpacity="0.14" />
            <path d={sectorPath(mirrorX, mirrorY, 56, 0, reflectionAngle)} fill={beamSpec.color} fillOpacity="0.14" />
            <path
              d={angleArcPath(mirrorX, mirrorY, 56, -incidenceAngle, 0)}
              fill="none"
              stroke={beamSpec.color}
              strokeWidth="1.5"
            />
            <path
              d={angleArcPath(mirrorX, mirrorY, 56, 0, reflectionAngle)}
              fill="none"
              stroke={beamSpec.color}
              strokeWidth="1.5"
            />

            {/* Soft optical glow & crisp collimated laser beams (zero particles/dashes) */}
            <line
              x1={inX}
              y1={inY}
              x2={mirrorX}
              y2={mirrorY}
              stroke={beamSpec.color}
              strokeWidth="8"
              strokeOpacity="0.16"
              strokeLinecap="round"
            />
            <line
              x1={mirrorX}
              y1={mirrorY}
              x2={outX}
              y2={outY}
              stroke={beamSpec.color}
              strokeWidth="8"
              strokeOpacity="0.16"
              strokeLinecap="round"
            />
            <line
              x1={inX}
              y1={inY}
              x2={mirrorX}
              y2={mirrorY}
              stroke={beamSpec.color}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1={mirrorX}
              y1={mirrorY}
              x2={outX}
              y2={outY}
              stroke={beamSpec.color}
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Laser emitter housing */}
            <g transform={`translate(${emitterX}, ${emitterY}) rotate(${90 - incidenceAngle})`}>
              <rect
                x="-10"
                y="-16"
                width="20"
                height="28"
                rx="4"
                fill="var(--panel)"
                stroke="var(--line-strong)"
                strokeWidth="1.5"
              />
              <circle cx="0" cy="8" r="3" fill={beamSpec.color} />
            </g>

            {/* Specular plane mirror surface */}
            <rect x="78" y={mirrorY} width="384" height="8" rx="3" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="1.5" />
            {Array.from({ length: 18 }).map((_, i) => {
              const hx = 92 + i * 21;
              return <line key={hx} x1={hx} y1={mirrorY + 9} x2={hx - 7} y2={mirrorY + 17} stroke="var(--line-strong)" strokeWidth="1.25" />;
            })}
            <circle cx={mirrorX} cy={mirrorY} r="4" fill={beamSpec.color} />
            <text x="270" y="258" textAnchor="middle" fontSize="9.5" fontWeight="600" letterSpacing="0.12em" fill="var(--ink-faint)">
              SILVERED OPTICAL PLANE
            </text>

            {/* Clean angle callouts */}
            <g>
              <rect x="34" y="42" width="96" height="36" rx="7" fill="var(--panel)" stroke="var(--line-strong)" />
              <text x="44" y="57" fontSize="8.5" fontWeight="600" fill="var(--ink-faint)">
                INCIDENT
              </text>
              <text x="44" y="71" fontSize="11.5" fontWeight="700" fill="var(--ink)" className="numeric">
                θᵢ = {incidenceAngle}°
              </text>
            </g>
            <g>
              <rect x="410" y="42" width="96" height="36" rx="7" fill="var(--panel)" stroke="var(--line-strong)" />
              <text x="420" y="57" fontSize="8.5" fontWeight="600" fill="var(--ink-faint)">
                REFLECTED
              </text>
              <text x="420" y="71" fontSize="11.5" fontWeight="700" fill="var(--ink)" className="numeric">
                θᵣ = {reflectionAngle}°
              </text>
            </g>
          </svg>
        ) : activeTab === "titration" ? (
          <svg
            viewBox="0 0 540 276"
            role="img"
            aria-label={`Acid-base titration stage with ${formatValue(titrantMl, 1)} mL NaOH added to 25 mL ${formatValue(acidConc, 2)} M HCl. Solution pH is ${formatValue(currentPh, 2)}.`}
            className="block h-auto w-full"
          >
            {/* Grid */}
            <g stroke="var(--stage-grid)" strokeWidth="1">
              {[46, 92, 138, 184, 230].map((y) => (
                <line key={`th-${y}`} x1="0" y1={y} x2="540" y2={y} />
              ))}
              {[90, 180, 270, 360, 450].map((x) => (
                <line key={`tv-${x}`} x1={x} y1="0" x2={x} y2="276" />
              ))}
            </g>

            {/* Left Apparatus: Burette + Erlenmeyer Flask */}
            <rect x="46" y="232" width="166" height="8" rx="3" fill="var(--panel-strong)" stroke="var(--line-strong)" />
            <rect x="64" y="34" width="6" height="198" rx="2" fill="var(--line-strong)" />
            <line x1="70" y1="68" x2="112" y2="68" stroke="var(--line-strong)" strokeWidth="3" strokeLinecap="round" />

            {/* Burette barrel */}
            <rect x="116" y="34" width="22" height="94" rx="4" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.5" />
            <rect
              x="119"
              y={42 + (titrantMl / 45) * 62}
              width="16"
              height={Math.max(10, 82 - (titrantMl / 45) * 62)}
              rx="2"
              fill="var(--primary)"
              fillOpacity="0.28"
              className={reduced ? "" : "transition-all duration-300"}
            />
            {[48, 66, 84, 102, 118].map((ty) => (
              <line key={ty} x1="116" y1={ty} x2="124" y2={ty} stroke="var(--line-strong)" strokeWidth="1" />
            ))}
            <path d="M 124 128 L 130 128 L 128 140 L 126 140 Z" fill="var(--line-strong)" />

            {/* Erlenmeyer Flask clipped liquid */}
            <defs>
              <clipPath id="hero-flask-clip">
                <path d="M 114 148 L 140 148 L 140 166 L 168 220 Q 171 228 162 228 L 92 228 Q 83 228 86 220 L 114 166 Z" />
              </clipPath>
            </defs>
            <g clipPath="url(#hero-flask-clip)">
              <rect
                x="78"
                y={228 - flaskLiquidHeight}
                width="98"
                height={flaskLiquidHeight + 6}
                fill={flaskFillColor}
                fillOpacity={flaskFillOpacity}
                className={reduced ? "" : "transition-all duration-300"}
              />
              <ellipse
                cx="127"
                cy={228 - flaskLiquidHeight}
                rx="38"
                ry="3.5"
                fill="var(--stage-glass-shine)"
              />
            </g>
            <path
              d="M 114 148 L 140 148 L 140 166 L 168 220 Q 171 228 162 228 L 92 228 Q 83 228 86 220 L 114 166 Z"
              fill="none"
              stroke="var(--line-strong)"
              strokeWidth="1.75"
            />
            <text x="127" y="256" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
              25 mL {formatValue(acidConc, 2)} M HCl
            </text>

            {/* Right Panel: Live Titration Curve */}
            <rect x="252" y="34" width="262" height="214" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="276" y="52" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
              TITRATION S-CURVE (pH 0–14)
            </text>

            {/* Neutral pH = 7 horizontal dashed line */}
            <line x1="276" y1="144" x2="502" y2="144" stroke="var(--line-strong)" strokeDasharray="3 3" />
            <text x="268" y="147" textAnchor="end" fontSize="8.5" fill="var(--ink-faint)" className="numeric">
              7
            </text>

            {/* Equivalence Veq vertical dashed line */}
            <line x1={eqX} y1="60" x2={eqX} y2="228" stroke="var(--gold)" strokeOpacity="0.65" strokeDasharray="3 3" />
            <text x={eqX} y="242" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="var(--gold)" className="numeric">
              Veq {formatValue(eqVolume, 0)}
            </text>

            {/* Axes */}
            <line x1="276" y1="60" x2="276" y2="228" stroke="var(--line-strong)" />
            <line x1="276" y1="228" x2="502" y2="228" stroke="var(--line-strong)" />

            {/* Curve */}
            <polyline
              points={titrationCurvePoints}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Live marker */}
            <circle cx={markerX} cy={markerY} r="9" fill="var(--gold)" fillOpacity="0.18" />
            <circle cx={markerX} cy={markerY} r="4.5" fill="var(--gold)" stroke="var(--panel)" strokeWidth="1.5" />

            {/* Live pH pill inside chart */}
            <rect
              x={markerX > 410 ? markerX - 78 : markerX + 10}
              y={Math.max(64, Math.min(198, markerY - 12))}
              width="68"
              height="22"
              rx="6"
              fill="var(--panel-strong)"
              stroke="var(--line-strong)"
            />
            <text
              x={(markerX > 410 ? markerX - 78 : markerX + 10) + 34}
              y={Math.max(64, Math.min(198, markerY - 12)) + 14.5}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="var(--ink)"
              className="numeric"
            >
              pH {formatValue(currentPh, 2)}
            </text>
          </svg>
        ) : (
          <svg
            viewBox="0 0 540 276"
            role="img"
            aria-label={`Conceptual greenhouse photosynthesis chamber at light ${lightPpfd} and CO2 ${co2Ppm} ppm. Modelled relative rate ${formatValue(ratePct, 1)} percent, limiting factor ${LIMITING_FACTOR_LABEL[limiter]}.`}
            className="block h-auto w-full"
          >
            {/* Grid */}
            <g stroke="var(--stage-grid)" strokeWidth="1">
              {[46, 92, 138, 184, 230].map((y) => (
                <line key={`bh-${y}`} x1="0" y1={y} x2="540" y2={y} />
              ))}
              {[90, 180, 270, 360, 450].map((x) => (
                <line key={`bv-${x}`} x1={x} y1="0" x2={x} y2="276" />
              ))}
            </g>

            {/* Left Chamber */}
            <rect x="36" y="34" width="248" height="214" rx="12" fill="var(--stage-glass-fill)" stroke="var(--line-strong)" strokeWidth="1.5" />

            {/* Grow-lamp bar & soft light cone */}
            <defs>
              <linearGradient id="hero-lamp-beam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.14 + (lightPpfd / 1200) * 0.28} />
                <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
              </linearGradient>
              <clipPath id="hero-leaf-clip">
                <path d="M 88 188 C 94 128, 144 96, 224 104 C 216 168, 168 204, 88 188 Z" />
              </clipPath>
            </defs>
            <polygon points="94,56 226,56 254,218 66,218" fill="url(#hero-lamp-beam)" />
            <rect x="88" y="46" width="144" height="10" rx="5" fill="var(--panel-strong)" stroke="var(--gold)" strokeWidth="1.25" />

            {/* Botanical Leaf specimen */}
            <g clipPath="url(#hero-leaf-clip)">
              <path
                d="M 88 188 C 94 128, 144 96, 224 104 C 216 168, 168 204, 88 188 Z"
                fill="var(--biology)"
                fillOpacity={0.22 + (ratePct / 100) * 0.62}
                className={reduced ? "" : "transition-all duration-300"}
              />
              <path d="M 88 188 Q 154 148 220 106" fill="none" stroke="var(--ink)" strokeOpacity="0.45" strokeWidth="1.75" />
              <path d="M 122 167 L 116 138 M 148 150 L 144 122 M 176 132 L 172 110 M 136 162 L 166 172 M 164 144 L 194 152" fill="none" stroke="var(--ink)" strokeOpacity="0.32" strokeWidth="1.25" />
            </g>
            <path
              d="M 88 188 C 94 128, 144 96, 224 104 C 216 168, 168 204, 88 188 Z"
              fill="none"
              stroke="var(--biology)"
              strokeWidth="1.75"
            />
            <text x="160" y="232" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
              CHAMBER · RELATIVE O₂ EVOLUTION
            </text>

            {/* Right Panel: Capacity & Limiting Factor Bars */}
            <rect x="304" y="34" width="204" height="214" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="322" y="56" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
              FACTOR SATURATION
            </text>

            {/* Light capacity bar */}
            <text x="322" y="84" fontSize="10.5" fontWeight="600" fill="var(--ink)">
              Light capacity
            </text>
            <text x="490" y="84" textAnchor="end" fontSize="10.5" fontWeight="700" fill="var(--gold)" className="numeric">
              {lightShare}%
            </text>
            <rect x="322" y="92" width="168" height="8" rx="4" fill="var(--panel-strong)" />
            <rect
              x="322"
              y="92"
              width={(168 * lightShare) / 100}
              height="8"
              rx="4"
              fill="var(--gold)"
              className={reduced ? "" : "transition-all duration-300"}
            />

            {/* CO2 capacity bar */}
            <text x="322" y="128" fontSize="10.5" fontWeight="600" fill="var(--ink)">
              CO₂ capacity
            </text>
            <text x="490" y="128" textAnchor="end" fontSize="10.5" fontWeight="700" fill="var(--primary)" className="numeric">
              {co2Share}%
            </text>
            <rect x="322" y="136" width="168" height="8" rx="4" fill="var(--panel-strong)" />
            <rect
              x="322"
              y="136"
              width={(168 * co2Share) / 100}
              height="8"
              rx="4"
              fill="var(--primary)"
              className={reduced ? "" : "transition-all duration-300"}
            />

            {/* Active limiter summary inside right panel */}
            <line x1="322" y1="164" x2="490" y2="164" stroke="var(--line)" />
            <text x="322" y="186" fontSize="9" fontWeight="600" fill="var(--ink-faint)">
              CURRENT LIMITER
            </text>
            <text x="322" y="206" fontSize="12" fontWeight="700" fill="var(--biology)">
              {LIMITING_FACTOR_LABEL[limiter]}
            </text>
            <text x="322" y="226" fontSize="10" fill="var(--ink-soft)" className="numeric">
              Output rate: {formatValue(ratePct, 1)}% of ceiling
            </text>
          </svg>
        )}
      </div>

      {/* Single flat control strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel-soft/70 px-4 py-2.5 sm:px-5">
        {activeTab === "optics" ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Angle θᵢ</span>
              {INCIDENCE_PRESETS.map((deg) => (
                <button
                  key={deg}
                  type="button"
                  aria-pressed={incidenceAngle === deg}
                  onClick={() => setIncidenceAngle(deg)}
                  className={cn(
                    "numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    incidenceAngle === deg
                      ? "border-primary/45 bg-primary-soft text-primary"
                      : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink",
                  )}
                >
                  {deg}°
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Beam λ</span>
              {WAVELENGTH_PRESETS.map((w) => (
                <button
                  key={w.nm}
                  type="button"
                  aria-pressed={wavelength === w.nm}
                  onClick={() => setWavelength(w.nm)}
                  className={cn(
                    "numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    wavelength === w.nm
                      ? "border-line-strong bg-panel-strong text-ink"
                      : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink",
                  )}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </>
        ) : activeTab === "titration" ? (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-medium text-ink-faint">NaOH V_b</span>
              {TITRANT_PRESETS.map((ml) => (
                <button
                  key={ml}
                  type="button"
                  aria-pressed={titrantMl === ml}
                  onClick={() => setTitrantMl(ml)}
                  className={cn(
                    "numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    titrantMl === ml
                      ? "border-primary/45 bg-primary-soft text-primary"
                      : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink",
                  )}
                >
                  {ml} mL
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Acid Cₐ</span>
              {ACID_CONC_PRESETS.map((conc) => (
                <button
                  key={conc}
                  type="button"
                  aria-pressed={acidConc === conc}
                  onClick={() => setAcidConc(conc)}
                  className={cn(
                    "numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    acidConc === conc
                      ? "border-gold/45 bg-gold-soft text-gold"
                      : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink",
                  )}
                >
                  {formatValue(conc, 2)} M
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-medium text-ink-faint">Light</span>
              {LIGHT_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={lightPpfd === val}
                  onClick={() => setLightPpfd(val)}
                  className={cn(
                    "numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    lightPpfd === val
                      ? "border-gold/45 bg-gold-soft text-gold"
                      : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink",
                  )}
                >
                  {val}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[0.6875rem] font-medium text-ink-faint">CO₂</span>
              {CO2_PRESETS.map((val) => (
                <button
                  key={val}
                  type="button"
                  aria-pressed={co2Ppm === val}
                  onClick={() => setCo2Ppm(val)}
                  className={cn(
                    "numeric rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                    co2Ppm === val
                      ? "border-primary/45 bg-primary-soft text-primary"
                      : "border-line bg-panel text-ink-soft hover:border-line-strong hover:text-ink",
                  )}
                >
                  {val} ppm
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Inline hairline readout row (replaces 3 nested readout boxes) */}
      <div className="grid grid-cols-3 divide-x divide-line">
        {readouts.map((r) => (
          <div key={r.label} className="px-3.5 py-2.5 sm:px-5">
            <p className="text-[0.625rem] font-medium uppercase tracking-[0.1em] text-ink-faint">{r.label}</p>
            <p className={cn("numeric mt-0.5 text-base font-semibold sm:text-lg", r.tone)}>
              {r.value} <span className="text-[0.6875rem] font-normal text-ink-faint">{r.unit}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-panel-soft/40 px-4 py-2 text-[0.6875rem] text-ink-faint sm:px-5">
        <span className="numeric font-medium text-ink-soft">
          {activeMeta.subject} · {activeMeta.formula}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-positive" aria-hidden="true" />
          {activeTab === "titration" ? indicatorLabel : "Deterministic model preview"}
        </span>
      </div>
    </div>
  );
}
