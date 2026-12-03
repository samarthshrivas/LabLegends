"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { clamp, formatValue } from "@/lib/utils";
import { calculateAcceleration } from "@/domain/experiments/physics/newtons-second-law";
import {
  calculateProjectileMetrics,
  trajectorySeries,
} from "@/domain/experiments/physics/projectile-motion";
import { calculateReflectionAngle } from "@/domain/experiments/physics/reflection-of-light";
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
/* Newton's Second Law — Horizontal Trolley Track                             */
/* -------------------------------------------------------------------------- */

export function NewtonsLawStage({
  parameters,
  specs = [],
  runs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const [motionEnabled, setMotionEnabled] = useState(true);
  const force = parameters.appliedForce ?? 10;
  const mass = parameters.mass ?? 5;
  const simSpeed = parameters.simSpeed ?? 1;
  const acceleration = calculateAcceleration(force, mass);

  const arrowLength = 26 + (force / 50) * 58;
  const blockCount = Math.max(1, Math.min(5, Math.round((mass / 25) * 5)));
  const travelDuration = Math.max(0.9, Math.min(5.2, 4.4 / Math.max(Math.sqrt(acceleration), 0.55) / simSpeed));
  const recentRuns = runs.slice(-3);

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Horizontal dynamics track with ${formatValue(force, 1)} newtons applied force, ${formatValue(mass, 1)} kilograms mass, and ${formatValue(acceleration, 2)} metres per second squared acceleration.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        {/* Header telemetry */}
        <text x="280" y="24" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          NEWTON&apos;S SECOND LAW · a = F ÷ m = {formatValue(acceleration, 2)} m/s²
        </text>

        {/* Fixed interactive Force control card (top-left, decoupled from moving trolley) */}
        <InteractiveGroup
          label={`Increase applied force by 5 newtons. Currently ${formatValue(force, 1)} newtons.`}
          onActivate={() => bumpParameter("appliedForce", 5, parameters, specs, onParameterChange)}
        >
          <rect x="20" y="42" width="136" height="52" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="32" y="60" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            APPLIED FORCE
          </text>
          <text x="32" y="81" fontSize="14.5" fontWeight="700" fill="var(--gold)" className="numeric">
            F = {formatValue(force, 1)} N
          </text>
          <PlusBadge x={144} y={54} tone="gold" />
        </InteractiveGroup>

        {/* Fixed interactive Mass control card (top-center) */}
        <InteractiveGroup
          label={`Increase trolley mass by 2 kilograms. Currently ${formatValue(mass, 1)} kilograms.`}
          onActivate={() => bumpParameter("mass", 2, parameters, specs, onParameterChange)}
        >
          <rect x="172" y="42" width="136" height="52" rx="8" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="184" y="60" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
            TROLLEY MASS
          </text>
          <text x="184" y="81" fontSize="14.5" fontWeight="700" fill="var(--accent)" className="numeric">
            m = {formatValue(mass, 1)} kg
          </text>
          <PlusBadge x={296} y={54} tone="accent" />
        </InteractiveGroup>

        {/* Acceleration readout card (top-right) */}
        <rect x="324" y="42" width="216" height="52" rx="8" fill="var(--panel)" stroke="var(--primary)" strokeOpacity="0.4" />
        <text x="336" y="60" fontSize="9.5" fontWeight="600" fill="var(--ink-faint)">
          ACCELERATION (FRICTIONLESS)
        </text>
        <text x="336" y="81" fontSize="15" fontWeight="700" fill="var(--primary)" className="numeric">
          {formatValue(acceleration, 2)} m/s²
        </text>
        {recentRuns.length > 0 ? (
          <text x="528" y="81" textAnchor="end" fontSize="10" fill="var(--ink-faint)" className="numeric">
            Prev #{recentRuns[recentRuns.length - 1].runNumber}:{" "}
            {formatValue(
              Number(recentRuns[recentRuns.length - 1].observations.find((o) => o.id === "acceleration")?.value ?? 0),
              2,
            )}
          </text>
        ) : null}

        {/* Track surface & calibrated distance ticks */}
        <rect x="36" y="210" width="488" height="10" rx="3" fill="var(--panel-strong)" stroke="var(--line-strong)" strokeWidth="1.25" />
        <rect x="34" y="190" width="8" height="30" rx="2" fill="var(--line-strong)" />
        <rect x="518" y="190" width="8" height="30" rx="2" fill="var(--primary)" opacity="0.5" />
        {[0, 5, 10, 15, 20].map((meter, idx) => {
          const x = 68 + idx * 108;
          return (
            <g key={meter}>
              <line x1={x} y1="210" x2={x} y2="225" stroke="var(--line-strong)" strokeWidth="1.25" />
              <text x={x} y="242" textAnchor="middle" fontSize="10" fill="var(--ink-faint)" className="numeric">
                {meter} m
              </text>
            </g>
          );
        })}

        {/* Moving trolley + force vector (zero hotspots inside moving group) */}
        <g>
          {!reduced && motionEnabled ? (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 210 0; 0 0"
              keyTimes="0; 0.78; 1"
              dur={`${travelDuration}s`}
              repeatCount="indefinite"
            />
          ) : null}

          {/* Force vector pushing behind trolley chassis (y=184, safely below mass blocks) */}
          <line
            x1={140 - arrowLength}
            y1="183"
            x2="136"
            y2="183"
            stroke="var(--gold)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <polygon points="144,183 132,177 132,189" fill="var(--gold)" />
          <text
            x={136 - arrowLength / 2}
            y="170"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="var(--gold)"
            className="numeric"
          >
            {formatValue(force, 0)} N
          </text>

          {/* Trolley chassis + stacked mass blocks */}
          <rect
            x="148"
            y="168"
            width="98"
            height="30"
            rx="6"
            fill="var(--panel)"
            stroke="var(--primary)"
            strokeWidth="2"
          />
          {Array.from({ length: blockCount }, (_, idx) => (
            <rect
              key={idx}
              x={155 + idx * 17}
              y="148"
              width="14"
              height="18"
              rx="2.5"
              fill="var(--accent-soft)"
              stroke="var(--accent)"
              strokeWidth="1.5"
            />
          ))}
          <text x="197" y="187" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink)" className="numeric">
            {formatValue(mass, 1)} kg
          </text>
          <circle cx="168" cy="202" r="7.5" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="2" />
          <circle cx="168" cy="202" r="2.5" fill="var(--primary)" />
          <circle cx="226" cy="202" r="7.5" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="2" />
          <circle cx="226" cy="202" r="2.5" fill="var(--primary)" />
        </g>
      </svg>

      <StageToolbar tip="Click F or m cards above (or buttons right) to adjust variables without chasing the trolley.">
        <button
          type="button"
          onClick={() => bumpParameter("appliedForce", -5, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −5 N
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("appliedForce", 5, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +5 N
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("mass", -2, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −2 kg
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("mass", 2, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +2 kg
        </button>
        {!reduced ? (
          <button
            type="button"
            aria-pressed={motionEnabled}
            onClick={() => setMotionEnabled((v) => !v)}
            className="rounded-md border border-primary/35 bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary"
          >
            {motionEnabled ? "Pause preview" : "Resume preview"}
          </button>
        ) : null}
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Projectile Motion — Ideal 2D Launcher                                      */
/* -------------------------------------------------------------------------- */

export function ProjectileMotionStage({
  parameters,
  specs = [],
  runs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const velocity = parameters.initialVelocity ?? 25;
  const angle = parameters.launchAngle ?? 45;
  const gravity = parameters.gravity ?? 9.8;

  const metrics = calculateProjectileMetrics(velocity, angle, gravity);
  const currentPts = trajectorySeries(velocity, angle, gravity, 32);

  const runSeries = runs.slice(-3).map((run) => {
    const u = run.parameters.initialVelocity ?? velocity;
    const th = run.parameters.launchAngle ?? angle;
    const g = run.parameters.gravity ?? gravity;
    return {
      runNumber: run.runNumber,
      pts: trajectorySeries(u, th, g, 24),
    };
  });

  const maxRange = Math.max(metrics.range, ...runSeries.flatMap((s) => s.pts.map((p) => p.x)), 40);
  const maxHeight = Math.max(metrics.maxHeight, ...runSeries.flatMap((s) => s.pts.map((p) => p.y)), 15);

  const originX = 64;
  const groundY = 226;
  const plotW = 446;
  const plotH = 148;
  const scaleX = (x: number) => originX + (x / maxRange) * plotW;
  const scaleY = (y: number) => groundY - (y / (maxHeight * 1.15)) * plotH;

  const pathFor = (pts: { x: number; y: number }[]) =>
    pts.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${scaleX(pt.x).toFixed(1)} ${scaleY(pt.y).toFixed(1)}`).join(" ");

  const currentPath = pathFor(currentPts);
  const peakX = clamp(scaleX(metrics.range / 2), 90, 480);
  const peakY = scaleY(metrics.maxHeight);
  const landX = clamp(scaleX(metrics.range), 80, 522);

  const rad = (angle * Math.PI) / 180;
  const barrelX = originX + Math.cos(rad) * 34;
  const barrelY = groundY - Math.sin(rad) * 34;
  const arcR = 26;
  const arcX = originX + Math.cos(rad) * arcR;
  const arcY = groundY - Math.sin(rad) * arcR;
  const animDur = Math.max(1.2, Math.min(4.2, metrics.flightTime * 0.45));

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Ideal projectile launcher at ${angle} degrees, ${formatValue(velocity, 1)} metres per second, gravity ${formatValue(gravity, 1)} metres per second squared. Range ${formatValue(metrics.range, 1)} metres, max height ${formatValue(metrics.maxHeight, 1)} metres. Air resistance excluded.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="24" y="24" fontSize="11" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          IDEAL PROJECTILE · AIR RESISTANCE EXCLUDED
        </text>

        {/* Top-right telemetry & interactive velocity pill (clean margin, no overlapping badge) */}
        <InteractiveGroup
          label={`Increase initial velocity by 5 metres per second. Currently ${formatValue(velocity, 1)} m/s.`}
          onActivate={() => bumpParameter("initialVelocity", 5, parameters, specs, onParameterChange)}
        >
          <rect x="348" y="10" width="194" height="28" rx="7" fill="var(--panel)" stroke="var(--line-strong)" />
          <text x="360" y="28" fontSize="10.5" fontWeight="600" fill="var(--ink)" className="numeric">
            u = {formatValue(velocity, 0)} m/s · θ = {angle}°
          </text>
          <PlusBadge x={526} y={24} />
        </InteractiveGroup>

        {/* Ground axis & range ticks */}
        <line x1="38" y1={groundY} x2="532" y2={groundY} stroke="var(--line-strong)" strokeWidth="2" />
        <line x1={originX} y1="54" x2={originX} y2={groundY} stroke="var(--line-strong)" strokeWidth="1" strokeDasharray="3 4" />
        {[0.25, 0.5, 0.75, 1].map((frac) => {
          const x = originX + frac * plotW;
          const dist = maxRange * frac;
          return (
            <g key={frac}>
              <line x1={x} y1={groundY} x2={x} y2={groundY + 5} stroke="var(--line-strong)" />
              <text x={x} y={groundY + 18} textAnchor="middle" fontSize="9.5" fill="var(--ink-faint)" className="numeric">
                {formatValue(dist, 0)} m
              </text>
            </g>
          );
        })}

        {/* Ghost comparison trajectories from prior runs */}
        {runSeries.map((entry, idx) => {
          const last = entry.pts[entry.pts.length - 1];
          const lx = clamp(scaleX(last?.x ?? 0), 75, 520);
          return (
            <g key={entry.runNumber}>
              <path
                d={pathFor(entry.pts)}
                fill="none"
                stroke={idx % 2 === 0 ? "var(--accent)" : "var(--positive)"}
                strokeOpacity="0.5"
                strokeWidth="1.75"
                strokeDasharray="4 4"
              />
              <circle cx={lx} cy={groundY} r="3" fill={idx % 2 === 0 ? "var(--accent)" : "var(--positive)"} />
            </g>
          );
        })}

        {/* Active trajectory arc */}
        <path d={currentPath} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray="6 4" />

        {/* Peak height marker */}
        <line x1={peakX} y1={peakY} x2={peakX} y2={groundY} stroke="var(--gold)" strokeWidth="1" strokeDasharray="2 4" opacity="0.65" />
        <circle cx={peakX} cy={peakY} r="3.5" fill="var(--gold)" />
        <text x={peakX} y={Math.max(54, peakY - 8)} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--gold)" className="numeric">
          H = {formatValue(metrics.maxHeight, 1)} m
        </text>

        {/* Range landing beacon */}
        <circle cx={landX} cy={groundY} r="5" fill="var(--primary)" />
        <text x={landX} y={groundY - 10} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--primary)" className="numeric">
          R = {formatValue(metrics.range, 1)} m
        </text>

        {/* Protractor arc at launcher pivot */}
        <path
          d={`M ${originX + arcR} ${groundY} A ${arcR} ${arcR} 0 0 0 ${arcX.toFixed(1)} ${arcY.toFixed(1)}`}
          fill="none"
          stroke="var(--gold)"
          strokeWidth="1.5"
        />

        {/* Launcher barrel + angle hotspot */}
        <InteractiveGroup
          label={`Increase launch angle by 5 degrees. Currently ${angle} degrees.`}
          onActivate={() => {
            const nextAngle = angle >= 85 ? 15 : angle + 5;
            onParameterChange?.("launchAngle", nextAngle);
          }}
        >
          <line x1={originX} y1={groundY} x2={barrelX} y2={barrelY} stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
          <circle cx={originX} cy={groundY} r="8.5" fill="var(--panel)" stroke="var(--primary)" strokeWidth="2" />
          <PlusBadge x={originX - 24} y={groundY - 22} />
        </InteractiveGroup>

        {/* Animated projectile */}
        {!reduced ? (
          <circle r="5" fill="var(--gold)">
            <animateMotion dur={`${animDur}s`} repeatCount="indefinite" path={currentPath} />
          </circle>
        ) : null}

        <text x="280" y="258" textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
          Flight time T = {formatValue(metrics.flightTime, 2)} s · Gravity g = {formatValue(gravity, 1)} m/s²
        </text>
      </svg>

      <StageToolbar tip="Click + on the launcher to step θ, or use quick angle presets.">
        {[15, 30, 45, 60, 75].map((presetAngle) => (
          <button
            key={presetAngle}
            type="button"
            aria-pressed={angle === presetAngle}
            onClick={() => onParameterChange?.("launchAngle", presetAngle)}
            className={`numeric rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              angle === presetAngle
                ? "border-primary/45 bg-primary-soft text-primary"
                : "border-line bg-panel-soft text-ink-soft hover:border-line-strong hover:text-ink"
            }`}
          >
            {presetAngle}°
          </button>
        ))}
      </StageToolbar>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reflection of Light — Plane Mirror & Normal Bench                          */
/* -------------------------------------------------------------------------- */

function wavelengthToColor(nm: number): string {
  const ratio = Math.max(0, Math.min(1, (nm - 400) / 300));
  const hue = Math.round(275 - ratio * 270);
  return `hsl(${hue}, 82%, 56%)`;
}

export function ReflectionStage({
  parameters,
  specs = [],
  onParameterChange,
}: StageProps) {
  const reduced = usePrefersReducedMotion();
  const incidence = parameters.incidenceAngle ?? 35;
  const wavelength = parameters.wavelength ?? 550;
  const reflection = calculateReflectionAngle(incidence);
  const rayColor = wavelengthToColor(wavelength);

  const hitX = 280;
  const mirrorY = 208;
  const rayLen = 138;
  const rad = (incidence * Math.PI) / 180;

  const srcX = hitX - Math.sin(rad) * rayLen;
  const srcY = mirrorY - Math.cos(rad) * rayLen;
  const dstX = hitX + Math.sin(rad) * rayLen;
  const dstY = mirrorY - Math.cos(rad) * rayLen;

  const arcRadius = 46;
  const arcIncX = hitX - Math.sin(rad) * arcRadius;
  const arcIncY = mirrorY - Math.cos(rad) * arcRadius;
  const arcRefX = hitX + Math.sin(rad) * arcRadius;
  const arcRefY = mirrorY - Math.cos(rad) * arcRadius;

  const rayPath = `M ${srcX.toFixed(1)} ${srcY.toFixed(1)} L ${hitX} ${mirrorY} L ${dstX.toFixed(1)} ${dstY.toFixed(1)}`;
  const degAngle = (incidence * Math.PI) / 180;
  const emitterAngleDeg = 90 - (degAngle * 180) / Math.PI;

  return (
    <div className="space-y-2.5">
      <svg
        viewBox="0 0 560 270"
        role="img"
        aria-label={`Optical reflection bench with plane mirror. Angle of incidence ${incidence} degrees, angle of reflection ${reflection} degrees, wavelength ${wavelength} nanometres.`}
        className="h-auto w-full rounded-lg border border-line"
      >
        <StageDefs />
        <StageGrid />

        <text x="280" y="23" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--ink-soft)" className="numeric">
          LAW OF REFLECTION · θᵢ = {incidence}° · θᵣ = {reflection}° (θᵢ = θᵣ)
        </text>

        {/* Graduated semicircular optical protractor */}
        <path
          d={`M ${hitX - 92} ${mirrorY} A 92 92 0 0 1 ${hitX + 92} ${mirrorY}`}
          fill="var(--panel)"
          fillOpacity="0.45"
          stroke="var(--line-strong)"
          strokeWidth="1"
        />
        {[-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map((deg) => {
          const r = (deg * Math.PI) / 180;
          const x1 = hitX + Math.sin(r) * 86;
          const y1 = mirrorY - Math.cos(r) * 86;
          const x2 = hitX + Math.sin(r) * 92;
          const y2 = mirrorY - Math.cos(r) * 92;
          return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ink-faint)" strokeWidth="1" />;
        })}

        {/* Normal line perpendicular to mirror */}
        <line x1={hitX} y1="42" x2={hitX} y2={mirrorY} stroke="var(--ink-faint)" strokeWidth="1.5" strokeDasharray="5 5" />
        <text x={hitX + 8} y="54" fontSize="10" fontWeight="600" fill="var(--ink-faint)">
          NORMAL (0°)
        </text>

        {/* Plane mirror + backing hatch + clean bottom margin label */}
        <line x1="76" y1={mirrorY} x2="484" y2={mirrorY} stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" />
        {Array.from({ length: 20 }, (_, i) => {
          const hx = 88 + i * 20;
          return <line key={hx} x1={hx} y1={mirrorY + 3} x2={hx - 8} y2={mirrorY + 13} stroke="var(--line-strong)" strokeWidth="1.5" />;
        })}
        <text x="280" y={mirrorY + 34} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--primary)" className="numeric">
          SILVERED PLANE MIRROR
        </text>

        {/* Angle sectors */}
        {incidence > 0 ? (
          <>
            <path
              d={`M ${hitX} ${mirrorY - arcRadius} A ${arcRadius} ${arcRadius} 0 0 0 ${arcIncX.toFixed(1)} ${arcIncY.toFixed(1)}`}
              fill="none"
              stroke="var(--gold)"
              strokeWidth="2.5"
            />
            <path
              d={`M ${hitX} ${mirrorY - arcRadius} A ${arcRadius} ${arcRadius} 0 0 1 ${arcRefX.toFixed(1)} ${arcRefY.toFixed(1)}`}
              fill="none"
              stroke="var(--positive)"
              strokeWidth="2.5"
            />
          </>
        ) : null}

        {/* Incident and reflected rays */}
        <line x1={srcX} y1={srcY} x2={hitX} y2={mirrorY} stroke={rayColor} strokeWidth="3" strokeLinecap="round" />
        <line x1={hitX} y1={mirrorY} x2={dstX} y2={dstY} stroke={rayColor} strokeWidth="3" strokeLinecap="round" strokeDasharray="8 3" />
        <circle cx={hitX} cy={mirrorY} r="4.5" fill="var(--gold)" />

        {/* Animated photon packets */}
        {!reduced ? (
          <>
            <circle r="4" fill={rayColor}>
              <animateMotion dur="1.7s" repeatCount="indefinite" path={rayPath} />
            </circle>
            <circle r="3" fill="var(--panel)" stroke={rayColor} strokeWidth="1.5">
              <animateMotion begin="0.85s" dur="1.7s" repeatCount="indefinite" path={rayPath} />
            </circle>
          </>
        ) : null}

        {/* Collimated laser emitter housing + hotspot */}
        <InteractiveGroup
          label={`Increase angle of incidence by 5 degrees. Currently ${incidence} degrees.`}
          onActivate={() => bumpParameter("incidenceAngle", 5, parameters, specs, onParameterChange)}
        >
          <g transform={`translate(${srcX}, ${srcY}) rotate(${emitterAngleDeg})`}>
            <rect x="-14" y="-8" width="24" height="16" rx="4" fill="var(--panel)" stroke={rayColor} strokeWidth="2" />
            <circle cx="10" cy="0" r="3" fill={rayColor} />
          </g>
          <PlusBadge x={Math.max(24, srcX - 24)} y={Math.max(46, srcY - 8)} />
        </InteractiveGroup>

        {/* Interactive wavelength pill (ample room so badge never overlaps text) */}
        <InteractiveGroup
          label={`Shift beam wavelength by 50 nanometres. Currently ${wavelength} nm.`}
          onActivate={() => {
            const next = wavelength + 50 > 700 ? 400 : wavelength + 50;
            onParameterChange?.("wavelength", next);
          }}
        >
          <rect x="20" y="40" width="136" height="32" rx="8" fill="var(--panel)" stroke={rayColor} strokeWidth="1.5" />
          <circle cx="34" cy="56" r="5" fill={rayColor} />
          <text x="46" y="60" fontSize="11" fontWeight="600" fill="var(--ink)" className="numeric">
            λ = {wavelength} nm
          </text>
          <PlusBadge x={142} y={56} />
        </InteractiveGroup>

        {/* Angle readouts */}
        <text x={hitX - 102} y={mirrorY - 14} textAnchor="end" fontSize="12" fontWeight="700" fill="var(--gold)" className="numeric">
          θᵢ = {incidence}°
        </text>
        <text x={hitX + 102} y={mirrorY - 14} textAnchor="start" fontSize="12" fontWeight="700" fill="var(--positive)" className="numeric">
          θᵣ = {reflection}°
        </text>
      </svg>

      <StageToolbar tip="Click + on the laser emitter to step θᵢ, or click λ to cycle beam colour.">
        <button
          type="button"
          onClick={() => bumpParameter("incidenceAngle", -5, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          −5°
        </button>
        <button
          type="button"
          onClick={() => bumpParameter("incidenceAngle", 5, parameters, specs, onParameterChange)}
          className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft hover:border-line-strong hover:text-ink"
        >
          +5°
        </button>
      </StageToolbar>
    </div>
  );
}
