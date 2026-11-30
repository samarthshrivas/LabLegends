"use client";

import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { formatValue } from "@/lib/utils";
import {
  calculateAcceleration,
} from "@/domain/experiments/physics/newtons-second-law";
import {
  calculateProjectileMetrics,
  trajectorySeries,
} from "@/domain/experiments/physics/projectile-motion";
import { calculateReflectionAngle } from "@/domain/experiments/physics/reflection-of-light";
import {
  bumpParameter,
  InteractiveGroup,
  PlusBadge,
  StageGrid,
  StageTip,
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
  const force = parameters.appliedForce ?? 10;
  const mass = parameters.mass ?? 5;
  const simSpeed = parameters.simSpeed ?? 1;
  const acceleration = calculateAcceleration(force, mass);

  const arrowLength = 24 + (force / 50) * 68;
  const blockCount = Math.max(1, Math.min(5, Math.round((mass / 25) * 5)));
  const travelDuration = Math.max(0.8, Math.min(5.5, (4.8 / Math.max(Math.sqrt(acceleration), 0.5)) / simSpeed));

  const recentRuns = runs.slice(-3);

  return (
    <div className="space-y-2">
      <svg
        viewBox="0 0 520 250"
        role="img"
        aria-label={`Horizontal dynamics track with ${formatValue(force, 1)} newtons applied force, ${formatValue(mass, 1)} kilograms mass, and ${formatValue(acceleration, 2)} metres per second squared acceleration.`}
        className="h-auto w-full"
      >
        <StageGrid />

        <text x="260" y="20" textAnchor="middle" fontSize="11.5" fill="var(--ink-faint)" className="numeric">
          NEWTON&apos;S SECOND LAW · a = F ÷ m = {formatValue(acceleration, 2)} m/s²
        </text>

        {/* Track surface & distance markers */}
        <rect x="44" y="178" width="432" height="10" rx="4" fill="var(--panel-strong)" stroke="var(--line-strong)" strokeWidth="1.5" />
        {[0, 5, 10, 15, 20].map((meter, idx) => {
          const x = 64 + idx * 96;
          return (
            <g key={meter}>
              <line x1={x} y1="178" x2={x} y2="192" stroke="var(--line-strong)" strokeWidth="1.5" />
              <text x={x} y="205" textAnchor="middle" fontSize="10" fill="var(--ink-faint)" className="numeric">
                {meter} m
              </text>
            </g>
          );
        })}

        {/* Animated / positioned trolley group */}
        <g>
          {!reduced ? (
            <animateTransform
              attributeName="transform"
              type="translate"
              values="0 0; 240 0; 0 0"
              keyTimes="0; 0.72; 1"
              dur={`${travelDuration}s`}
              repeatCount="indefinite"
            />
          ) : null}

          {/* Force arrow pushing trolley */}
          <InteractiveGroup
            label={`Increase applied force by 5 newtons. Currently ${formatValue(force, 1)} newtons.`}
            onActivate={() => bumpParameter("appliedForce", 5, parameters, specs, onParameterChange)}
          >
            <line
              x1={104 - arrowLength}
              y1="146"
              x2="100"
              y2="146"
              stroke="var(--gold)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <polygon points="106,146 95,139 95,153" fill="var(--gold)" />
            <text x={104 - arrowLength / 2} y="132" textAnchor="middle" fontSize="11" fill="var(--gold)" className="numeric">
              F = {formatValue(force, 1)} N
            </text>
            <PlusBadge x={Math.max(24, 104 - arrowLength - 14)} y={146} />
          </InteractiveGroup>

          {/* Trolley body + mass blocks */}
          <InteractiveGroup
            label={`Increase trolley mass by 2 kilograms. Currently ${formatValue(mass, 1)} kilograms.`}
            onActivate={() => bumpParameter("mass", 2, parameters, specs, onParameterChange)}
          >
            <rect x="110" y="138" width="84" height="28" rx="6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
            {Array.from({ length: blockCount }, (_, idx) => (
              <rect
                key={idx}
                x={116 + idx * 14}
                y={122}
                width="11"
                height="14"
                rx="2"
                fill="var(--accent-soft)"
                stroke="var(--accent)"
                strokeWidth="1.5"
              />
            ))}
            <text x="152" y="156" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--ink)" className="numeric">
              {formatValue(mass, 1)} kg
            </text>
            <circle cx="128" cy="171" r="7" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="2" />
            <circle cx="176" cy="171" r="7" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="2" />
            <PlusBadge x={152} y={102} />
          </InteractiveGroup>
        </g>

        {/* Comparison readout bar for prior runs */}
        {recentRuns.length > 0 ? (
          <g>
            <text x="36" y="48" fontSize="10" fill="var(--ink-faint)">
              RECENT RUNS (a):
            </text>
            {recentRuns.map((run, idx) => {
              const runAcc = Number(run.observations.find((o) => o.id === "acceleration")?.value ?? 0);
              return (
                <text key={run.id} x={140 + idx * 118} y="48" fontSize="10" fill="var(--primary)" className="numeric">
                  #{run.runNumber}: {formatValue(runAcc, 2)} m/s²
                </text>
              );
            })}
          </g>
        ) : null}

        <StageTip text="Tip: click + on the force arrow or mass blocks to adjust variables, then run the model." />
      </svg>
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
  const currentPts = trajectorySeries(velocity, angle, gravity, 30);

  // Determine consistent scaling box that fits current trajectory and recent runs
  const runSeries = runs.slice(-3).map((run) => {
    const u = run.parameters.initialVelocity ?? velocity;
    const th = run.parameters.launchAngle ?? angle;
    const g = run.parameters.gravity ?? gravity;
    return {
      runNumber: run.runNumber,
      angle: th,
      pts: trajectorySeries(u, th, g, 24),
    };
  });

  const maxRange = Math.max(
    metrics.range,
    ...runSeries.flatMap((s) => s.pts.map((p) => p.x)),
    40,
  );
  const maxHeight = Math.max(
    metrics.maxHeight,
    ...runSeries.flatMap((s) => s.pts.map((p) => p.y)),
    15,
  );

  const originX = 54;
  const groundY = 205;
  const plotW = 420;
  const plotH = 148;
  const scaleX = (x: number) => originX + (x / maxRange) * plotW;
  const scaleY = (y: number) => groundY - (y / (maxHeight * 1.12)) * plotH;

  const pathFor = (pts: { x: number; y: number }[]) =>
    pts.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${scaleX(pt.x).toFixed(1)} ${scaleY(pt.y).toFixed(1)}`).join(" ");

  const currentPath = pathFor(currentPts);
  const peakX = scaleX(metrics.range / 2);
  const peakY = scaleY(metrics.maxHeight);
  const landX = scaleX(metrics.range);

  const rad = (angle * Math.PI) / 180;
  const barrelX = originX + Math.cos(rad) * 34;
  const barrelY = groundY - Math.sin(rad) * 34;
  const animDur = Math.max(1.2, Math.min(4.2, metrics.flightTime * 0.45));

  return (
    <svg
      viewBox="0 0 520 250"
      role="img"
      aria-label={`Ideal projectile launcher at ${angle} degrees, ${formatValue(velocity, 1)} metres per second, gravity ${formatValue(gravity, 1)} metres per second squared. Range ${formatValue(metrics.range, 1)} metres, max height ${formatValue(metrics.maxHeight, 1)} metres. Air resistance excluded.`}
      className="h-auto w-full"
    >
      <StageGrid />

      <text x="260" y="20" textAnchor="middle" fontSize="11.5" fill="var(--ink-faint)" className="numeric">
        IDEAL PROJECTILE MOTION · AIR RESISTANCE EXCLUDED
      </text>

      {/* Ground line */}
      <line x1="28" y1={groundY} x2="496" y2={groundY} stroke="var(--line-strong)" strokeWidth="2" />

      {/* Ghost comparison trajectories from prior runs */}
      {runSeries.map((entry, idx) => (
        <path
          key={entry.runNumber}
          d={pathFor(entry.pts)}
          fill="none"
          stroke={idx % 2 === 0 ? "var(--accent)" : "var(--positive)"}
          strokeOpacity="0.45"
          strokeWidth="1.75"
          strokeDasharray="4 4"
        />
      ))}

      {/* Active trajectory arc */}
      <path d={currentPath} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray="6 4" />

      {/* Peak height marker */}
      <line x1={peakX} y1={peakY} x2={peakX} y2={groundY} stroke="var(--gold)" strokeWidth="1" strokeDasharray="2 4" opacity="0.6" />
      <circle cx={peakX} cy={peakY} r="3.5" fill="var(--gold)" />
      <text x={peakX} y={Math.max(36, peakY - 8)} textAnchor="middle" fontSize="10" fill="var(--gold)" className="numeric">
        H = {formatValue(metrics.maxHeight, 1)} m
      </text>

      {/* Range marker */}
      <circle cx={landX} cy={groundY} r="4" fill="var(--primary)" />
      <text x={Math.min(470, landX)} y={groundY + 16} textAnchor="middle" fontSize="10" fill="var(--primary)" className="numeric">
        R = {formatValue(metrics.range, 1)} m
      </text>

      {/* Launcher base and rotatable barrel */}
      <InteractiveGroup
        label={`Increase launch angle by 5 degrees. Currently ${angle} degrees.`}
        onActivate={() => {
          const nextAngle = angle >= 85 ? 15 : angle + 5;
          onParameterChange?.("launchAngle", nextAngle);
        }}
      >
        <line x1={originX} y1={groundY} x2={barrelX} y2={barrelY} stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" />
        <circle cx={originX} cy={groundY} r="9" fill="var(--panel-strong)" stroke="var(--primary)" strokeWidth="2" />
        <PlusBadge x={originX - 24} y={groundY - 26} />
      </InteractiveGroup>

      {/* Velocity hotspot */}
      <InteractiveGroup
        label={`Increase initial velocity by 5 metres per second. Currently ${formatValue(velocity, 1)} m/s.`}
        onActivate={() => bumpParameter("initialVelocity", 5, parameters, specs, onParameterChange)}
      >
        <rect x="372" y="32" width="128" height="24" rx="12" fill="var(--panel-soft)" stroke="var(--line-strong)" />
        <text x="424" y="48" textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
          u = {formatValue(velocity, 0)} m/s · θ = {angle}°
        </text>
        <PlusBadge x={496} y={44} />
      </InteractiveGroup>

      {/* Animated projectile */}
      {!reduced ? (
        <circle r="5" fill="var(--gold)">
          <animateMotion dur={`${animDur}s`} repeatCount="indefinite" path={currentPath} />
        </circle>
      ) : null}

      <text x="260" y="224" textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
        T = {formatValue(metrics.flightTime, 2)} s · g = {formatValue(gravity, 1)} m/s²
      </text>
      <StageTip text="Tip: click + on the launcher to step angle (cycles 15°–85°) or bump velocity." />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Reflection of Light — Plane Mirror & Normal Bench                          */
/* -------------------------------------------------------------------------- */

function wavelengthToColor(nm: number): string {
  // Maps 400..700 nm to violet (275) -> blue (220) -> green (130) -> yellow (55) -> red (5)
  const ratio = Math.max(0, Math.min(1, (nm - 400) / 300));
  const hue = Math.round(275 - ratio * 270);
  return `hsl(${hue}, 88%, 62%)`;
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

  const hitX = 260;
  const mirrorY = 196;
  const rayLen = 136;
  const rad = (incidence * Math.PI) / 180;

  const srcX = hitX - Math.sin(rad) * rayLen;
  const srcY = mirrorY - Math.cos(rad) * rayLen;
  const dstX = hitX + Math.sin(rad) * rayLen;
  const dstY = mirrorY - Math.cos(rad) * rayLen;

  const arcRadius = 42;
  const arcIncX = hitX - Math.sin(rad) * arcRadius;
  const arcIncY = mirrorY - Math.cos(rad) * arcRadius;
  const arcRefX = hitX + Math.sin(rad) * arcRadius;
  const arcRefY = mirrorY - Math.cos(rad) * arcRadius;

  const rayPath = `M ${srcX.toFixed(1)} ${srcY.toFixed(1)} L ${hitX} ${mirrorY} L ${dstX.toFixed(1)} ${dstY.toFixed(1)}`;

  return (
    <svg
      viewBox="0 0 520 250"
      role="img"
      aria-label={`Optical reflection bench with plane mirror. Angle of incidence ${incidence} degrees, angle of reflection ${reflection} degrees, wavelength ${wavelength} nanometres.`}
      className="h-auto w-full"
    >
      <StageGrid />

      <text x="260" y="20" textAnchor="middle" fontSize="11.5" fill="var(--ink-faint)" className="numeric">
        LAW OF REFLECTION · θᵢ = {incidence}° · θᵣ = {reflection}° (θᵢ = θᵣ VERIFIED)
      </text>

      {/* Normal line perpendicular to mirror */}
      <line x1={hitX} y1="36" x2={hitX} y2={mirrorY} stroke="var(--ink-faint)" strokeWidth="1.75" strokeDasharray="5 5" />
      <text x={hitX + 6} y="48" fontSize="10" fill="var(--ink-faint)">
        NORMAL (90°)
      </text>

      {/* Plane mirror + backing hatch */}
      <line x1="70" y1={mirrorY} x2="450" y2={mirrorY} stroke="var(--primary)" strokeWidth="3.5" strokeLinecap="round" />
      {Array.from({ length: 18 }, (_, i) => {
        const hx = 82 + i * 20;
        return <line key={hx} x1={hx} y1={mirrorY + 2} x2={hx - 8} y2={mirrorY + 12} stroke="var(--line-strong)" strokeWidth="1.5" />;
      })}
      <text x="452" y={mirrorY + 14} textAnchor="end" fontSize="10" fill="var(--primary)">
        PLANE MIRROR
      </text>

      {/* Angle arcs */}
      {incidence > 0 ? (
        <>
          <path
            d={`M ${hitX} ${mirrorY - arcRadius} A ${arcRadius} ${arcRadius} 0 0 0 ${arcIncX.toFixed(1)} ${arcIncY.toFixed(1)}`}
            fill="none"
            stroke="var(--gold)"
            strokeWidth="2"
          />
          <path
            d={`M ${hitX} ${mirrorY - arcRadius} A ${arcRadius} ${arcRadius} 0 0 1 ${arcRefX.toFixed(1)} ${arcRefY.toFixed(1)}`}
            fill="none"
            stroke="var(--positive)"
            strokeWidth="2"
          />
        </>
      ) : null}

      {/* Incident and reflected rays */}
      <line x1={srcX} y1={srcY} x2={hitX} y2={mirrorY} stroke={rayColor} strokeWidth="3" strokeLinecap="round" />
      <line x1={hitX} y1={mirrorY} x2={dstX} y2={dstY} stroke={rayColor} strokeWidth="3" strokeLinecap="round" strokeDasharray="7 2" />
      <circle cx={hitX} cy={mirrorY} r="4.5" fill="var(--gold)" />

      {/* Animated photon packets */}
      {!reduced ? (
        <>
          <circle r="4" fill={rayColor}>
            <animateMotion dur="1.8s" repeatCount="indefinite" path={rayPath} />
          </circle>
          <circle r="3.5" fill="var(--ink)" opacity="0.85">
            <animateMotion begin="0.9s" dur="1.8s" repeatCount="indefinite" path={rayPath} />
          </circle>
        </>
      ) : null}

      {/* Ray source housing + interactive angle hotspot */}
      <InteractiveGroup
        label={`Increase angle of incidence by 5 degrees. Currently ${incidence} degrees.`}
        onActivate={() => bumpParameter("incidenceAngle", 5, parameters, specs, onParameterChange)}
      >
        <circle cx={srcX} cy={srcY} r="10" fill="var(--panel-strong)" stroke={rayColor} strokeWidth="2.5" />
        <PlusBadge x={Math.max(24, srcX - 22)} y={Math.max(36, srcY)} />
      </InteractiveGroup>

      {/* Interactive wavelength hotspot */}
      <InteractiveGroup
        label={`Shift beam wavelength by 50 nanometres. Currently ${wavelength} nm.`}
        onActivate={() => {
          const next = wavelength + 50 > 700 ? 400 : wavelength + 50;
          onParameterChange?.("wavelength", next);
        }}
      >
        <rect x="20" y="34" width="114" height="24" rx="12" fill="var(--panel-soft)" stroke={rayColor} />
        <text x="70" y="50" textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" className="numeric">
          λ = {wavelength} nm
        </text>
        <PlusBadge x={134} y={46} />
      </InteractiveGroup>

      {/* Angle readout labels */}
      <text x={hitX - 66} y={mirrorY - 22} textAnchor="end" fontSize="11.5" fill="var(--gold)" className="numeric">
        θᵢ = {incidence}°
      </text>
      <text x={hitX + 66} y={mirrorY - 22} textAnchor="start" fontSize="11.5" fill="var(--positive)" className="numeric">
        θᵣ = {reflection}°
      </text>

      <StageTip text="Tip: click + near the ray source to change θᵢ, or click λ to test beam colour." />
    </svg>
  );
}
